import { oneTwentyOnePlay } from "@lib/game/one-twenty-one-play.data";
import { NO_VALUE } from "@modules/training/routines/routine-summary.module";
import { gameAdapter } from "../adapters/game.adapter";
import type { OneTwentyOneSeatResult, GameStepResult } from "@lib/types";

/**
 * Reuses 121's own results snapshot rather than recomputing it;
 * `checkoutPercentage` is null whenever the session was not played on the
 * visual board.
 */
function summarise(seat: OneTwentyOneSeatResult): GameStepResult {
  return {
    label: "121",
    rows: [
      { label: "Target reached", value: String(seat.target) },
      { label: "Checkout %", value: seat.checkoutPercentage ?? NO_VALUE },
    ],
  };
}

export default gameAdapter({
  rulesetVersionKey: "121_V2",
  headerLabel: "121",
  title: "121",
  playFactory: oneTwentyOnePlay,
  summarise,
});
