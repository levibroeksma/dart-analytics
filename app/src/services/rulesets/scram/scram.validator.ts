import { ScramConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createThreeDartValidator } from "../three-dart.validator";

/**
 * Scram: the shared three-dart rules. Which target each dart landed in
 * decides every close and every point, so a visit is always dart rows; its
 * `totalScore` stays the darts' board-score sum. Roles, open targets and
 * Scorer totals are derived.
 */
export const scramValidator: RulesetValidator = createThreeDartValidator({
  label: "Scram",
  configSchema: ScramConfig,
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Scram visit is up to 3 darts, never a dartless total`,
});
