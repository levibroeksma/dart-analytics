import { BowlingDartsConfig } from "@lib/types";
import type { RulesetValidator } from "@services/interfaces";
import { createBandedBoardValidator } from "../three-dart.validator";

/**
 * Bowling Darts: board capture only, since the inner and outer single
 * bands set a dart's pins; no unbanded `SINGLE`, one to three darts a turn
 * (a frame ends at a strike, after two darts, or after up to three in the
 * tenth). A dart's `score` is its board score; pins, frames and the winner
 * are derived on read.
 */
export const bowlingDartsValidator: RulesetValidator =
  createBandedBoardValidator({
    label: "Bowling Darts",
    configSchema: BowlingDartsConfig,
    dartlessIssue: (clientKey) =>
      `turn ${clientKey} must carry dart rows — every Bowling Darts frame is 1 to 3 darts`,
    maxDartsPerTurn: 3,
  });
