import { PokerDartsConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createThreeDartValidator } from "../three-dart.validator";

/**
 * Poker Darts: the shared three-dart rules, at most three darts a turn.
 * Each dart's number and ring are its cards; the hand, round points and
 * winner are derived on read.
 */
export const pokerDartsValidator: RulesetValidator = createThreeDartValidator({
  label: "Poker Darts",
  configSchema: PokerDartsConfig,
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Poker Darts visit is 3 darts, never a dartless total`,
  maxDartsPerTurn: 3,
});
