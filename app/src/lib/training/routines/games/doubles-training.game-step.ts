import { doublesTrainingPlay } from "@lib/game/doubles-training-play.data";
import {
  NO_VALUE,
  hitRateRow,
} from "@modules/training/routines/routine-summary.module";
import { gameAdapter } from "../adapters/game.adapter";
import type { DoublesTrainingSeatResult, GameStepResult } from "@lib/types";

/**
 * Reuses Doubles Training's own results snapshot. A routine step is always
 * timed, so its completed runs lead and the best of them follows.
 */
function summarise(seat: DoublesTrainingSeatResult): GameStepResult {
  return {
    label: "Doubles Training",
    rows: [
      { label: "Runs completed", value: String(seat.runs ?? 0) },
      { label: "Best run", value: seat.bestRun ?? NO_VALUE },
      { label: "Reached", value: seat.reached ?? NO_VALUE },
      { label: "Darts", value: String(seat.dartsThrown ?? 0) },
      hitRateRow(seat.hits, seat.dartsThrown ?? 0),
    ],
  };
}

export default gameAdapter({
  rulesetVersionKey: "DOUBLES_TRAINING_V3",
  headerLabel: "doubles",
  title: "Doubles Training",
  playFactory: doublesTrainingPlay,
  summarise,
});
