import { bull500Play } from "@lib/game/bull-500-play.data";
import { NO_VALUE } from "@modules/training/routines/routine-summary.module";
import { gameAdapter } from "../adapters/game.adapter";
import type { Bull500SeatResult, GameStepResult } from "@lib/types";

/**
 * Reuses Bull 500's own results snapshot. A routine step is always timed, so
 * the runs completed and the best run are the result; an untimed seat reads
 * as a dash.
 */
function summarise(seat: Bull500SeatResult): GameStepResult {
  return {
    label: "Bull 500",
    rows: [
      {
        label: "Runs completed",
        value: seat.runs === null ? NO_VALUE : String(seat.runs),
      },
      { label: "Best run", value: seat.bestRun ?? NO_VALUE },
      { label: "Useful unlocks", value: seat.usefulUnlockRate },
    ],
  };
}

export default gameAdapter({
  rulesetVersionKey: "BULL_500_V2",
  headerLabel: "bull 500",
  title: "Bull 500",
  playFactory: bull500Play,
  summarise,
});
