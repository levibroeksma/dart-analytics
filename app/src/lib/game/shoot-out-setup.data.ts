import { createSeatOrderSetupController } from "@lib/game/setup-controller";
import {
  SHOOT_OUT_MAX_GUESTS,
  SHOOT_OUT_MIN_GUESTS,
} from "@lib/game/shoot-out-seats";
import { SHOOT_OUT_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { ShootOutSetupContext } from "@lib/types";

/**
 * Shoot Out setup controller: the bull in play is a setting, one to three guests,
 * seat 1 opens in setup order (`shoot-out.md` §Config & presets).
 */
export function shootOutSetup() {
  return createSeatOrderSetupController<ShootOutSetupContext>(
    {
      gameTypeKey: "SHOOT_OUT",
      rulesetVersionKey: "SHOOT_OUT_V2",
      settings: SHOOT_OUT_DEFAULTS,
      playHref: "/games/shoot-out/play",
      label: "Shoot Out",
    },
    { min: SHOOT_OUT_MIN_GUESTS, max: SHOOT_OUT_MAX_GUESTS },
  );
}
