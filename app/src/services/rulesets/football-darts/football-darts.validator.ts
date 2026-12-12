import { FootballDartsConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createThreeDartValidator } from "../three-dart.validator";

/**
 * Football Darts: the shared three-dart rules, capped at three darts a turn
 * (the tenth goal ends the visit early). A dart's `score` is its board
 * score; possession and goals are derived on read.
 */
export const footballDartsValidator: RulesetValidator =
  createThreeDartValidator({
    label: "Football Darts",
    configSchema: FootballDartsConfig,
    dartlessIssue: (clientKey) =>
      `turn ${clientKey} must carry dart rows — every Football Darts visit is up to 3 darts, never a dartless total`,
    maxDartsPerTurn: 3,
  });
