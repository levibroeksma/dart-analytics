import { SnookerDartsConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createThreeDartValidator } from "../three-dart.validator";

/** The longest break: 15 reds, 15 colours and the six final colours. */
const MAX_BREAK_DARTS = 36;

/**
 * Snooker Darts: the shared dart-row rules with an empty config. A turn is a
 * break, one dart per attempt, so it may hold up to 36 darts. Pots, fouls,
 * breaks and the winner are derived on read; a called colour is the dart's
 * intended number with no ring.
 */
export const snookerDartsValidator: RulesetValidator = createThreeDartValidator(
  {
    label: "Snooker Darts",
    configSchema: SnookerDartsConfig,
    dartlessIssue: (clientKey) =>
      `turn ${clientKey} must carry dart rows — every Snooker Darts break is darts, never a dartless total`,
    maxDartsPerTurn: MAX_BREAK_DARTS,
  },
);
