import { LawnDartsConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createThreeDartValidator } from "../three-dart.validator";

/**
 * Lawn Darts: the shared dart-row rules, at most two darts a turn (a seat's
 * two darts at the bull) and an empty config. Ringers, each round's net gain,
 * busts and the winner are derived on read.
 */
export const lawnDartsValidator: RulesetValidator = createThreeDartValidator({
  label: "Lawn Darts",
  configSchema: LawnDartsConfig,
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Lawn Darts visit is 1 or 2 darts at the bull, never a dartless total`,
  maxDartsPerTurn: 2,
});
