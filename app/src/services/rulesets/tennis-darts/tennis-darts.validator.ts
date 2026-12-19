import { TennisDartsConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createThreeDartValidator } from "../three-dart.validator";

/**
 * Tennis Darts: the shared three-dart rules, one to three darts a turn (a
 * server's Ace is a one-dart visit) and the match length in sets. Each dart's
 * number and ring are kept; half totals, points, games, sets and the winner
 * are derived on read.
 */
export const tennisDartsValidator: RulesetValidator = createThreeDartValidator({
  label: "Tennis Darts",
  configSchema: TennisDartsConfig,
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Tennis Darts visit is 1 to 3 darts, never a dartless total`,
  maxDartsPerTurn: 3,
});
