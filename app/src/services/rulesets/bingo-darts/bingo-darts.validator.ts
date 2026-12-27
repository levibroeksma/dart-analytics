import { BingoDartsConfig, BingoDartsV2Config } from "@lib/types";
import { threeDartVersions } from "../three-dart.validator";

const versionValidator = threeDartVersions({
  label: "Bingo Darts",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Bingo Darts visit is up to 3 darts, never a dartless total`,
});

/**
 * Bingo Darts: the shared three-dart rules and the dealt cards (five
 * different numbers each, none on two cards). A mark is read off each dart's
 * number and ring, so a visit is always dart rows; its `totalScore` stays the
 * darts' board-score sum. Marks, closes and the winner are derived on read.
 */
export const bingoDartsValidator = versionValidator(BingoDartsConfig);

/** Bingo Darts V2: V1's batch rules with the dealt cards and the closing order. */
export const bingoDartsV2Validator = versionValidator(BingoDartsV2Config);
