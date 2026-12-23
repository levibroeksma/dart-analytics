import { AcesConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createThreeDartValidator } from "../three-dart.validator";

/**
 * Aces: the shared three-dart rules, one to three darts a turn (a
 * server's Ace is a one-dart visit) and the match length in sets. Each dart's
 * number and ring are kept; half totals, points, games, sets and the winner
 * are derived on read.
 */
export const acesValidator: RulesetValidator = createThreeDartValidator({
  label: "Aces",
  configSchema: AcesConfig,
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Aces visit is 1 to 3 darts, never a dartless total`,
  maxDartsPerTurn: 3,
});
