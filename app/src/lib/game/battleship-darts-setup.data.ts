import { createSeatOrderSetupController } from "@lib/game/setup-controller";
import {
  BATTLESHIP_DARTS_MAX_GUESTS,
  BATTLESHIP_DARTS_MIN_GUESTS,
} from "@lib/game/battleship-darts-seats";
import type { BattleshipDartsSetupContext } from "@lib/types";

/** Battleship Darts setup controller: one guest, seat 1 at the table first (`battleship-darts.md` §Config & presets); nothing else is editable. */
export function battleshipDartsSetup() {
  return createSeatOrderSetupController<BattleshipDartsSetupContext>(
    {
      gameTypeKey: "BATTLESHIP_DARTS",
      rulesetVersionKey: "BATTLESHIP_DARTS_V1",
      playHref: "/games/battleship-darts/play",
      label: "Battleship Darts",
    },
    { min: BATTLESHIP_DARTS_MIN_GUESTS, max: BATTLESHIP_DARTS_MAX_GUESTS },
  );
}
