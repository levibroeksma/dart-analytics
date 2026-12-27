import { NoughtsAndCrossesConfig, NoughtsAndCrossesV2Config } from "@lib/types";
import { bandedBoardVersions } from "../three-dart.validator";

const versionValidator = bandedBoardVersions({
  label: "Noughts and Crosses",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Noughts and Crosses visit is 1 to 3 darts`,
  maxDartsPerTurn: 3,
});

/**
 * Noughts and Crosses: board capture only, since the grid's Small and Large
 * squares are the outer and inner single bands; no unbanded `SINGLE`, one to
 * three darts a turn (a line or the ninth claim ends the game mid-visit) and
 * an empty config. Claims, the line and the winner are derived on read.
 */
export const noughtsAndCrossesValidator = versionValidator(
  NoughtsAndCrossesConfig,
);

/** Noughts and Crosses V2: V1's batch rules with the grid setting. */
export const noughtsAndCrossesV2Validator = versionValidator(
  NoughtsAndCrossesV2Config,
);
