import { FivesConfig, FivesV2Config } from "@lib/types";
import { threeDartVersions } from "../three-dart.validator";

const versionValidator = threeDartVersions({
  label: "Fives",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Fives visit is up to 3 darts, never a dartless total`,
});

/**
 * Fives: the shared three-dart rules. A visit's `totalScore` stays its
 * darts' board-score sum; an off-board dart is a `MISS` dart with score 0.
 */
export const fivesValidator = versionValidator(FivesConfig);

/** Fives V2: V1's batch rules with the target, finish and off-board settings. */
export const fivesV2Validator = versionValidator(FivesV2Config);
