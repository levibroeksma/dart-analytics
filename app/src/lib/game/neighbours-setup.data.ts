import { createSeatOrderSetupController } from "@lib/game/setup-controller";
import {
  NEIGHBOURS_MAX_GUESTS,
  NEIGHBOURS_MIN_GUESTS,
} from "@lib/game/neighbours-seats";
import type { NeighboursSetupContext } from "@lib/types";

/** Neighbours setup controller: solo or up to three guests, seat 1 throws first (`neighbours.md` §Config & presets); nothing else is editable. */
export function neighboursSetup() {
  return createSeatOrderSetupController<NeighboursSetupContext>(
    {
      gameTypeKey: "NEIGHBOURS",
      rulesetVersionKey: "NEIGHBOURS_V1",
      playHref: "/games/neighbours/play",
      label: "Neighbours",
    },
    { min: NEIGHBOURS_MIN_GUESTS, max: NEIGHBOURS_MAX_GUESTS },
  );
}
