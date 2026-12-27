import { createSeatOrderSetupController } from "@lib/game/setup-controller";
import {
  SHOVE_HAPENNY_MAX_GUESTS,
  SHOVE_HAPENNY_MIN_GUESTS,
} from "@lib/game/shove-hapenny-seats";
import { SHOVE_HAPENNY_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { ShoveHapennySetupContext } from "@lib/types";

/** Shove Ha'penny setup controller: one guest, thrown in setup order (`shove-hapenny.md` §Config & presets). */
export function shoveHapennySetup() {
  return createSeatOrderSetupController<ShoveHapennySetupContext>(
    {
      gameTypeKey: "SHOVE_HAPENNY",
      rulesetVersionKey: "SHOVE_HAPENNY_V2",
      settings: SHOVE_HAPENNY_DEFAULTS,
      playHref: "/games/shove-hapenny/play",
      label: "Shove Ha'penny",
    },
    { min: SHOVE_HAPENNY_MIN_GUESTS, max: SHOVE_HAPENNY_MAX_GUESTS },
  );
}
