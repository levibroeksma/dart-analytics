import { createSeatOrderSetupController } from "@lib/game/setup-controller";
import {
  LAWN_DARTS_MAX_GUESTS,
  LAWN_DARTS_MIN_GUESTS,
} from "@lib/game/lawn-darts-seats";
import type { LawnDartsSetupContext } from "@lib/types";

/** Lawn Darts setup controller: one guest, seat 1 throwing first every round (`lawn-darts-indoor.md` §Config & presets); nothing else is editable. */
export function lawnDartsSetup() {
  return createSeatOrderSetupController<LawnDartsSetupContext>(
    {
      gameTypeKey: "LAWN_DARTS",
      rulesetVersionKey: "LAWN_DARTS_V1",
      playHref: "/games/lawn-darts/play",
      label: "Lawn Darts",
    },
    { min: LAWN_DARTS_MIN_GUESTS, max: LAWN_DARTS_MAX_GUESTS },
  );
}
