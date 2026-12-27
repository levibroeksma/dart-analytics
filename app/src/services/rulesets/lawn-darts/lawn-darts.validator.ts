import { LawnDartsConfig, LawnDartsV2Config } from "@lib/types";
import { threeDartVersions } from "../three-dart.validator";

const versionValidator = threeDartVersions({
  label: "Lawn Darts",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Lawn Darts visit is 1 or 2 darts at the bull, never a dartless total`,
  maxDartsPerTurn: 2,
});

/**
 * Lawn Darts: the shared dart-row rules, at most two darts a turn (a seat's
 * two darts at the bull) and an empty config. Ringers, each round's net gain,
 * busts and the winner are derived on read.
 */
export const lawnDartsValidator = versionValidator(LawnDartsConfig);

/** Lawn Darts V2: V1's batch rules with the winning-total setting. */
export const lawnDartsV2Validator = versionValidator(LawnDartsV2Config);
