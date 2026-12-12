import { GolfDartsConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createThreeDartValidator } from "../three-dart.validator";

/**
 * Golf Darts: the shared three-dart rules, one to three darts a turn (a
 * seat may stop after any dart). A dart's `score` is its board score;
 * strokes and the winner are derived on read.
 */
export const golfDartsValidator: RulesetValidator = createThreeDartValidator({
  label: "Golf Darts",
  configSchema: GolfDartsConfig,
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Golf Darts visit is 1 to 3 darts, never a dartless total`,
  maxDartsPerTurn: 3,
});
