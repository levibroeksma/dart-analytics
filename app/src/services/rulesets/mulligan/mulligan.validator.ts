import { MulliganConfig, MulliganV2Config } from "@lib/types";
import { threeDartVersions } from "../three-dart.validator";

const versionValidator = threeDartVersions({
  label: "Mulligan",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Mulligan visit is up to 3 darts, never a dartless total`,
});

/**
 * Mulligan: the shared three-dart rules. A mark is read off each dart's
 * number and ring, so a visit is always dart rows; its `totalScore` stays the
 * darts' board-score sum. Marks, closes and the winner are derived on read.
 */
export const mulliganValidator = versionValidator(MulliganConfig);

/** Mulligan V2: V1's batch rules with the mark, marks-to-close and order settings. */
export const mulliganV2Validator = versionValidator(MulliganV2Config);
