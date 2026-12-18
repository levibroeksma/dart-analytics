import { createSeatOrderSetupController } from "@lib/game/setup-controller";
import {
  HIGH_AND_LOW_MAX_GUESTS,
  HIGH_AND_LOW_MIN_GUESTS,
} from "@lib/game/high-and-low-seats";
import type { HighAndLowSetupContext } from "@lib/types";

/**
 * High and Low setup controller: every rule locked, one to three guests,
 * seat 1 opens in setup order (`high-and-low.md` §Config & presets).
 */
export function highAndLowSetup() {
  return createSeatOrderSetupController<HighAndLowSetupContext>(
    {
      gameTypeKey: "HIGH_AND_LOW",
      rulesetVersionKey: "HIGH_AND_LOW_V1",
      playHref: "/games/high-and-low/play",
      label: "High and Low",
    },
    { min: HIGH_AND_LOW_MIN_GUESTS, max: HIGH_AND_LOW_MAX_GUESTS },
  );
}
