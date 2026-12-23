import { NeighboursConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createThreeDartValidator } from "../three-dart.validator";

/** A batch bound on one visit: three throws plus bull extras, which have no rule cap; the engine closes the visit on its throws. */
const MAX_VISIT_DARTS = 60;

/**
 * Neighbours: the shared dart-row rules with an empty config, keypad or
 * board capture. A visit is three throws plus two per Red Bull and one per
 * Green Bull, so it may run past three darts; a dart's picks ride on it.
 * Marks, extra throws and the winner are derived on read.
 */
export const neighboursValidator: RulesetValidator = createThreeDartValidator({
  label: "Neighbours",
  configSchema: NeighboursConfig,
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Neighbours visit is darts, never a dartless total`,
  maxDartsPerTurn: MAX_VISIT_DARTS,
});
