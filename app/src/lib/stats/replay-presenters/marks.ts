import { mulliganReachedLabel } from "@lib/game/mulligan-seats";
import {
  finalLine,
  seatIn,
  seatPresenter,
  seatsOf,
  valueCell,
} from "@lib/stats/replay-presenters/shared";
import { closedCount } from "@modules/game/bingo-darts.engine.module";
import {
  effectiveMarks,
  MARKS_TO_CLOSE,
} from "@modules/game/marks-close.module";
import type { ReplayPresenter } from "@lib/types";
import type {
  BingoDartsSeatState,
  MarksDuelSeat,
  MulliganSeatState,
} from "@modules/types";

/** Runs a marks seat has closed out against the clock; 0 for an untimed seat. */
function finishedRuns(seat: MarksDuelSeat): number {
  return seat.runs?.finished.length ?? 0;
}

/**
 * Cricket, Tactics and Mickey Mouse, read off the play page: after each visit, the seat's
 * capped marks and closed objectives, plus points for two seats; the session
 * line is darts thrown, or points for two seats. Against the clock a visit
 * also names its run, the visit that closes a run shows it closed out rather
 * than the next one's clean board, and the session line is the runs finished.
 */
export function marksPresenter(objectiveCount: number): ReplayPresenter {
  return {
    turn({ turn, before, after }) {
      const seat = seatIn<MarksDuelSeat>(after, turn.participantRef);
      const run = finishedRuns(seatIn(before, turn.participantRef));
      const marks =
        finishedRuns(seat) > run
          ? seat.marks.map(() => MARKS_TO_CLOSE)
          : seat.marks;
      const closed = marks.filter((count) => count === MARKS_TO_CLOSE).length;
      const cells = [
        ...(seat.runs ? [valueCell("Run", run + 1)] : []),
        valueCell("Marks", effectiveMarks({ ...seat, marks })),
        valueCell("Closed", `${closed}/${objectiveCount}`),
      ];
      return seatsOf<MarksDuelSeat>(after).length > 1
        ? [...cells, valueCell("Points", seat.points)]
        : cells;
    },
    session(steps) {
      const seats = seatsOf<MarksDuelSeat>(
        steps.at(-1)?.after ?? { seats: [] },
      );
      if (seats[0]?.runs) {
        return finalLine<MarksDuelSeat>(steps, "Runs", finishedRuns);
      }
      return seats.length > 1
        ? finalLine<MarksDuelSeat>(steps, "Points", (seat) => seat.points)
        : finalLine<MarksDuelSeat>(steps, "Darts", (seat) => seat.dartsThrown);
    },
  };
}

/**
 * Mulligan: the target the visit started on, the marks it made and the
 * numbers closed after it; the session line is each seat's numbers closed.
 */
export const MULLIGAN = seatPresenter<MulliganSeatState>(
  (prior, seat) => [
    ["Target", mulliganReachedLabel(prior)],
    ["Marks", seat.hits - prior.hits],
    ["Closed", seat.closed],
  ],
  "Closed",
  (seat) => seat.closed,
);

/**
 * Bingo Darts: the marks the visit put on the thrower's card and the numbers
 * closed after it, of five; the session line is each seat's numbers closed.
 */
export const BINGO_DARTS = seatPresenter<BingoDartsSeatState>(
  (prior, seat) => [
    ["Marks", effectiveMarks(seat) - effectiveMarks(prior)],
    ["Closed", `${closedCount(seat)}/5`],
  ],
  "Closed",
  (seat) => closedCount(seat),
);
