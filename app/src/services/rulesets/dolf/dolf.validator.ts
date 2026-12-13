import { DolfConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createThreeDartValidator } from "../three-dart.validator";

/**
 * DOLF: the shared three-dart rules with no cap on a turn's darts, since
 * every inner bull earns two more and an outer bull is thrown again. A
 * dart's `score` is its board score; hole scores and the winner are derived
 * on read.
 */
export const dolfValidator: RulesetValidator = createThreeDartValidator({
  label: "DOLF",
  configSchema: DolfConfig,
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every DOLF hole is scored dart by dart`,
});
