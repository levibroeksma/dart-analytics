import { SnookerDartsConfig, SnookerDartsV2Config } from "@lib/types";
import { threeDartVersions } from "../three-dart.validator";

/** The longest break: 15 reds, 15 colours and the six final colours. */
const MAX_BREAK_DARTS = 36;

const versionValidator = threeDartVersions({
  label: "Snooker Darts",
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Snooker Darts break is darts, never a dartless total`,
  maxDartsPerTurn: MAX_BREAK_DARTS,
});

/**
 * Snooker Darts: the shared dart-row rules. A turn is a break, one dart per
 * attempt, so it may hold up to 36 darts. Pots, fouls, breaks and the winner
 * are derived on read; a called colour is the dart's intended number with no
 * ring.
 */
export const snookerDartsValidator = versionValidator(SnookerDartsConfig);

/** Snooker Darts V2: V1's batch rules with the reds setting. */
export const snookerDartsV2Validator = versionValidator(SnookerDartsV2Config);
