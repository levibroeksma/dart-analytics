import { BowlsDartsConfig, BowlsDartsV2Config } from "@lib/types";
import { threeDartVersions } from "../three-dart.validator";

const versionValidator = threeDartVersions({
  label: "Bowls Darts",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Bowls Darts visit is 1 to 3 darts, never a dartless total`,
  maxDartsPerTurn: 3,
});

/**
 * Bowls Darts: the shared three-dart rules, at most three darts a turn (a
 * jack dart is a one-dart turn; the end-closing dart may end the game).
 * Each dart's number is its fact; the jack, distances, end points and winner
 * are derived on read.
 */
export const bowlsDartsValidator = versionValidator(BowlsDartsConfig);

/** Bowls Darts V2: V1's batch rules with the target and scoring settings. */
export const bowlsDartsV2Validator = versionValidator(BowlsDartsV2Config);
