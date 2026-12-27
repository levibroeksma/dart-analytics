import { ShootOutConfig, ShootOutV2Config } from "@lib/types";
import { threeDartVersions } from "../three-dart.validator";

const versionValidator = threeDartVersions({
  label: "Shoot Out",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Shoot Out visit is up to 3 darts, never a dartless total`,
});

/**
 * Shoot Out: the shared three-dart rules. Which number each dart landed in
 * decides every hit, so a visit is always dart rows; its `totalScore` stays
 * the darts' board-score sum. Closed numbers and visit points are derived.
 */
export const shootOutValidator = versionValidator(ShootOutConfig);

/** Shoot Out V2: V1's batch rules with the bull setting. */
export const shootOutV2Validator = versionValidator(ShootOutV2Config);
