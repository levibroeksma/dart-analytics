import { Bull500Config, Bull500V2Config } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import type { ThreeDartValidatorOptions } from "@services/types";
import { createThreeDartValidator } from "../three-dart.validator";

function bull500VersionValidator(
  configSchema: ThreeDartValidatorOptions["configSchema"],
): RulesetValidator {
  return createThreeDartValidator({
    label: "Bull 500",
    configSchema,
    dartlessIssue: (clientKey) =>
      `turn ${clientKey} must carry dart rows — every Bull 500 visit is up to 3 darts, never a dartless total`,
    maxDartsPerTurn: 3,
  });
}

/**
 * Bull 500: the shared three-dart rules, capped at three darts a turn. A
 * visit's `totalScore` stays its darts' board-score sum (a bull stores 25 or
 * 50); game points are derived.
 */
export const bull500Validator = bull500VersionValidator(Bull500Config);

/** Bull 500 V2: V1's batch rules with the timed-mode config. */
export const bull500V2Validator = bull500VersionValidator(Bull500V2Config);
