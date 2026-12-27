import { FootballDartsConfig, FootballDartsV2Config } from "@lib/types";
import { threeDartVersions } from "../three-dart.validator";

const versionValidator = threeDartVersions({
  label: "Football Darts",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Football Darts visit is up to 3 darts, never a dartless total`,
  maxDartsPerTurn: 3,
});

/**
 * Football Darts: the shared three-dart rules, capped at three darts a turn
 * (the tenth goal ends the visit early). A dart's `score` is its board
 * score; possession and goals are derived on read.
 */
export const footballDartsValidator = versionValidator(FootballDartsConfig);

/** Football Darts V2: V1's batch rules with the goals and off-board settings. */
export const footballDartsV2Validator = versionValidator(FootballDartsV2Config);
