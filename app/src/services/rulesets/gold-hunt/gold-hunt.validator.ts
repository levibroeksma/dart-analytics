import { GoldHuntConfig, GoldHuntV2Config } from "@lib/types";
import { threeDartVersions } from "../three-dart.validator";

const versionValidator = threeDartVersions({
  label: "Gold Hunt",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Gold Hunt visit is 3 darts, never a dartless total`,
  maxDartsPerTurn: 3,
});

/**
 * Gold Hunt: the shared three-dart rules, three darts a turn. A dart's
 * `score` is its board score; running scores, gold and the winner are
 * derived on read.
 */
export const goldHuntValidator = versionValidator(GoldHuntConfig);

/** Gold Hunt V2: V1's batch rules with the equal-gold setting; an extra round is one more visit. */
export const goldHuntV2Validator = versionValidator(GoldHuntV2Config);
