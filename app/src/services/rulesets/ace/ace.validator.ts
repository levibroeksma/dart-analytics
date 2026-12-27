import { AceConfig, AceV2Config } from "@lib/types";
import { threeDartVersions } from "../three-dart.validator";

const versionValidator = threeDartVersions({
  label: "Ace",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Ace visit is up to 3 darts, never a dartless total`,
});

/**
 * Ace: the shared three-dart rules. A visit's `totalScore` stays its darts'
 * board-score sum and a dart's `score` its board score; Ace points are
 * derived on read from the round's target, never stored.
 */
export const aceValidator = versionValidator(AceConfig);

/** Ace V2: V1's batch rules with the equal-totals setting; an extra round is one more visit. */
export const aceV2Validator = versionValidator(AceV2Config);
