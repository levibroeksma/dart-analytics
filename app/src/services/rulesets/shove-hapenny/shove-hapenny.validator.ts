import { ShoveHapennyConfig, ShoveHapennyV2Config } from "@lib/types";
import { threeDartVersions } from "../three-dart.validator";

/**
 * Shove Ha'penny: the shared three-dart rules. A mark is read off each dart's
 * number and ring, so a visit is always dart rows; its `totalScore` stays the
 * darts' board-score sum. Marks, gifts and the winner are derived on read.
 */
const versionValidator = threeDartVersions({
  label: "Shove Ha'penny",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Shove Ha'penny visit is up to 3 darts, never a dartless total`,
  maxDartsPerTurn: 3,
});

export const shoveHapennyValidator = versionValidator(ShoveHapennyConfig);

/** Shove Ha'penny V2: V1's batch rules with the beds and surplus settings. */
export const shoveHapennyV2Validator = versionValidator(ShoveHapennyV2Config);
