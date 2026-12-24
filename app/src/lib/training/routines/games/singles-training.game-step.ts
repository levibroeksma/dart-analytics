import { singlesTrainingPlay } from "@lib/game/singles-training-play.data";
import { NO_VALUE } from "@modules/training/routines/routine-summary.module";
import { gameAdapter } from "../adapters/game.adapter";
import type { SinglesTrainingSeatResult, GameStepResult } from "@lib/types";

/**
 * Reuses Singles Training's own results snapshot. A routine step is always
 * timed, so its runs are the result; an untimed seat reads as a dash.
 */
function summarise(seat: SinglesTrainingSeatResult): GameStepResult {
  const { timed, accuracy } = seat;
  return {
    label: "Singles Training",
    rows: [
      {
        label: "Runs completed",
        value: timed ? String(timed.runsCompleted) : NO_VALUE,
      },
      { label: "Best run", value: timed ? String(timed.bestRun) : NO_VALUE },
      { label: "Accuracy", value: accuracy },
    ],
  };
}

export default gameAdapter({
  rulesetVersionKey: "SINGLES_V5",
  headerLabel: "singles",
  title: "Singles Training",
  playFactory: singlesTrainingPlay,
  summarise,
});
