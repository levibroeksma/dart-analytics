import { BattleshipDartsConfig, BattleshipDartsV2Config } from "@lib/types";
import { bandedBoardVersions } from "../three-dart.validator";

const versionValidator = bandedBoardVersions({
  label: "Battleship Darts",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Battleship Darts visit is 1 to 3 darts`,
  maxDartsPerTurn: 3,
});

/**
 * Battleship Darts: board capture only, since the fleet tells the large and
 * small single bands apart; no unbanded `SINGLE`, one to three darts a visit,
 * each carrying the defender's declared result. Hits, sinks and the winner
 * are derived on read.
 */
export const battleshipDartsValidator = versionValidator(BattleshipDartsConfig);

/** Battleship Darts V2: V1's batch rules with the fleet setting. */
export const battleshipDartsV2Validator = versionValidator(
  BattleshipDartsV2Config,
);
