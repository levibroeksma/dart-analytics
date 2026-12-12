import { Indy500Config } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createThreeDartValidator } from "../three-dart.validator";

/**
 * Indy 500: the shared three-dart rules, capped at three darts a turn (a
 * visit ends early at the dart that busts or wins). A dart's `score` is its
 * board score; pit stops and game points are derived on read.
 */
export const indy500Validator: RulesetValidator = createThreeDartValidator({
  label: "Indy 500",
  configSchema: Indy500Config,
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Indy 500 visit is up to 3 darts, never a dartless total`,
  maxDartsPerTurn: 3,
});
