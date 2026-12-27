import { EnglishCricketConfig, EnglishCricketV2Config } from "@lib/types";
import { threeDartVersions } from "../three-dart.validator";

const versionValidator = threeDartVersions({
  label: "English Cricket",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every English Cricket visit is up to 3 darts, never a dartless total`,
  maxDartsPerTurn: 3,
});

/**
 * English Cricket: the shared three-dart rules, capped at three darts a turn
 * (an innings' tenth wicket ends the bowler's visit early). A dart's `score`
 * is its board score; runs and wickets are derived on read.
 */
export const englishCricketValidator = versionValidator(EnglishCricketConfig);

/** English Cricket V2: V1's batch rules with the wickets, threshold and second-innings settings. */
export const englishCricketV2Validator = versionValidator(
  EnglishCricketV2Config,
);
