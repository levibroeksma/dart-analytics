import { scoreTrainingPlay } from "@lib/game/score-training-play.data";
import { gameAdapter } from "../adapters/game.adapter";
import type { ScoreTrainingSeatResult, GameStepResult } from "@lib/types";

/**
 * Reuses Score Training's own results snapshot. `ScoreTrainingSeatResult`
 * carries no per-visit dart count (only `total`/`threeDartAverage`/etc.), so
 * — unlike Switching/Double Pattern — this summary has no "Darts" row.
 */
function summarise(seat: ScoreTrainingSeatResult): GameStepResult {
  return {
    label: "Scoring",
    rows: [
      { label: "Points", value: String(seat.total) },
      { label: "Average", value: seat.threeDartAverage },
    ],
  };
}

export default gameAdapter({
  rulesetVersionKey: "SCORE_TRAINING_V1",
  headerLabel: "scoring",
  title: "Score Training",
  playFactory: scoreTrainingPlay,
  summarise,
});
