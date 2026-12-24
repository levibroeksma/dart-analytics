import {
  fetchConfigurationPresets,
  type ConfigurationPresetData,
} from "@client/api/configuration-templates";
import { fetchActiveSessions } from "@client/api/sessions";
import { clampOneTwentyOneDuration } from "@lib/game/one-twenty-one-duration";
import { startPresetSession } from "@lib/game/setup-controller";
import { createSetupSession } from "@lib/game/setup-session";
import { addBotOpponent, addTypedGuest } from "@lib/game/guest-list";
import type {
  OneTwentyOneDurationType,
  OneTwentyOneSetupContext,
} from "./types";

const GAME_TYPE_KEY = "ONE_TWENTY_ONE";

type ClampableDuration = Exclude<OneTwentyOneDurationType, "TARGET">;

const FALLBACK_DURATION: Record<ClampableDuration, number> = {
  ROUNDS: 10,
  MINUTES: 5,
};

/**
 * Reads `duration_value` off a preset's `configuration`, which the API types
 * as `Record<string, unknown>`. Returns undefined when the key is absent or
 * not a number (always the case for the TARGET preset), so callers fall back
 * to `FALLBACK_DURATION` for ROUNDS/MINUTES, or to `null` for TARGET.
 */
function durationValueOf(preset: ConfigurationPresetData | undefined) {
  const raw = preset?.configuration?.duration_value;
  return typeof raw === "number" ? raw : undefined;
}

/** Whether this session will seat a second player — guest or DartBot. */
function guested(ctx: OneTwentyOneSetupContext): boolean {
  return ctx.guests.length > 0 || ctx.bot !== null;
}

/** The stop-mode override, clamping `ctx.durationValue` in place for ROUNDS and MINUTES. */
function durationOverrides(
  ctx: OneTwentyOneSetupContext,
): Record<string, unknown> {
  if (ctx.durationType === "TARGET") return { duration_type: "TARGET" };
  const { value } = clampOneTwentyOneDuration(
    ctx.durationType,
    ctx.durationValue,
  );
  ctx.durationValue = value;
  return { duration_type: ctx.durationType, duration_value: value };
}

/**
 * The `overrides` record `start()` sends: every `121_V3` field, since no
 * preset carries the rule settings. Safehouse has no effect when a fail
 * repeats the target, so EASY always sends it off.
 */
function resolveStartOverrides(
  ctx: OneTwentyOneSetupContext,
): Record<string, unknown> {
  return {
    ...durationOverrides(ctx),
    dart_budget: Number(ctx.dartBudget),
    fail_rule: ctx.failRule,
    safehouse: ctx.failRule !== "EASY" && ctx.safehouse,
  };
}

/** `oneTwentyOneSetup`'s methods; each reads its instance through `this`. */
const oneTwentyOneSetupMethods = {
  async init(this: OneTwentyOneSetupContext) {
    this.$watch("durationType", (type) => {
      this.selectMode(type);
    });

    this.loadingReconciliation = true;
    try {
      const [presets, activeSessions] = await Promise.all([
        fetchConfigurationPresets(GAME_TYPE_KEY),
        fetchActiveSessions(),
      ]);

      this.presets = presets;
      this.durationType = "TARGET";
      this.durationValue = null;

      await this.reconcile(activeSessions);
    } catch {
      this.showActiveSessionModal = false;
      this.error = "Could not load setup. Check your connection and try again.";
    } finally {
      this.loadingReconciliation = false;
    }
  },

  presetForMode(
    this: OneTwentyOneSetupContext,
    type: OneTwentyOneDurationType,
  ) {
    return this.presets.find((p) => {
      const cfg = p.configuration as { duration_type?: string } | null;
      return cfg?.duration_type === type;
    });
  },

  selectMode(this: OneTwentyOneSetupContext, type: OneTwentyOneDurationType) {
    this.durationType = type;
    this.durationValue =
      type === "TARGET"
        ? null
        : (durationValueOf(this.presetForMode(type)) ??
          FALLBACK_DURATION[type]);
  },

  addGuest(this: OneTwentyOneSetupContext) {
    if (addTypedGuest(this)) this.forceTargetIfGuested();
  },

  addBot(this: OneTwentyOneSetupContext) {
    if (addBotOpponent(this)) this.forceTargetIfGuested();
  },

  /**
   * ROUNDS/MINUTES have no established 1v1 win condition (see the design
   * spec's Decisions section) — mirrors `scoreTrainingSetup()`'s own
   * `forceRoundsIfGuested`.
   */
  forceTargetIfGuested(this: OneTwentyOneSetupContext) {
    if (guested(this)) this.durationType = "TARGET";
  },

  /**
   * Unreachable while this game has an ACTIVE session, held here or
   * elsewhere: the setup modal hides the picker until the player
   * continues or abandons it (single active session, D118; D460).
   */
  async start(this: OneTwentyOneSetupContext) {
    if (this.loading) return;
    const preset = this.presetForMode(this.durationType);
    if (!preset) {
      this.error = "Could not find a preset for this mode.";
      return;
    }

    await startPresetSession(this, {
      gameTypeKey: GAME_TYPE_KEY,
      rulesetVersionKey: "121_V3",
      playHref: "/games/121/play",
      preset,
      overrides: resolveStartOverrides(this),
    });
  },
};

export function oneTwentyOneSetup() {
  return {
    ...createSetupSession({
      gameTypeKey: GAME_TYPE_KEY,
      playHref: "/games/121/play",
    }),
    presets: [] as ConfigurationPresetData[],
    durationType: "TARGET" as OneTwentyOneDurationType,
    durationValue: null as number | string | null,
    dartBudget: "9" as OneTwentyOneSetupContext["dartBudget"],
    failRule: "EASY" as OneTwentyOneSetupContext["failRule"],
    safehouse: false,
    ...oneTwentyOneSetupMethods,
  };
}
