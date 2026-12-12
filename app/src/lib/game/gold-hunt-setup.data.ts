import {
  clampRoundCount,
  createGuestRequiredSetupController,
} from "@lib/game/setup-controller";
import {
  GOLD_HUNT_ROUNDS_MAX,
  GOLD_HUNT_ROUNDS_MIN,
} from "@lib/game/rulesets/types";
import type { GoldHuntSetupContext } from "@lib/types";

/** The round count a Gold Hunt starts on (`gold-hunt.md` §Config & presets). */
const GOLD_HUNT_DEFAULT_ROUNDS = 10;

/** `value` as a whole round count within 5–20; anything not a number falls back to 10. */
export function clampGoldHuntRounds(value: unknown): number {
  return clampRoundCount(
    value,
    GOLD_HUNT_ROUNDS_MIN,
    GOLD_HUNT_ROUNDS_MAX,
    GOLD_HUNT_DEFAULT_ROUNDS,
  );
}

/**
 * Gold Hunt setup controller: the guest-required preset controller plus the
 * round count (10 by default), sent as `rounds`.
 */
export function goldHuntSetup() {
  return {
    ...createGuestRequiredSetupController<GoldHuntSetupContext>({
      gameTypeKey: "GOLD_HUNT",
      rulesetVersionKey: "GOLD_HUNT_V1",
      playHref: "/games/gold-hunt/play",
      label: "Gold Hunt",
      configOverrides: (ctx) => ({ rounds: clampGoldHuntRounds(ctx.rounds) }),
    }),
    rounds: GOLD_HUNT_DEFAULT_ROUNDS,
  };
}
