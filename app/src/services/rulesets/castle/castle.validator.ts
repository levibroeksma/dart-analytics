import { CastleConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createSeatNumbersValidator } from "../seat-numbers.validator";

/**
 * Castle: the shared three-dart rules capped at three darts a turn (the
 * 15th brick ends the visit early), plus one distinct number per seat. A
 * dart's `score` is its board score; bricks are derived on read.
 */
export const castleValidator: RulesetValidator = createSeatNumbersValidator({
  label: "Castle",
  configSchema: CastleConfig,
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Castle visit is up to 3 darts, never a dartless total`,
  maxDartsPerTurn: 3,
});
