import { NeighboursConfig, NeighboursV2Config } from "@lib/types";
import { threeDartVersions } from "../three-dart.validator";

/** A batch bound on one visit: three throws plus bull extras, which have no rule cap; the engine closes the visit on its throws. */
const MAX_VISIT_DARTS = 60;

const versionValidator = threeDartVersions({
  label: "Neighbours",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Neighbours visit is darts, never a dartless total`,
  maxDartsPerTurn: MAX_VISIT_DARTS,
});

/**
 * Neighbours: the shared dart-row rules with an empty config, keypad or
 * board capture. A visit is three throws plus two per Red Bull and one per
 * Green Bull, so it may run past three darts; a dart's picks ride on it.
 * Marks, extra throws and the winner are derived on read.
 */
export const neighboursValidator = versionValidator(NeighboursConfig);

/** Neighbours V2: V1's batch rules with the bulls setting. */
export const neighboursV2Validator = versionValidator(NeighboursV2Config);
