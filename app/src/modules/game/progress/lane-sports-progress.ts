import {
  BOWLING_DARTS_FRAMES,
  foldBowlingDartsState,
} from "@modules/game/bowling-darts.engine.module";
import { foldBowlsDartsState } from "@modules/game/bowls-darts.engine.module";
import { foldDolfState } from "@modules/game/dolf.engine.module";
import { foldGolfDartsState } from "@modules/game/golf-darts.engine.module";
import { foldLawnDartsState } from "@modules/game/lawn-darts.engine.module";
import { playersLabel, seatProgress } from "./progress-kit";

const golfDarts = seatProgress({
  fold: foldGolfDartsState,
  value: "strokes",
  label: "STROKES",
  detail: ({ seat, config }) => [
    "1v1",
    (seat?.visits ?? 0) >= config.holes
      ? "Playoff"
      : `Hole ${seat?.hole ?? 1} of ${config.holes}`,
  ],
});

const dolf = seatProgress({
  fold: foldDolfState,
  value: "total",
  label: "TOTAL",
  detail: ({ seat }) => [
    "1v1",
    seat ? `Hole ${seat.hole} of ${seat.lastHole}` : "",
  ],
});

const bowlingDarts = seatProgress({
  fold: foldBowlingDartsState,
  value: "total",
  label: "TOTAL",
  detail: ({ seat }) => {
    const frame = seat?.frame ?? 1;
    return [
      "1v1",
      frame > BOWLING_DARTS_FRAMES
        ? "Tie-break"
        : `Frame ${frame} of ${BOWLING_DARTS_FRAMES}`,
    ];
  },
});

const bowlsDarts = seatProgress({
  fold: foldBowlsDartsState,
  value: "score",
  label: "SCORE",
  detail: ({ state, config }) => [playersLabel(config), `End ${state.end}`],
});

const lawnDarts = seatProgress({
  fold: foldLawnDartsState,
  value: "score",
  label: "SCORE",
  detail: ({ state, config }) => [playersLabel(config), `Round ${state.round}`],
});

/** Session summaries of the golf, bowling and lawn games, by ruleset version. */
export const laneSportsProgress = {
  GOLF_DARTS_V1: golfDarts,
  GOLF_DARTS_V2: golfDarts,
  DOLF_V1: dolf,
  DOLF_V2: dolf,
  BOWLING_DARTS_V1: bowlingDarts,
  BOWLS_DARTS_V1: bowlsDarts,
  BOWLS_DARTS_V2: bowlsDarts,
  LAWN_DARTS_V1: lawnDarts,
  LAWN_DARTS_V2: lawnDarts,
};
