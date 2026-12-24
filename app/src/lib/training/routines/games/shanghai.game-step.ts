import { shanghaiPlay } from "@lib/game/shanghai-play.data";
import { NO_VALUE } from "@modules/training/routines/routine-summary.module";
import { gameAdapter } from "../adapters/game.adapter";
import type { ShanghaiSeatResult, GameStepResult } from "@lib/types";

/** Reads Shanghai's own results snapshot: finished runs, the best of them and accuracy. */
function summarise(seat: ShanghaiSeatResult): GameStepResult {
  return {
    label: "Shanghai",
    rows: [
      { label: "Runs", value: String(seat.runs ?? 0) },
      { label: "Best run", value: seat.bestRun ?? NO_VALUE },
      { label: "Accuracy", value: seat.accuracy },
    ],
  };
}

export default gameAdapter({
  rulesetVersionKey: "SHANGHAI_V4",
  headerLabel: "shanghai",
  title: "Shanghai",
  playFactory: shanghaiPlay,
  summarise,
});
