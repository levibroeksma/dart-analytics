import { bobs27Play } from "@lib/game/bobs27-play.data";
import { gameAdapter } from "../adapters/game.adapter";
import type { Bobs27SeatResult, GameStepResult } from "@lib/types";

/** Reuses Bob's 27's own results snapshot: the final score, the double reached and the hit rate. */
function summarise(seat: Bobs27SeatResult): GameStepResult {
  return {
    label: "Bob's 27",
    rows: [
      { label: "Score", value: String(seat.score) },
      { label: "Reached", value: seat.highestNumberReached },
      { label: "Doubles hit", value: seat.doubleHitRate },
    ],
  };
}

export default gameAdapter({
  rulesetVersionKey: "BOBS27_V3",
  headerLabel: "doubles",
  title: "Bob's 27",
  playFactory: bobs27Play,
  summarise,
});
