import { Bull500Config, Bull500V2Config, Bull500V3Config } from "@lib/types";
import { threeDartVersions } from "../three-dart.validator";

const versionValidator = threeDartVersions({
  label: "Bull 500",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Bull 500 visit is up to 3 darts, never a dartless total`,
  maxDartsPerTurn: 3,
});

/**
 * Bull 500: the shared three-dart rules, capped at three darts a turn. A
 * visit's `totalScore` stays its darts' board-score sum (a bull stores 25 or
 * 50); game points are derived.
 */
export const bull500Validator = versionValidator(Bull500Config);

/** Bull 500 V2: V1's batch rules with the timed-mode config. */
export const bull500V2Validator = versionValidator(Bull500V2Config);

/** Bull 500 V3: V1's batch rules with the clock, target and live number as settings. */
export const bull500V3Validator = versionValidator(Bull500V3Config);
