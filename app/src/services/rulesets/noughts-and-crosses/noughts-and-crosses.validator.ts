import { NoughtsAndCrossesConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createBandedBoardValidator } from "../three-dart.validator";

/**
 * Noughts and Crosses: board capture only, since the grid's Small and Large
 * squares are the outer and inner single bands; no unbanded `SINGLE`, one to
 * three darts a turn (a line or the ninth claim ends the game mid-visit) and
 * an empty config. Claims, the line and the winner are derived on read.
 */
export const noughtsAndCrossesValidator: RulesetValidator =
  createBandedBoardValidator({
    label: "Noughts and Crosses",
    configSchema: NoughtsAndCrossesConfig,
    dartlessIssue: (clientKey) =>
      `turn ${clientKey} must carry dart rows — every Noughts and Crosses visit is 1 to 3 darts`,
    maxDartsPerTurn: 3,
  });
