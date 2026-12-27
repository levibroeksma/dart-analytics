import { getEngineFactory } from "@modules/game/engine.registry";
import {
  participantsFromSeats,
  reseatSnapshot,
  resolveSessionModePair,
  starterFirst,
} from "@lib/game/session-mode-resolution";
import {
  appendBatch,
  completeSession,
  createSession,
  fetchActiveSessions,
} from "@client/api/sessions";
import { buildEventsBatch } from "@modules/game/events.payload.module";
import { SessionApiError } from "@client/api/session-api-error";
import { reconcileActiveSession } from "@lib/game/session-recovery";
import { markersForTurns } from "@lib/game/board-input.data";
import {
  BOT_PACING,
  botQuickScoreDartIndex,
  findBotSeat,
} from "@lib/game/play-bot-seat";
import {
  botFlightSchedule,
  dartLabel,
  observationPercent,
} from "@lib/game/bot-flight";
import { toWireConfig } from "@lib/game/rulesets/config-codec";
import { starterFirstNumbers } from "@lib/game/killer-seats";
import type { ConfigSnapshotFor, RulesetVersionKey, Seated } from "@lib/types";
import type { SegmentTimer } from "@modules/ui/segment-timer.module";
import type {
  DartFact,
  DartObservation,
  EngineFacts,
  MultiSeatState,
  TurnFact,
} from "@modules/types";
import type { GameEngine, GameEngineFactory } from "@modules/interfaces";
import type {
  BoardMarker,
  BotDartThrower,
  BotFlight,
  BotFlightPhase,
  BotPacing,
  BotQuickScoreFold,
  BotQuickScoreThrower,
  DartbotSeat,
  GamePreviewSegment,
  PlayAgainOverrides,
  PlayInitOptions,
  PlayLifecycleContext,
  PlayStoreContext,
} from "./types";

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
 * Toggles a MINUTES-mode countdown: stops it and marks the store paused, or
 * resumes it from wherever `SegmentTimer.stop()` left `remaining`. A no-op
 * without a timer or once the session has finished.
 */
export function playToggleTimerPause<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults> & {
    timer: SegmentTimer | null;
  },
): void {
  if (!context.timer || context.finished) return;
  context.timer.unlockAudio();
  if (context.$store.game.timerPaused) {
    context.timer.start();
    context.$store.game.timerPaused = false;
  } else {
    context.timer.stop();
    context.$store.game.timerPaused = true;
  }
}

function clearTimerHandle(context: {
  hiddenTimer?: ReturnType<typeof setTimeout> | null;
}): void {
  if (context.hiddenTimer) {
    clearTimeout(context.hiddenTimer);
    context.hiddenTimer = null;
  }
}

/**
 * Arms the 1500ms reveal-then-clear timer once `turns`' last entry has
 * resolved (`completedAt` set). This is the primitive `playCommitDart` uses
 * internally, and the one a caller whose engine has different completion
 * semantics (Score Training, D234) calls directly instead of adopting the
 * whole `playCommitDart` composite. A no-op while the last turn is open, or
 * when there are no turns yet.
 */
export function armHiddenTimer(
  context: {
    hiddenTurnKey: string | null;
    hiddenTimer?: ReturnType<typeof setTimeout> | null;
  },
  turns: readonly TurnFact[],
): void {
  const resolvedTurn = turns.at(-1);
  if (!resolvedTurn?.completedAt) return;
  clearTimerHandle(context);
  const clientKey = resolvedTurn.clientKey;
  context.hiddenTimer = setTimeout(() => {
    context.hiddenTurnKey = clientKey;
  }, 1500);
}

/**
 * Cancels a pending reveal-then-clear timer and clears `hiddenTurnKey`, so
 * an undone or replayed visit's markers/preview stay visible instead of
 * disappearing on a timer that no longer applies to it.
 */
export function clearHiddenTimer(context: {
  hiddenTurnKey: string | null;
  hiddenTimer?: ReturnType<typeof setTimeout> | null;
}): void {
  clearTimerHandle(context);
  context.hiddenTurnKey = null;
}

/**
 * Records one dart, mirrors it into the store and arms the reveal timer.
 * Completion defaults to a post-record `engine.isComplete()` read. A caller
 * whose `isComplete()` can already read true before the dart resolves its
 * visit (TUOD's MINUTES mode, see `tuod-play.data.ts`'s `commitDart`) passes
 * `wouldComplete`: it is asked before recording, and its answer alone decides
 * whether the session ends, so `isComplete()` is never consulted.
 */
export async function playCommitDart<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults>,
  observation: DartObservation,
  wouldComplete?: (observation: DartObservation) => boolean,
): Promise<void> {
  if (!context.engine || context.$store.game.timerPaused) return;
  const completes = wouldComplete?.(observation);
  try {
    context.engine.record(observation);
  } catch (err: unknown) {
    context.error = (err as Error).message;
    return;
  }
  context.error = "";
  const facts = context.engine.facts();
  context.$store.game.recordFacts(facts);
  armHiddenTimer(context, facts.turns);

  if (completes ?? context.engine.isComplete()) {
    context.finished = true;
    context.completionStatus = "pending";
    await context.uploadAndCompleteSession();
  }
}

export function playUndoVisit<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(context: PlayLifecycleContext<TConfig, TEngine, TResults>): void {
  if (context.finished) return;
  if (!context.engine || !context.engine.undo()) return;
  clearHiddenTimer(context);
  context.$store.game.recordFacts(context.engine.facts());
  context.error = "";
}

/**
 * Records a board dart that would end the session and holds it in
 * `pendingDartObservation`, so the board and totals show it while the
 * caller's finish confirm is open. `releaseHeldDart` undoes it on cancel.
 */
export function holdFinishingDart<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults> & {
    pendingDartObservation: DartObservation | null;
  },
  observation: DartObservation,
): void {
  if (!context.engine) return;
  context.engine.record(observation);
  context.error = "";
  context.$store.game.recordFacts(context.engine.facts());
  context.pendingDartObservation = observation;
}

/** Undoes the dart `holdFinishingDart` recorded and clears it; a no-op when none is held. */
export function releaseHeldDart<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults> & {
    pendingDartObservation: DartObservation | null;
  },
): void {
  if (!context.pendingDartObservation) return;
  context.pendingDartObservation = null;
  if (!context.engine) return;
  context.engine.undo();
  context.$store.game.recordFacts(context.engine.facts());
}

/**
 * Pops visits until `participantRef`'s own seat is active again, or the fact
 * log is empty. Always pops at least once, even when that seat is already
 * active — a solo session's only seat never stops being active, so a loop
 * that pops only *while* it is not would pop nothing at all, and the undo
 * button would go dead in every solo session in the app. Existing single-pop
 * callers (`playUndoVisit`, every non-bot page) are unaffected: this is a new
 * export, not a change to that one.
 */
export function undoToActiveSeat<
  TConfig,
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults>,
  participantRef: string,
): void {
  if (context.finished) return;
  const engine = context.engine;
  if (!engine) return;
  if (!engine.undo()) return;
  while (
    engine.facts().turns.length > 0 &&
    engine.state().activeParticipantRef !== participantRef
  ) {
    if (!engine.undo()) break;
  }
  clearHiddenTimer(context);
  context.$store.game.recordFacts(engine.facts());
  context.error = "";
}

/**
 * With a DartBot seated, pops back to the human seat's own turn and returns
 * true; returns false, having done nothing, when no bot is seated.
 */
export function undoPastBot<
  TConfig,
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
  TResults,
>(context: PlayLifecycleContext<TConfig, TEngine, TResults>): boolean {
  const seats = context.$store.game.seats;
  if (!findBotSeat(seats)) return false;
  const humanSeat = seats.find((seat) => seat.participantTypeKey === "PLAYER")!;
  undoToActiveSeat(context, humanSeat.participantRef);
  return true;
}

/**
 * The play-page input guard: true once the session is finished, while the
 * segment timer is paused, or while any of the caller's own confirm dialogs
 * is open. Each page passes its own confirm flags.
 */
export function isInputBlocked<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults>,
  ...confirmFlags: boolean[]
): boolean {
  return (
    context.finished ||
    context.$store.game.timerPaused === true ||
    confirmFlags.some(Boolean)
  );
}

/**
 * Undoes one visit on a page that may seat a DartBot. With a bot seat it
 * rewinds to the human's seat (`undoToActiveSeat`); without one it pops a
 * single visit and stops if there is nothing to pop. Then it clears the
 * score input and error and re-enters the bot loop. The caller owns its
 * input guard (`isInputBlocked`, or five-oh-one's own).
 */
export function undoBotAwareVisit<
  TConfig,
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults> & {
    scoreInput: { clear(): void };
    maybeRunBotVisit(): Promise<void>;
  },
): void {
  if (!context.engine) return;
  if (!undoPastBot(context)) {
    if (!context.engine.undo()) return;
    clearHiddenTimer(context);
    context.$store.game.recordFacts(context.engine.facts());
  }
  context.scoreInput.clear();
  context.error = "";
  void context.maybeRunBotVisit();
}

const CENTRE_PERCENT = { leftPercent: 50, topPercent: 50 };

function botStillActive<
  TConfig,
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults>,
  botParticipantRef: string,
): boolean {
  return (
    !context.finished &&
    !context.$store.game.timerPaused &&
    context.engine?.state().activeParticipantRef === botParticipantRef
  );
}

/**
 * One bot dart through its flight: `aim`, `fly`, `hit` share `preThrowMs`
 * (`botFlightSchedule`), then `land` holds for `postThrowMs` after `commit`
 * runs. Returns `false` without landing as soon as `stillBots` fails after a
 * beat; `landed` gains the dart once it lands.
 */
async function flyBotDart(
  context: { botFlight?: BotFlight | null },
  observation: DartObservation,
  pacing: BotPacing,
  landed: BotFlight["landed"],
  wait: (ms: number) => Promise<void>,
  stillBots: () => boolean,
  commit: () => Promise<void> = async () => {},
): Promise<boolean> {
  const point = observationPercent(observation) ?? CENTRE_PERCENT;
  const schedule = botFlightSchedule(pacing.preThrowMs);
  const beats: [BotFlightPhase, number][] = [
    ["aim", schedule.aimMs],
    ["fly", schedule.flyMs],
    ["hit", schedule.hitMs],
  ];
  for (const [phase, ms] of beats) {
    context.botFlight = {
      dartIndex: landed.length,
      phase,
      ...point,
      landed: [...landed],
    };
    await wait(ms);
    if (!stillBots()) return false;
  }
  await commit();
  landed.push({ ...point, label: dartLabel(observation) });
  context.botFlight = {
    dartIndex: landed.length - 1,
    phase: "land",
    ...point,
    landed: [...landed],
  };
  await wait(pacing.postThrowMs);
  return true;
}

function defaultBotWait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Drives the bot's whole visit under `VISUAL_BOARD`: one real `playCommitDart`
 * call per dart, for as long as the engine's own active seat stays the bot's.
 * The loop condition is what makes "the bot can hold consecutive turns"
 * (score-compare, one seat finished) and "the bot may have opened the leg"
 * both fall out for free — neither is special-cased here.
 *
 * Two re-entrancy guards, both required (`08-DartBot.md` §Re-entrancy):
 * `context.botThrowing` makes a second concurrent call for the same trigger
 * a no-op, and the active-seat re-check right after `wait(pacing.preThrowMs)`
 * — before recording — abandons the throw if a user action (most likely
 * `undoToActiveSeat`) moved the active seat away from the bot during the
 * delay. Guard 2 is load-bearing on its own; guard 1 only prevents two
 * *overlapping* loops from both reaching guard 2's window at once.
 *
 * Each dart's `preThrowMs` is split into the flight's aim, fly and hit beats
 * (`botFlightSchedule`), with `context.botFlight` set for each so the board
 * can draw it; the dart lands into `land` for `postThrowMs`. The seat is
 * re-checked after every beat, and `botFlight` is cleared however the loop
 * ends.
 *
 * `wouldComplete` is forwarded to each `playCommitDart`; see there.
 */
export async function playRunBotVisualBoardVisit<
  TConfig,
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults> & {
    botThrowing: boolean;
    botFlight?: BotFlight | null;
  },
  botParticipantRef: string,
  throwDart: BotDartThrower,
  wait: (ms: number) => Promise<void> = defaultBotWait,
  wouldComplete?: (observation: DartObservation) => boolean,
): Promise<void> {
  if (context.botThrowing || !context.engine) return;
  if (context.$store.game.timerPaused) return;
  if (context.engine.state().activeParticipantRef !== botParticipantRef) return;

  const stillBots = () => botStillActive(context, botParticipantRef);

  context.botThrowing = true;
  const landed: BotFlight["landed"] = [];
  try {
    while (stillBots()) {
      const { observation, pacing } = throwDart();
      const flew = await flyBotDart(
        context,
        observation,
        pacing,
        landed,
        wait,
        stillBots,
        () => playCommitDart(context, observation, wouldComplete),
      );
      if (!flew) return;
    }
  } finally {
    context.botThrowing = false;
    context.botFlight = null;
  }
}

/**
 * Replays a QUICK_SCORE bot visit's darts on the board (`botFlight`) with the
 * visual board's own beats, recording nothing. Resolves `true` once every
 * dart has landed, `false` (flight cleared) as soon as the session finishes,
 * pauses or the active seat leaves the bot, so the caller skips recording.
 */
export async function playAnimateBotDarts<
  TConfig,
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults> & {
    botFlight?: BotFlight | null;
  },
  botParticipantRef: string,
  darts: readonly DartObservation[],
  wait: (ms: number) => Promise<void> = defaultBotWait,
  pacing: BotPacing = BOT_PACING,
): Promise<boolean> {
  const stillBots = () => botStillActive(context, botParticipantRef);
  const landed: BotFlight["landed"] = [];
  try {
    for (const observation of darts) {
      if (!stillBots()) return false;
      const flew = await flyBotDart(
        context,
        observation,
        pacing,
        landed,
        wait,
        stillBots,
      );
      if (!flew) return false;
    }
    return true;
  } finally {
    context.botFlight = null;
  }
}

/**
 * Feeds `throwDart`'s darts into a throwaway instance of the same ruleset,
 * built from `facts` exactly as a page's own `resumeEngine` rehydrates one —
 * `08-DartBot.md` §The Play Loop's "a scratch engine, never arithmetic in
 * the adapter". The scratch engine is discarded when this returns; its
 * final visit's `totalScore`/`darts.length` and the thrown darts survive. The
 * darts are for `playAnimateBotDarts` to replay on the board and never reach
 * the fact log (08-DartBot.md §The Play Loop).
 *
 * `throwDart` reads the scratch engine's own state — the only way a
 * QUICK_SCORE strategy can re-target between darts without the adapter or
 * DartBot computing a score itself — and always returns a `DartObservation`
 * — the bot throws three real darts internally under every capture mode
 * (§Strategy Layer and Game Coverage) — so the cast below asserts only that
 * every ruleset's own input union already includes `DartObservation` as one
 * of its variants, which `isDartObservationInput` (`turn-log.module.ts`,
 * D241) exists to prove true for every registered engine.
 */
export function playFoldBotQuickScoreVisit<TConfig, TInput, TState>(
  factory: GameEngineFactory<TConfig, TInput, TState>,
  config: TConfig,
  facts: EngineFacts,
  throwDart: BotQuickScoreThrower<TState>,
  dartsPerVisit: number,
): BotQuickScoreFold {
  const scratch = factory.create(config, facts);
  const darts: DartObservation[] = [];
  for (let i = 0; i < dartsPerVisit && !scratch.isComplete(); i++) {
    const dart = throwDart(scratch.state());
    darts.push(dart);
    scratch.record(dart as TInput);
    if (scratch.facts().turns.at(-1)?.completedAt) break;
  }
  const visitTurn = scratch.facts().turns.at(-1)!;
  return {
    totalScore: visitTurn.totalScore,
    dartsThrown: visitTurn.darts.length,
    darts,
  };
}

/**
 * A seated DartBot's whole QUICK_SCORE visit: folds it on a scratch engine
 * from the bot's next QUICK_SCORE dart index (`throwDart` gets each dart's
 * index), then flies the darts on the board. Resolves the visit's total for
 * the page to record, or null when the flight was cut short.
 */
export async function playBotQuickScoreVisit<
  TConfig,
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
  TResults,
  TInput,
  TState,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults> & {
    botFlight?: BotFlight | null;
  },
  botSeat: DartbotSeat,
  factory: GameEngineFactory<NoInfer<Seated<TConfig>>, TInput, TState>,
  throwDart: (state: TState, dartIndex: number) => DartObservation,
  dartsPerVisit: number,
): Promise<number | null> {
  if (!context.engine || !context.$store.game.configSnapshot) return null;
  let dartIndex = botQuickScoreDartIndex(
    context.$store.game.turns,
    botSeat.participantRef,
    dartsPerVisit,
  );
  const fold = playFoldBotQuickScoreVisit(
    factory,
    context.$store.game.configSnapshot,
    context.engine.facts(),
    (state) => throwDart(state, dartIndex++),
    dartsPerVisit,
  );
  if (!(await playAnimateBotDarts(context, botSeat.participantRef, fold.darts)))
    return null;
  return fold.totalScore;
}

/**
 * The darts a VISUAL_BOARD session's board should currently show stuck in
 * it: the last turn's located darts, or none once that turn's own
 * reveal-then-clear timer (`playCommitDart`) has fired. Extracted from Bob's
 * 27's own `visitMarkers` override so Singles/Doubles Training can reuse it
 * instead of hand-rolling the same hidden-turn check.
 */
export function playVisitMarkers<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(context: PlayLifecycleContext<TConfig, TEngine, TResults>): BoardMarker[] {
  if (context.$store.game.turns.at(-1)?.clientKey === context.hiddenTurnKey) {
    return [];
  }
  return markersForTurns(context.$store.game.turns);
}

const EMPTY_PREVIEW_SEGMENTS: readonly GamePreviewSegment[] = [
  { status: "empty" },
  { status: "empty" },
  { status: "empty" },
];

/**
 * The open visit's preview strip, `slots` darts wide (3 unless the game's
 * visit is shorter, as Lawn Darts' 2): the last turn's darts classified
 * hit/miss by the caller's own rule, padded with placeholders (a longer
 * visit, such as DOLF's bonus darts, shows its last `slots`), or all
 * empty once there is no turn yet or its reveal-then-clear timer
 * (`playCommitDart`) has fired. `classify` only runs once a turn exists, so
 * a caller may safely read state that assumes one (e.g. `turns.length - 1`
 * as the current visit's index).
 */
export function playPreviewSegments(
  turns: readonly TurnFact[],
  hiddenTurnKey: string | null,
  classify: (dart: DartFact, index: number) => "hit" | "miss",
  slots = EMPTY_PREVIEW_SEGMENTS.length,
): GamePreviewSegment[] {
  const lastTurn = turns.at(-1);
  if (!lastTurn || lastTurn.clientKey === hiddenTurnKey) {
    return EMPTY_PREVIEW_SEGMENTS.slice(0, slots);
  }
  const first = Math.max(0, lastTurn.darts.length - slots);
  return Array.from({ length: slots }, (_, i) => {
    const dart = lastTurn.darts[first + i];
    if (!dart) return { status: "empty" };
    return { status: classify(dart, first + i) };
  });
}

/** What a failed upload or completion call can carry: an API or auth error code, and a message. */
type SaveFailure = { code?: unknown; message?: string };

/** The longest auth-library message the save error repeats. */
const MAX_CAUSE_MESSAGE = 80;

/**
 * The cause shown inside the save error. An API refusal shows its code and
 * the first block of the server's request id, e.g. ` (UNAUTHORIZED, ref
 * 7f3a91c2)`, so a failed save on a phone can be matched to its Worker log
 * line. Any other coded error (the auth library failing to get a login
 * token) shows its code and its own message, e.g. ` (unexpected_failure:
 * HTTP 502 Bad Gateway)`. Empty when the error carries no code.
 */
function saveFailureCause(error: SaveFailure): string {
  if (typeof error.code !== "string" || !error.code) return "";
  if (error instanceof SessionApiError) {
    const ref = error.requestId ? `, ref ${error.requestId.split("-")[0]}` : "";
    return ` (${error.code}${ref})`;
  }
  const message =
    typeof error.message === "string" && error.message
      ? `: ${error.message.slice(0, MAX_CAUSE_MESSAGE)}`
      : "";
  return ` (${error.code}${message})`;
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
    const alreadyCompleted =
      error.code === "SESSION_ALREADY_COMPLETED" ||
      error.message?.includes("SESSION_ALREADY_COMPLETED");
    if (!alreadyCompleted) {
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
