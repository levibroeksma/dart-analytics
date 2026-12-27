import {
  fetchConfigurationPresets,
  type ConfigurationPresetData,
} from "@client/api/configuration-templates";
import { createSession, fetchActiveSessions } from "@client/api/sessions";
import { toSnapshot, toWireConfig } from "@lib/game/rulesets/config-codec";
import { addBotOpponent, addTypedGuest } from "@lib/game/guest-list";
import { createSetupSession } from "@lib/game/setup-session";
import {
  participantsFromGuests,
  starterFirst,
  resolveSessionModePair,
  startSessionInput,
} from "@lib/game/session-mode-resolution";
import { starterFirstNumbers } from "@lib/game/killer-seats";
import type {
  ModePair,
  PresetSetupContext,
  PresetSetupControllerOptions,
  RulesetVersionKey,
  SeatNumbersSetupContext,
} from "./types";

/**
 * The setup controller every preset-driven game shares: load the presets and
 * any active session, then start — create the session, snapshot the config,
 * push it into the game store and navigate to play. The state and the
 * reconcile/retry/continue/abandon methods come from `createSetupSession`.
 *
 * V1 seeds exactly one configuration preset per game; index 0 is always that
 * preset.
 *
 * Bob's 27, Shanghai, Around the Clock, Singles Training, Doubles Training
 * and the guest-required games below use this. `501`, Score Training, 121 and TUOD share
 * `startPresetSession` with it but keep their own `init` and pre-start steps
 * (preset choice, clamping, override building) in a hand-written setup
 * context — routing those through here would need one hook per branch,
 * which is the factory dissolving into its callers (`types.ts`'s
 * `OneTwentyOneSetupContext`/`FiveOhOneSetupContext` docs say the same).
 * The touch list and the reasoning live in
 * `docs/architecture/07-Frontend/09-Adding-A-Game.md`.
 */
export function createPresetSetupController<Ctx extends PresetSetupContext>(
  options: PresetSetupControllerOptions<Ctx>,
) {
  const { gameTypeKey, playHref, label, settings } = options;

  return {
    ...createSetupSession({ gameTypeKey, playHref }),
    ...(settings && { settings: { ...settings } }),
    presets: [] as ConfigurationPresetData[],
    async init(this: Ctx) {
      this.loadingReconciliation = true;
      try {
        const [presets, activeSessions] = await Promise.all([
          fetchConfigurationPresets(gameTypeKey),
          fetchActiveSessions(),
        ]);
        this.presets = presets;
        await this.reconcile(activeSessions);
      } catch {
        this.showActiveSessionModal = false;
        this.error =
          "Could not load setup. Check your connection and try again.";
      } finally {
        this.loadingReconciliation = false;
      }
    },

    addGuest(this: Ctx) {
      addTypedGuest(this);
    },

    addBot(this: Ctx) {
      addBotOpponent(this);
    },

    async start(this: Ctx) {
      const preset = this.presets[0];
      if (!preset) {
        this.error = `Could not find a preset for ${label}.`;
        return;
      }

      const rulesetVersionKey =
        typeof options.rulesetVersionKey === "function"
          ? options.rulesetVersionKey(this)
          : options.rulesetVersionKey;
      await startPresetSession(this, {
        gameTypeKey,
        rulesetVersionKey,
        playHref,
        preset,
        overrides: setupOverrides(options, this, rulesetVersionKey),
      });
    },
  };
}

/**
 * What a setup sends over its preset: its `settings` as wire keys, then the
 * game's own `configOverrides`; undefined when it has neither. A form control
 * writes strings, so a setting whose default is a number is read back as one.
 */
function setupOverrides<Ctx extends PresetSetupContext>(
  { settings, configOverrides }: PresetSetupControllerOptions<Ctx>,
  ctx: Ctx,
  rulesetVersionKey: RulesetVersionKey,
): Record<string, unknown> | undefined {
  const own = configOverrides?.(ctx);
  if (!settings) return own;
  const chosen = ctx.settings as Record<string, unknown>;
  const typed = Object.fromEntries(
    Object.entries(settings).map(([key, fallback]) => [
      key,
      typeof fallback === "number" ? Number(chosen[key]) : chosen[key],
    ]),
  );
  return {
    ...toWireConfig(rulesetVersionKey, typed as never),
    ...own,
  };
}

/** The play snapshot of a preset: its configuration with the overrides, when given, laid over it. */
function presetSnapshot(
  rulesetVersionKey: RulesetVersionKey,
  preset: ConfigurationPresetData,
  overrides: Record<string, unknown> | undefined,
) {
  return toSnapshot(
    rulesetVersionKey,
    overrides
      ? {
          ...(preset.configuration as Record<string, unknown>),
          ...overrides,
        }
      : preset.configuration,
  );
}

/**
 * Starts a session from one configuration preset: snapshot the preset's
 * configuration with `overrides` laid over it, create the session, push it
 * into the game store and navigate to `playHref`. `overrides`, when given,
 * is also sent as the create-session overrides; when absent the key is
 * omitted. `modePair`, when given, replaces the player's settings: an option
 * that one input mode cannot play names the mode it needs. A
 * `SESSION_ALREADY_ACTIVE` rejection re-runs reconciliation
 * instead of showing an error. `loading` is always cleared.
 *
 * Every preset setup ends here: `createPresetSetupController().start` and
 * the hand-written 501, 121, Score Training and TUOD `start` bodies, which
 * keep their own preset choice and clamping and then call this.
 */
export async function startPresetSession<Ctx extends PresetSetupContext>(
  ctx: Ctx,
  spec: {
    gameTypeKey: string;
    rulesetVersionKey: RulesetVersionKey;
    playHref: string;
    preset: ConfigurationPresetData;
    overrides?: Record<string, unknown>;
    modePair?: ModePair;
  },
): Promise<void> {
  const { gameTypeKey, rulesetVersionKey, playHref, preset, overrides } = spec;
  ctx.loading = true;
  ctx.error = "";
  try {
    const configSnapshot = presetSnapshot(rulesetVersionKey, preset, overrides);
    const modePair =
      spec.modePair ??
      resolveSessionModePair(rulesetVersionKey, ctx.$store.settings);
    const participants = starterFirst(
      participantsFromGuests(ctx.guests, ctx.bot),
      ctx.starterIndex,
    );
    const session = await createSession({
      gameTypeKey,
      rulesetVersionKey,
      captureModeKey: modePair.captureModeKey,
      inputModeKey: modePair.inputModeKey,
      config: {
        source: "template",
        templateRef: preset.configurationTemplateId,
        ...(overrides ? { overrides } : {}),
      },
      participants,
    });
    ctx.$store.game.startSession(
      startSessionInput({
        gameTypeKey,
        rulesetVersionKey,
        session,
        templateRef: preset.configurationTemplateId,
        configSnapshot,
        modePair,
      }),
    );
    globalThis.location.href = playHref;
  } catch (err: unknown) {
    const code = (err as { code?: string }).code;
    if (code === "SESSION_ALREADY_ACTIVE") {
      await ctx.retryReconciliation();
      return;
    }
    ctx.error = "Could not start the session. Try again.";
  } finally {
    ctx.loading = false;
  }
}

/**
 * `createPresetSetupController` for a game that needs a second seat: Start
 * needs a guest seated (the setup screens seat one), and `start` is a no-op
 * while `canStart()` is false. Fives, Follow the Leader, Prisoner and Gotcha.
 */
export function createGuestRequiredSetupController<
  Ctx extends PresetSetupContext & { canStart(): boolean },
>(options: PresetSetupControllerOptions<Ctx>) {
  const base = createPresetSetupController<Ctx>(options);
  return {
    ...base,

    canStart(this: Ctx) {
      return this.guests.length > 0;
    },

    async start(this: Ctx) {
      if (!this.canStart()) return;
      await base.start.call(this);
    },
  };
}

/**
 * The setup controller for a game seated in setup order (Knockout, High and
 * Low): the preset controller seating `minGuests` to `maxGuests` guests,
 * with Start going straight to `start` (no starter step); a no-op while
 * blocked.
 */
export function createSeatOrderSetupController<
  Ctx extends PresetSetupContext & { canStart(): boolean },
>(
  options: PresetSetupControllerOptions<Ctx>,
  guests: { min: number; max: number },
) {
  const base = createPresetSetupController<Ctx>(options);
  return {
    ...base,

    canStart(this: Ctx) {
      const seated = this.guests.length;
      return seated >= guests.min && seated <= guests.max;
    },

    addGuest(this: Ctx) {
      addTypedGuest(this, guests.max);
    },

    async beginStart(this: Ctx) {
      if (!this.canStart()) return;
      await base.start.call(this);
    },
  };
}

/**
 * `createSeatOrderSetupController` plus one bounded whole-number setting
 * (Poker Darts' rounds, Bowls Darts' target): the setting starts on
 * `fallback` and is sent as the override `key`, clamped to `min`–`max`.
 */
export function createSeatOrderCountSetupController<
  Ctx extends PresetSetupContext & { canStart(): boolean } & Record<K, number>,
  K extends string,
>(
  options: Omit<PresetSetupControllerOptions<Ctx>, "configOverrides">,
  guests: { min: number; max: number },
  count: { key: K; min: number; max: number; fallback: number },
) {
  const { key, min, max, fallback } = count;
  return {
    ...createSeatOrderSetupController<Ctx>(
      {
        ...options,
        configOverrides: (ctx) => ({
          [key]: clampRoundCount(ctx[key], min, max, fallback),
        }),
      },
      guests,
    ),
    ...({ [key]: fallback } as Record<K, number>),
  };
}

/**
 * The setup controller for a 1v1 game where each seat owns a board number
 * (Killer, Castle): the preset controller plus the two seats' numbers, sent
 * as `seat_numbers` with the starter's number first. Start needs exactly one
 * guest and two different numbers; `start` is a no-op while blocked.
 */
export function createSeatNumbersSetupController<
  Ctx extends SeatNumbersSetupContext,
>(options: Omit<PresetSetupControllerOptions<Ctx>, "configOverrides">) {
  const base = createPresetSetupController<Ctx>({
    ...options,
    configOverrides: (ctx) => ({
      seat_numbers: starterFirstNumbers(ctx.seatNumbers, ctx.starterIndex),
    }),
  });

  return {
    ...base,
    seatNumbers: [20, 19] as [number, number],

    canStart(this: Ctx) {
      return this.startBlockedReason() === "";
    },

    startBlockedReason(this: Ctx) {
      if (this.guests.length === 0)
        return `Add a guest to play ${options.label}.`;
      if (this.guests.length > 1)
        return `${options.label} is 1v1: keep one guest.`;
      if (this.seatNumbers[0] === this.seatNumbers[1])
        return "Pick different numbers.";
      return "";
    },

    async start(this: Ctx) {
      if (!this.canStart()) return;
      await base.start.call(this);
    },
  };
}

/** `value` as a whole round count within `min`–`max`; anything not a number falls back to `fallback`. */
export function clampRoundCount(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(value)));
}
