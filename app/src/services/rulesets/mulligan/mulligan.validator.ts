import { MulliganConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createThreeDartValidator } from "../three-dart.validator";

/**
 * Mulligan: the shared three-dart rules. A mark is read off each dart's
 * number and ring, so a visit is always dart rows; its `totalScore` stays the
 * darts' board-score sum. Marks, closes and the winner are derived on read.
 */
export const mulliganValidator: RulesetValidator = createThreeDartValidator({
  label: "Mulligan",
  configSchema: MulliganConfig,
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Mulligan visit is up to 3 darts, never a dartless total`,
});
