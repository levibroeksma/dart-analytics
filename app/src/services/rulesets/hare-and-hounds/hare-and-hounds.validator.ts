import { HareAndHoundsConfig, HareAndHoundsV2Config } from "@lib/types";
import { threeDartVersions } from "../three-dart.validator";

const versionValidator = threeDartVersions({
  label: "Hare and Hounds",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Hare and Hounds visit is up to 3 darts, never a dartless total`,
  maxDartsPerTurn: 3,
});

/**
 * Hare and Hounds: the shared three-dart rules, capped at three darts a turn
 * (the winning step ends the visit early). A dart's `score` is its board
 * score; steps and ring positions are derived on read.
 */
export const hareAndHoundsValidator = versionValidator(HareAndHoundsConfig);

/** Hare and Hounds V2: V1's batch rules with the Hound's start and move-on settings. */
export const hareAndHoundsV2Validator = versionValidator(HareAndHoundsV2Config);
