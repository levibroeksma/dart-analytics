import { BowlsDartsConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createThreeDartValidator } from "../three-dart.validator";

/**
 * Bowls Darts: the shared three-dart rules, at most three darts a turn (a
 * jack dart is a one-dart turn; the end-closing dart may end the game).
 * Each dart's number is its fact; the jack, distances, end points and winner
 * are derived on read.
 */
export const bowlsDartsValidator: RulesetValidator = createThreeDartValidator({
  label: "Bowls Darts",
  configSchema: BowlsDartsConfig,
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Bowls Darts visit is 1 to 3 darts, never a dartless total`,
  maxDartsPerTurn: 3,
});
