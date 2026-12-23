import { BattleshipDartsConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createBandedBoardValidator } from "../three-dart.validator";

/**
 * Battleship Darts: board capture only, since the fleet tells the large and
 * small single bands apart; no unbanded `SINGLE`, one to three darts a visit,
 * each carrying the defender's declared result. Hits, sinks and the winner
 * are derived on read.
 */
export const battleshipDartsValidator: RulesetValidator =
  createBandedBoardValidator({
    label: "Battleship Darts",
    configSchema: BattleshipDartsConfig,
    dartlessIssue: (clientKey) =>
      `turn ${clientKey} must carry dart rows — every Battleship Darts visit is 1 to 3 darts`,
    maxDartsPerTurn: 3,
  });
