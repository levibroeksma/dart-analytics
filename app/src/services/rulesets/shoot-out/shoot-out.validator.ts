import { ShootOutConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createThreeDartValidator } from "../three-dart.validator";

/**
 * Shoot Out: the shared three-dart rules. Which number each dart landed in
 * decides every hit, so a visit is always dart rows; its `totalScore` stays
 * the darts' board-score sum. Closed numbers and visit points are derived.
 */
export const shootOutValidator: RulesetValidator = createThreeDartValidator({
  label: "Shoot Out",
  configSchema: ShootOutConfig,
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Shoot Out visit is up to 3 darts, never a dartless total`,
});
