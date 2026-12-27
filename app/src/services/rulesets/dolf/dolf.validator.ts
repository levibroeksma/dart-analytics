import { DolfConfig, DolfV2Config } from "@lib/types";
import { threeDartVersions } from "../three-dart.validator";

const versionValidator = threeDartVersions({
  label: "DOLF",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every DOLF hole is scored dart by dart`,
});

/**
 * DOLF: the shared three-dart rules with no cap on a turn's darts, since
 * every inner bull earns two more and an outer bull is thrown again. A
 * dart's `score` is its board score; hole scores and the winner are derived
 * on read.
 */
export const dolfValidator = versionValidator(DolfConfig);

/** DOLF V2: V1's batch rules with the holes and bull-bonus settings. */
export const dolfV2Validator = versionValidator(DolfV2Config);
