import { Bull500Config } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createThreeDartValidator } from "../three-dart.validator";

/**
 * Bull 500: the shared three-dart rules, capped at three darts a turn. A
 * visit's `totalScore` stays its darts' board-score sum (a bull stores 25 or
 * 50); game points are derived.
 */
export const bull500Validator: RulesetValidator = createThreeDartValidator({
  label: "Bull 500",
  configSchema: Bull500Config,
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Bull 500 visit is up to 3 darts, never a dartless total`,
  maxDartsPerTurn: 3,
});
