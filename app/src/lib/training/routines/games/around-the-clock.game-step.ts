import { aroundTheClockPlay } from "@lib/game/around-the-clock-play.data";
import { NO_VALUE } from "@modules/training/routines/routine-summary.module";
import { gameAdapter } from "../adapters/game.adapter";
import type { AroundTheClockSeatResult, GameStepResult } from "@lib/types";

/**
 * Reuses Around the Clock's own results snapshot. A routine step is always
 * timed, so laps and the target reached are the result; an untimed seat
 * reads as a dash.
 */
function summarise(seat: AroundTheClockSeatResult): GameStepResult {
  return {
    label: "Around the Clock",
    rows: [
      {
        label: "Laps",
        value: seat.laps === null ? NO_VALUE : String(seat.laps),
      },
      { label: "Reached", value: seat.targetAtEnd ?? NO_VALUE },
      { label: "Accuracy", value: seat.accuracy },
    ],
  };
}

export default gameAdapter({
  rulesetVersionKey: "AROUND_THE_CLOCK_V2",
  headerLabel: "around the clock",
  title: "Around the Clock",
  playFactory: aroundTheClockPlay,
  summarise,
});
