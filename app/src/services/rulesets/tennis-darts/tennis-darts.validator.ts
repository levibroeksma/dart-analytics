import { TennisDartsConfig, TennisDartsV2Config } from "@lib/types";
import { threeDartVersions } from "../three-dart.validator";

const versionValidator = threeDartVersions({
  label: "Tennis Darts",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Tennis Darts visit is 1 to 3 darts, never a dartless total`,
  maxDartsPerTurn: 3,
});

/**
 * Tennis Darts: the shared three-dart rules, one to three darts a turn (a
 * server's Ace is a one-dart visit) and the match length in sets. Each dart's
 * number and ring are kept; half totals, points, games, sets and the winner
 * are derived on read.
 */
export const tennisDartsValidator = versionValidator(TennisDartsConfig);

/** Tennis Darts V2: V1's batch rules with the match length and the Ace setting. */
export const tennisDartsV2Validator = versionValidator(TennisDartsV2Config);
