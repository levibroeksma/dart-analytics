import { BingoDartsConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createThreeDartValidator } from "../three-dart.validator";

/**
 * Bingo Darts: the shared three-dart rules and the dealt cards (five
 * different numbers each, none on two cards). A mark is read off each dart's
 * number and ring, so a visit is always dart rows; its `totalScore` stays the
 * darts' board-score sum. Marks, closes and the winner are derived on read.
 */
export const bingoDartsValidator: RulesetValidator = createThreeDartValidator({
  label: "Bingo Darts",
  configSchema: BingoDartsConfig,
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Bingo Darts visit is up to 3 darts, never a dartless total`,
});
