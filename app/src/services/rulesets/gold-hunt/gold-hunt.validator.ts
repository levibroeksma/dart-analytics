import { GoldHuntConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createThreeDartValidator } from "../three-dart.validator";

/**
 * Gold Hunt: the shared three-dart rules, three darts a turn. A dart's
 * `score` is its board score; running scores, gold and the winner are
 * derived on read.
 */
export const goldHuntValidator: RulesetValidator = createThreeDartValidator({
  label: "Gold Hunt",
  configSchema: GoldHuntConfig,
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Gold Hunt visit is 3 darts, never a dartless total`,
  maxDartsPerTurn: 3,
});
