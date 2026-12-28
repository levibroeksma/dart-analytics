import {
  EMPTY_LINE,
  finalLine,
  seatIn,
  seatsOf,
  valueCell,
} from "@lib/stats/replay-presenters/shared";
import type { ReplayPresenter, ReplayStep } from "@lib/types";
import type { Bobs27SeatState, ScoreTrainingSeatState } from "@modules/types";

/** Whether some seat's points differ from its summed visit totals, as a variant that re-scores darts makes them. */
function hasVariantPoints(steps: readonly ReplayStep[]): boolean {
  const last = steps.at(-1);
  if (!last) return false;
  return seatsOf<ScoreTrainingSeatState>(last.after).some((seat) => {
    const boardTotal = steps
      .filter(({ turn }) => turn.participantRef === seat.participantRef)
      .reduce((total, { turn }) => total + (turn.totalScore ?? 0), 0);
    return seat.totalScore !== boardTotal;
  });
}

/** Score Training, read as `score-training-play.data.ts` does (`totalScoreFor`). Its session line shows points only when they differ from the board totals the replay's summary tiles already show. */
export const SCORE_TRAINING: ReplayPresenter = {
  turn({ turn, after }) {
    const seat = seatIn<ScoreTrainingSeatState>(after, turn.participantRef);
    return [valueCell("Total", seat.totalScore)];
  },
  session: (steps) =>
    hasVariantPoints(steps)
      ? finalLine<ScoreTrainingSeatState>(
          steps,
          "Points",
          (seat) => seat.totalScore,
        )
      : EMPTY_LINE,
};

/**
 * Bob's 27, read as `bobs27-play.data.ts` does (the seat's `score`). The
 * session curve is each seat's score after every visit it threw.
 */
export const BOBS27: ReplayPresenter = {
  turn({ turn, after }) {
    const seat = seatIn<Bobs27SeatState>(after, turn.participantRef);
    return [valueCell("Score", seat.score)];
  },
  session(steps) {
    const line = finalLine<Bobs27SeatState>(
      steps,
      "Score",
      (seat) => seat.score,
    );
    return {
      entries: line.entries,
      curves: line.entries.map(({ participantId }) => ({
        participantId,
        points: steps
          .filter(({ turn }) => turn.participantRef === participantId)
          .map(({ after }) => seatIn<Bobs27SeatState>(after, participantId))
          .map((seat) => seat.score),
      })),
    };
  },
};
