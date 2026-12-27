import { createSeatOrderSetupController } from "@lib/game/setup-controller";
import {
  HIGH_AND_LOW_MAX_GUESTS,
  HIGH_AND_LOW_MIN_GUESTS,
} from "@lib/game/high-and-low-seats";
import { HIGH_AND_LOW_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { HighAndLowSetupContext } from "@lib/types";

/**
 * High and Low setup controller: the lives and the equal-score rule are settings, one to three guests,
 * seat 1 opens in setup order (`high-and-low.md` §Config & presets).
 */
export function highAndLowSetup() {
  return createSeatOrderSetupController<HighAndLowSetupContext>(
    {
      gameTypeKey: "HIGH_AND_LOW",
      rulesetVersionKey: "HIGH_AND_LOW_V2",
      settings: HIGH_AND_LOW_DEFAULTS,
      playHref: "/games/high-and-low/play",
      label: "High and Low",
    },
    { min: HIGH_AND_LOW_MIN_GUESTS, max: HIGH_AND_LOW_MAX_GUESTS },
  );
}
