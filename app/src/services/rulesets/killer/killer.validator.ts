import { KillerConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createSeatNumbersValidator } from "../seat-numbers.validator";

/**
 * Killer: the shared three-dart rules, plus one distinct number per seat.
 * A visit's `totalScore` stays its darts' board-score sum.
 */
export const killerValidator: RulesetValidator = createSeatNumbersValidator({
  label: "Killer",
  configSchema: KillerConfig,
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Killer visit is up to 3 darts, never a dartless total`,
});
