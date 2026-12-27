import { BlackjackDartsConfig, BlackjackDartsV2Config } from "@lib/types";
import { threeDartVersions } from "../three-dart.validator";

const versionValidator = threeDartVersions({
  label: "Blackjack Darts",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Blackjack Darts visit is 1 to 3 darts, never a dartless total`,
  maxDartsPerTurn: 3,
});

/**
 * Blackjack Darts: the shared three-dart rules, one to three darts a turn (a
 * seat may stick after any dart). A dart's `score` is its board score; the
 * stick, bust, hand and winner are derived on read.
 */
export const blackjackDartsValidator = versionValidator(BlackjackDartsConfig);

/** Blackjack Darts V2: V1's batch rules with the round count. */
export const blackjackDartsV2Validator = versionValidator(
  BlackjackDartsV2Config,
);
