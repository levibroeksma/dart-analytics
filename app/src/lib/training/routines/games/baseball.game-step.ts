import { baseballPlay } from "@lib/game/baseball-play.data";
import { NO_VALUE } from "@modules/training/routines/routine-summary.module";
import { gameAdapter } from "../adapters/game.adapter";
import type { BaseballSeatResult, GameStepResult } from "@lib/types";

/** Reads Baseball Darts' own results snapshot: finished games, the best of them, then every game's runs and accuracy. */
function summarise(seat: BaseballSeatResult): GameStepResult {
  return {
    label: "Baseball Darts",
    rows: [
      { label: "Games completed", value: String(seat.gamesCompleted ?? 0) },
      { label: "Best game", value: String(seat.bestGame ?? NO_VALUE) },
      { label: "Total runs", value: String(seat.totalRuns ?? seat.runs) },
      { label: "Accuracy", value: seat.accuracy },
    ],
  };
}

export default gameAdapter({
  rulesetVersionKey: "BASEBALL_V2",
  headerLabel: "baseball",
  title: "Baseball Darts",
  playFactory: baseballPlay,
  summarise,
});
