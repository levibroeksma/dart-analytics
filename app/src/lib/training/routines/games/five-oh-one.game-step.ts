import { fiveOhOnePlay } from "@lib/game/five-oh-one-play.data";
import { NO_VALUE } from "@modules/training/routines/routine-summary.module";
import { gameAdapter } from "../adapters/game.adapter";
import type { FiveOhOneSeatResult, GameStepResult } from "@lib/types";

/**
 * Reuses 501's own results snapshot. A routine step is always Speed 501, so
 * completed legs are the result; the best leg reads as a dash without one.
 */
function summarise(seat: FiveOhOneSeatResult): GameStepResult {
  return {
    label: "Speed 501",
    rows: [
      { label: "Legs", value: String(seat.legsWon) },
      { label: "Average", value: seat.threeDartAverage },
      {
        label: "Best leg",
        value: seat.bestLeg === "—" ? NO_VALUE : `${seat.bestLeg} darts`,
      },
      { label: "Checkout %", value: seat.checkoutPercentage ?? NO_VALUE },
    ],
  };
}

export default gameAdapter({
  rulesetVersionKey: "501_V3",
  headerLabel: "501",
  title: "Speed 501",
  playFactory: fiveOhOnePlay,
  summarise,
});
