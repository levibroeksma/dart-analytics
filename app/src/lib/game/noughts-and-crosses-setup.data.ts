import { createSeatOrderSetupController } from "@lib/game/setup-controller";
import {
  NOUGHTS_AND_CROSSES_MAX_GUESTS,
  NOUGHTS_AND_CROSSES_MIN_GUESTS,
} from "@lib/game/noughts-and-crosses-seats";
import type { NoughtsAndCrossesSetupContext } from "@lib/types";

/** Noughts and Crosses setup controller: one guest, thrown in setup order (`noughts-and-crosses.md` §Config & presets). */
export function noughtsAndCrossesSetup() {
  return createSeatOrderSetupController<NoughtsAndCrossesSetupContext>(
    {
      gameTypeKey: "NOUGHTS_AND_CROSSES",
      rulesetVersionKey: "NOUGHTS_AND_CROSSES_V1",
      playHref: "/games/noughts-and-crosses/play",
      label: "Noughts and Crosses",
    },
    {
      min: NOUGHTS_AND_CROSSES_MIN_GUESTS,
      max: NOUGHTS_AND_CROSSES_MAX_GUESTS,
    },
  );
}
