import { createSeatOrderSetupController } from "@lib/game/setup-controller";
import {
  STEEPLECHASE_MAX_GUESTS,
  STEEPLECHASE_MIN_GUESTS,
} from "@lib/game/steeplechase-seats";
import { STEEPLECHASE_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { SteeplechaseSetupContext } from "@lib/types";

/**
 * Steeplechase setup controller: the fences, the clearing single, the visits per number and the finish are settings, one to three guests,
 * seat 1 opens in setup order (`steeplechase.md` §Config & presets).
 */
export function steeplechaseSetup() {
  return createSeatOrderSetupController<SteeplechaseSetupContext>(
    {
      gameTypeKey: "STEEPLECHASE",
      rulesetVersionKey: "STEEPLECHASE_V2",
      settings: STEEPLECHASE_DEFAULTS,
      playHref: "/games/steeplechase/play",
      label: "Steeplechase",
    },
    { min: STEEPLECHASE_MIN_GUESTS, max: STEEPLECHASE_MAX_GUESTS },
  );
}
