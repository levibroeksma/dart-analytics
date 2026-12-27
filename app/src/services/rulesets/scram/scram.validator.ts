import { ScramConfig, ScramV2Config } from "@lib/types";
import { threeDartVersions } from "../three-dart.validator";

const versionValidator = threeDartVersions({
  label: "Scram",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Scram visit is up to 3 darts, never a dartless total`,
});

/**
 * Scram: the shared three-dart rules. Which target each dart landed in
 * decides every close and every point, so a visit is always dart rows; its
 * `totalScore` stays the darts' board-score sum. Roles, open targets and
 * Scorer totals are derived.
 */
export const scramValidator = versionValidator(ScramConfig);

/** Scram V2: V1's batch rules with the targets, marks and closing-order settings. */
export const scramV2Validator = versionValidator(ScramV2Config);
