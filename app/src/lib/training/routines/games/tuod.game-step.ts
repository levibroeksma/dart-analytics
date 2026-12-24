import { tuodPlay } from "@lib/game/tuod-play.data";
import { NO_VALUE } from "@modules/training/routines/routine-summary.module";
import { gameAdapter } from "../adapters/game.adapter";
import type { TuodSeatResult, GameStepResult } from "@lib/types";

/**
 * Reuses TUOD's own results snapshot rather than recomputing it;
 * `checkoutPercentage` is null whenever the session was not played on the
 * visual board.
 */
function summarise(seat: TuodSeatResult): GameStepResult {
  return {
    label: "Finishing",
    rows: [
      { label: "Target reached", value: String(seat.target) },
      { label: "Checkout %", value: seat.checkoutPercentage ?? NO_VALUE },
    ],
  };
}

export default gameAdapter({
  rulesetVersionKey: "TUOD_V1",
  headerLabel: "finishing",
  title: "Ten Up One Down",
  playFactory: tuodPlay,
  summarise,
});
