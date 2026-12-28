import {
  appendBatch,
  completeSession,
  createSession,
  fetchActiveSessions,
} from "@client/api/sessions";
import { starterFirstNumbers } from "@lib/game/killer-seats";
import { clearHiddenTimer } from "@lib/game/play-visit";
import { toWireConfig } from "@lib/game/rulesets/config-codec";
import { isAlreadyCompleted, saveFailureCause } from "@lib/game/save-failure";
import {
  participantsFromSeats,
  reseatSnapshot,
  resolveSessionModePair,
  starterFirst,
} from "@lib/game/session-mode-resolution";
import { reconcileActiveSession } from "@lib/game/session-recovery";
import { getEngineFactory } from "@modules/game/engine.registry";
import { buildEventsBatch } from "@modules/game/events.payload.module";
import type {
  SaveFailure,
  PlayAgainOverrides,
  PlayInitOptions,
  PlayLifecycleContext,
  PlayStoreContext,
} from "./types";
import type { ConfigSnapshotFor, RulesetVersionKey, Seated } from "@lib/types";
import type { GameEngine } from "@modules/interfaces";
import type { DartObservation, EngineFacts } from "@modules/types";

function currentFacts<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(context: PlayLifecycleContext<TConfig, TEngine, TResults>): EngineFacts {
  return (
    context.engine?.facts() ?? {
      stages: context.$store.game.stages,
      turns: context.$store.game.turns,
    }
  );
}

/**
 * The generic form of each play-data file's own `resumeEngine`: rebuild a
 * ruleset's engine from the persisted store, or return null when the store
 * holds nothing resumable. `isEngine` is the caller's own `instanceof` guard —
 * the registry is keyed by ruleset version, so a mismatched factory is a real
 * possibility this must reject rather than cast past.
 */
export function resumeGameEngine<TConfig, TEngine>(
  game: PlayStoreContext<TConfig>["game"],
  rulesetVersionKey: RulesetVersionKey,
  isEngine: (candidate: unknown) => candidate is TEngine,
): TEngine | null {
  const { configSnapshot, rulesetVersionKey: storedKey } = game;
  if (!configSnapshot || storedKey !== rulesetVersionKey) return null;
  const factory = getEngineFactory(rulesetVersionKey);
  if (!factory) return null;
  const engine = factory.create(configSnapshot, {
    stages: game.stages,
    turns: game.turns,
  });
  return isEngine(engine) ? engine : null;
}

/**
 * `resumeGameEngine` for a page that resumes more than one ruleset version:
 * the stored key must be one of `resumable`, and the engine is built by that
 * key's own factory.
 */
export function resumeVersionedEngine<TConfig, TEngine>(
  game: PlayStoreContext<TConfig>["game"],
  resumable: ReadonlySet<RulesetVersionKey>,
  isEngine: (candidate: unknown) => candidate is TEngine,
): TEngine | null {
  const { configSnapshot, rulesetVersionKey } = game;
  if (
    !configSnapshot ||
    !rulesetVersionKey ||
    !resumable.has(rulesetVersionKey)
  ) {
    return null;
  }
  const factory = getEngineFactory(rulesetVersionKey);
  if (!factory) return null;
  const engine = factory.create(configSnapshot, {
    stages: game.stages,
    turns: game.turns,
  });
  return isEngine(engine) ? engine : null;
}

/**
 * Shows this device's own record of the game while the server is asked which
 * session is open, so the page draws the game's real screen with its values
 * covered (`play-loading`) and nothing moves once they show. It takes no
 * input until then. Skipped for a complete game, which goes straight to its
 * results, and without a readable record, whose fate reconciliation decides.
 */
function previewStoredGame<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults>,
  gameTypeKey: string,
  resumeEngine: (game: PlayStoreContext<TConfig>["game"]) => TEngine | null,
): void {
  const { game } = context.$store;
  const record = game.recordFor(gameTypeKey);
  if (!record || !game.select(record.sessionId)) return;
  try {
    const engine = resumeEngine(game);
    if (!engine || engine.isComplete()) return;
    context.engine = engine;
    context.hasActiveSession = true;
  } catch {
    return;
  }
}

export async function playInit<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults>,
  gameTypeKey: string,
  resumeEngine: (game: PlayStoreContext<TConfig>["game"]) => TEngine | null,
  options: PlayInitOptions<TConfig, TEngine> = {},
): Promise<void> {
  context.loadingReconciliation = true;
  previewStoredGame(context, gameTypeKey, resumeEngine);
  try {
    const activeSessions = await fetchActiveSessions();
    const result = await reconcileActiveSession(
      gameTypeKey,
      activeSessions,
      context.$store.game,
    );

    context.reconciliationFailed = false;
    context.hasActiveSession = false;
    context.engine = null;

    if (result.action !== "match" || !result.activeSession) return;

    context.$store.game.setSessionModes(result.activeSession);

    const config = context.$store.game.configSnapshot;
    const engine = resumeEngine(context.$store.game);
    if (!config || !engine) return;
    context.engine = engine;
    context.$store.game.recordFacts(engine.facts());
    options.onResumed?.(engine, config);
    context.hasActiveSession = true;

    if (options.uploadIfComplete !== false && engine.isComplete()) {
      context.finished = true;
      context.completionStatus = "pending";
      await context.uploadAndCompleteSession();
    }
  } catch {
    context.reconciliationFailed = true;
    context.hasActiveSession = false;
    context.engine = null;
  } finally {
    context.loadingReconciliation = false;
  }
}

export async function playRetryReconciliation<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(context: PlayLifecycleContext<TConfig, TEngine, TResults>): Promise<void> {
  await context.init();
}

/**
 * Uploads the fact log, then marks the session COMPLETED. On this path
 * only, SESSION_ALREADY_COMPLETED counts as success. Final state is read
 * before any store mutation so `resultsSnapshot` never depends on
 * `$store.game.turns` surviving a later reset. `buildResultsSnapshot`
 * supplies the one piece each ruleset computes differently.
 */
export async function playUploadAndCompleteSession<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults>,
  buildResultsSnapshot: (finalState: ReturnType<TEngine["state"]>) => TResults,
  resolveFinalState: () => ReturnType<TEngine["state"]> | null = () =>
    (context.engine?.state() ?? null) as ReturnType<TEngine["state"]> | null,
): Promise<void> {
  const sessionId = context.$store.game.sessionId!;

  if (!context.$store.game.idempotencyKey) {
    context.$store.game.idempotencyKey = crypto.randomUUID();
  }
  const idempotencyKey = context.$store.game.idempotencyKey;

  context.completionStatus = "saving";
  context.completionError = "";

  const finalState = resolveFinalState();

  try {
    const batch = buildEventsBatch(currentFacts(context));
    await appendBatch(sessionId, idempotencyKey, batch);
    await completeSession(sessionId, "COMPLETED");
  } catch (err: unknown) {
    const error = err as SaveFailure;
    if (!isAlreadyCompleted(error)) {
      context.completionError = `Could not save your game${saveFailureCause(error)}. Check your connection and retry.`;
      context.completionStatus = "failed";
      return;
    }
  }

  if (finalState) {
    context.resultsSnapshot = buildResultsSnapshot(finalState);
  }
  context.completionStatus = "succeeded";
}

export async function playBack<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(context: PlayLifecycleContext<TConfig, TEngine, TResults>): Promise<void> {
  context.$store.game.reset();
  globalThis.location.href = "/games";
}

export async function playAbandonAndExit<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults>,
  onAbandoned?: () => void | Promise<void>,
  redirectTo = "/games",
): Promise<void> {
  if (context.$store.game.loading) return;
  const sessionId = context.$store.game.sessionId;
  if (!sessionId) {
    context.$store.game.reset();
    globalThis.location.href = redirectTo;
    return;
  }
  context.$store.game.loading = true;
  context.error = "";
  try {
    const facts = currentFacts(context);
    if (facts.turns.length > 0) {
      if (!context.$store.game.idempotencyKey) {
        context.$store.game.idempotencyKey = crypto.randomUUID();
      }
      const batch = buildEventsBatch(facts);
      await appendBatch(sessionId, context.$store.game.idempotencyKey, batch);
    }
    await completeSession(sessionId, "ABANDONED");
    await onAbandoned?.();
    context.$store.game.reset();
    globalThis.location.href = redirectTo;
  } catch {
    context.error = "Could not abandon session. Try again.";
    context.$store.game.loading = false;
  }
}

/**
 * The `buildOverrides` callback for a variant ruleset: every snapshot field but
 * `seats` is resent as the template override, so the replay keeps the player's
 * chosen variants.
 */
export function variantsPlayAgain<
  TConfig extends object,
  K extends RulesetVersionKey = RulesetVersionKey,
>(key: K): (prior: Seated<TConfig>) => PlayAgainOverrides<TConfig> {
  return (prior) => {
    const { seats: _seats, ...variants } = prior as Seated<TConfig> & {
      seats: unknown;
    };
    return {
      snapshot: variants as unknown as TConfig,
      wire: toWireConfig(key, variants as unknown as ConfigSnapshotFor<K>),
    };
  };
}

/** The ruleset versions one play page serves: the game's first and, with settings, the one that carries them. */
type PlayVersions<TConfig> = {
  rulesetVersionKey: RulesetVersionKey;
  settingsVersionKey?: RulesetVersionKey;
  /** The first version's overrides on Play Again, when its setup sent any. */
  wire?: (prior: Seated<TConfig>) => Record<string, unknown>;
};

/** `resumeVersionedEngine` over a page's own versions. */
export function resumePlayVersion<TConfig, TEngine>(
  game: PlayStoreContext<TConfig>["game"],
  { rulesetVersionKey, settingsVersionKey }: PlayVersions<TConfig>,
  isEngine: (candidate: unknown) => candidate is TEngine,
): TEngine | null {
  return resumeVersionedEngine(
    game,
    new Set([rulesetVersionKey, settingsVersionKey ?? rulesetVersionKey]),
    isEngine,
  );
}

/**
 * What Play Again starts for the session just played: its own version, with
 * every setting resent when that is the settings version, else `wire`'s
 * overrides or none.
 */
export function replayedVersion<TConfig extends object>(
  playedKey: RulesetVersionKey | null,
  { rulesetVersionKey, settingsVersionKey, wire }: PlayVersions<TConfig>,
): {
  key: RulesetVersionKey;
  buildOverrides?: (prior: Seated<TConfig>) => PlayAgainOverrides<TConfig>;
} {
  if (settingsVersionKey && playedKey === settingsVersionKey)
    return {
      key: settingsVersionKey,
      buildOverrides: variantsPlayAgain<TConfig>(settingsVersionKey),
    };
  return {
    key: rulesetVersionKey,
    buildOverrides:
      wire && ((prior) => ({ snapshot: prior as TConfig, wire: wire(prior) })),
  };
}

/** Builds the request and creates the play-again session; a failure in either writes `playAgainError` and returns null. */
async function createPlayAgainSession(
  context: { playAgainError: string },
  buildRequest: () => Parameters<typeof createSession>[0],
) {
  try {
    return await createSession(buildRequest());
  } catch (err: unknown) {
    const code = (err as { code?: unknown }).code;
    context.playAgainError =
      typeof code === "string"
        ? `Could not start a new session (${code}). Try again.`
        : "Could not start a new session. Try again.";
    return null;
  }
}

/** Clears the finished game's result state so the page shows a live session again. */
function resetForNewSession(
  context: Parameters<typeof clearHiddenTimer>[0] & {
    finished: boolean;
    completionStatus: string;
    completionError: string;
    resultsSnapshot: unknown;
    error: string;
    hasActiveSession: boolean;
  },
): void {
  context.finished = false;
  context.completionStatus = "pending";
  context.completionError = "";
  context.resultsSnapshot = null;
  clearHiddenTimer(context);
  context.error = "";
  context.hasActiveSession = true;
}

/** The create-session `config` for a replay of a template: the template ref, plus the wire overrides when the game sends any. */
function playAgainConfig<TWire>(templateRef: string, wire: TWire | undefined) {
  return wire === undefined
    ? { source: "template" as const, templateRef }
    : { source: "template" as const, templateRef, overrides: wire };
}

/** Points the page at the new session: the store's id, snapshot and modes, a cleared starter choice, and a live (unfinished) page state. */
function adoptSession<
  TConfig extends object,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults>,
  sessionId: string,
  seatedSnapshot: Seated<TConfig>,
  modePair: ReturnType<typeof resolveSessionModePair>,
): void {
  context.playAgainStarter = null;
  context.$store.game.sessionId = sessionId;
  context.$store.game.idempotencyKey = null;
  context.$store.game.configSnapshot = seatedSnapshot;
  context.$store.game.setSessionModes(modePair);
  resetForNewSession(context);
}

/** Makes `engine` the page's engine and mirrors its facts into the store. */
function installEngine<
  TConfig extends object,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults>,
  engine: TEngine,
  afterEngineReady?: (engine: TEngine) => void,
): void {
  context.engine = engine;
  context.$store.game.recordFacts(engine.facts());
  afterEngineReady?.(engine);
}

/**
 * Replays the same configuration template the first session used. With no
 * `buildOverrides` the replay sends no overrides, so a ruleset whose setup
 * sends `configOverrides` must pass `buildOverrides`, or its replay drops
 * (or fails validation on) those settings. `narrowEngine` supplies the `instanceof` check each ruleset's
 * own engine class needs, since the registry hands back a type-erased
 * `GameEngine<unknown, unknown>`.
 */
export async function runPlayAgain<
  TConfig extends object,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults>,
  gameTypeKey: string,
  rulesetVersionKey: RulesetVersionKey,
  narrowEngine: (engine: GameEngine<unknown, unknown>) => TEngine | null,
  buildOverrides?: (
    priorConfig: Seated<TConfig>,
  ) => PlayAgainOverrides<TConfig>,
  resetLocalState?: () => void,
  afterEngineReady?: (engine: TEngine) => void,
): Promise<void> {
  const config = context.$store.game.configSnapshot;
  const templateRef = context.$store.game.templateRef;
  if (!config || !templateRef || context.playAgainLoading) return;
  const factory = getEngineFactory(rulesetVersionKey);
  if (!factory) return;

  context.playAgainLoading = true;
  context.playAgainError = "";

  const overrides = buildOverrides ? buildOverrides(config) : null;
  const modePair =
    overrides?.modePair ??
    resolveSessionModePair(rulesetVersionKey, context.$store.settings);

  try {
    const session = await createPlayAgainSession(context, () => ({
      gameTypeKey,
      rulesetVersionKey,
      captureModeKey: modePair.captureModeKey,
      inputModeKey: modePair.inputModeKey,
      config: playAgainConfig(templateRef, overrides?.wire),
      participants: starterFirst(
        participantsFromSeats(config.seats),
        context.playAgainStarter ?? 0,
      ),
    }));
    if (!session) return;

    const seatedSnapshot = reseatSnapshot(
      overrides ? overrides.snapshot : config,
      session.participants,
    ) as Seated<TConfig>;

    adoptSession(context, session.sessionId, seatedSnapshot, modePair);
    resetLocalState?.();

    const engine = narrowEngine(factory.create(seatedSnapshot));
    if (engine) installEngine(context, engine, afterEngineReady);
  } finally {
    context.playAgainLoading = false;
  }
}

/**
 * Play Again for a seat-numbers game (Killer, Castle): the same preset, its
 * seat numbers resent with the chosen starter's number first.
 */
export function seatNumbersPlayAgain<
  TConfig extends { seatNumbers: number[] },
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults>,
  gameTypeKey: string,
  rulesetVersionKey: RulesetVersionKey,
  narrowEngine: (engine: GameEngine<unknown, unknown>) => TEngine | null,
): Promise<void> {
  return runPlayAgain(
    context,
    gameTypeKey,
    rulesetVersionKey,
    narrowEngine,
    (prior) =>
      variantsPlayAgain<TConfig>(rulesetVersionKey)({
        ...prior,
        seatNumbers: starterFirstNumbers(
          prior.seatNumbers,
          context.playAgainStarter ?? 0,
        ),
      }),
  );
}
