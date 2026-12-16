import { createSeatOrderSetupController } from "@lib/game/setup-controller";
import {
  KNOCKOUT_MAX_GUESTS,
  KNOCKOUT_MIN_GUESTS,
} from "@lib/game/knockout-seats";
import type { KnockoutSetupContext } from "@lib/types";

/**
 * Knockout setup controller: every rule locked, two or three guests, seat 1
 * opens in setup order (`knockout.md` §Config & presets).
 */
export function knockoutSetup() {
  return createSeatOrderSetupController<KnockoutSetupContext>(
    {
      gameTypeKey: "KNOCKOUT",
      rulesetVersionKey: "KNOCKOUT_V1",
      playHref: "/games/knockout/play",
      label: "Knockout",
    },
    { min: KNOCKOUT_MIN_GUESTS, max: KNOCKOUT_MAX_GUESTS },
  );
}
