import type {
  DartZoneKey,
  MarksHit,
  MarksRun,
  MarksSeatState,
  MarksTally,
  MarksTotals,
} from "./types";
import { refuseWhenEnded } from "./turn-log.module";

export const MARKS_TO_CLOSE = 3;
export const DARTS_PER_VISIT = 3;

/** Marks a number ring adds to its own objective. */
export const NUMBER_RING_MARKS: Partial<Record<DartZoneKey, number>> = {
  SINGLE: 1,
  INNER_SINGLE: 1,
  OUTER_SINGLE: 1,
  DOUBLE: 2,
  TREBLE: 3,
};

/** Marks a bull ring adds to the bull. */
export const BULL_RING_MARKS: Partial<Record<DartZoneKey, number>> = {
  OUTER_BULL: 1,
  INNER_BULL: 2,
};

/** A seat with no marks on `objectiveCount` objectives. */
export function initialMarksSeat(
  seat: { participantRef: string; sideKey: string },
  objectiveCount: number,
): MarksSeatState {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    marks: Array.from({ length: objectiveCount }, () => 0),
    closedAtDart: Array.from({ length: objectiveCount }, () => null),
    objectiveHits: Array.from({ length: objectiveCount }, () => 0),
    trebleHits: 0,
    dartsThrown: 0,
    dartsThisVisit: 0,
    status: "IN_PROGRESS",
  };
}

/**
 * Adds one dart's marks to a seat's bookkeeping. Marks add to their objective,
 * capped at 3; the overflow comes back as `spare`. Every dart counts as thrown.
 * Hits are tallied per objective and as trebles (3-mark hits), uncapped.
 * A `dip` is a second mark the same dart earns on another objective, under the
 * same cap; `spare` and the treble count come from `hit` only.
 */
export function tallyMarksDart(
  state: MarksSeatState,
  hit: MarksHit,
  dip: MarksHit = null,
): MarksTally {
  const dartsThrown = state.dartsThrown + 1;
  const marks = [...state.marks];
  const closedAtDart = [...state.closedAtDart];
  const objectiveHits = [...state.objectiveHits];
  const mark = ({ objectiveIndex, marks: added }: NonNullable<MarksHit>) => {
    const total = marks[objectiveIndex] + added;
    objectiveHits[objectiveIndex] += 1;
    marks[objectiveIndex] = Math.min(MARKS_TO_CLOSE, total);
    if (
      state.marks[objectiveIndex] < MARKS_TO_CLOSE &&
      marks[objectiveIndex] === MARKS_TO_CLOSE
    ) {
      closedAtDart[objectiveIndex] = dartsThrown;
    }
    return Math.max(0, total - MARKS_TO_CLOSE);
  };
  const spare = hit ? mark(hit) : 0;
  if (dip) mark(dip);
  return {
    fields: {
      marks,
      closedAtDart,
      objectiveHits,
      trebleHits: state.trebleHits + (hit?.marks === 3 ? 1 : 0),
      dartsThrown,
    },
    spare,
  };
}

/**
 * Pure reducer: folds one already-mapped dart onto one seat. Marks add to
 * their objective, capped at 3; overflow is discarded. Every dart counts as
 * thrown. The dart that closes the last open objective completes the seat
 * immediately, on any dart of the visit. Hits are tallied per objective and
 * as trebles (3-mark hits), uncapped.
 * @throws when the seat is already complete; undo first to correct it.
 */
export function applyMarksDart(
  state: MarksSeatState,
  hit: MarksHit,
  dip: MarksHit = null,
): MarksSeatState {
  refuseWhenEnded(state.status !== "IN_PROGRESS", "game has ended");
  const { fields } = tallyMarksDart(state, hit, dip);
  const complete = fields.marks.every((count) => count === MARKS_TO_CLOSE);
  const visitDarts = state.dartsThisVisit + 1;
  return {
    ...state,
    ...fields,
    dartsThisVisit: complete || visitDarts === DARTS_PER_VISIT ? 0 : visitDarts,
    status: complete ? "COMPLETE" : "IN_PROGRESS",
  };
}

/** Marks that counted toward closing, after the cap. */
export function effectiveMarks(seat: MarksSeatState): number {
  return seat.marks.reduce((sum, count) => sum + count, 0);
}

/** Element-wise sum of two equally long lists. */
function addLists(a: readonly number[], b: readonly number[]): number[] {
  return a.map((value, index) => value + b[index]);
}

/** A seat's totals over every run: an untimed seat has only the run in hand. */
export function marksTotals(seat: MarksSeatState): MarksTotals {
  const finished = seat.runs?.finished ?? [];
  const closedMarks = finished.length * MARKS_TO_CLOSE;
  return {
    darts: finished.reduce((sum, run) => sum + run.darts, seat.dartsThrown),
    marks: effectiveMarks(seat) + closedMarks * seat.marks.length,
    trebles: seat.trebleHits + (seat.runs?.trebleHits ?? 0),
    marksPerObjective: seat.marks.map((count) => count + closedMarks),
    objectiveHits: seat.runs
      ? addLists(seat.objectiveHits, seat.runs.objectiveHits)
      : [...seat.objectiveHits],
  };
}

/** Marks per round of 3 darts over every run; 0 before the first dart. */
export function marksPerRound(seat: MarksSeatState): number {
  const { darts, marks } = marksTotals(seat);
  return darts === 0 ? 0 : (marks / darts) * DARTS_PER_VISIT;
}

/** A timed seat's finished run with the fewest darts, the earliest on a tie; null before one is finished. */
export function bestMarksRun(seat: MarksSeatState): MarksRun | null {
  return (seat.runs?.finished ?? []).reduce<MarksRun | null>(
    (best, run) => (best === null || run.darts < best.darts ? run : best),
    null,
  );
}

/** `seat` as a timed seat that has finished no run yet. */
export function withMarksRuns<TSeat extends MarksSeatState>(
  seat: TSeat,
): TSeat {
  return {
    ...seat,
    runs: {
      finished: [],
      objectiveHits: seat.marks.map(() => 0),
      trebleHits: 0,
    },
  };
}

/** Banks a closed-out seat's run and hands it a clean board; a seat still closing is returned as is. */
export function nextMarksRun<TSeat extends MarksSeatState>(
  seat: TSeat,
  fresh: TSeat,
): TSeat {
  if (seat.status !== "COMPLETE") return seat;
  const { trebles, objectiveHits } = marksTotals(seat);
  return {
    ...fresh,
    runs: {
      finished: [
        ...(seat.runs?.finished ?? []),
        { darts: seat.dartsThrown, closedAtDart: seat.closedAtDart },
      ],
      objectiveHits,
      trebleHits: trebles,
    },
  };
}
