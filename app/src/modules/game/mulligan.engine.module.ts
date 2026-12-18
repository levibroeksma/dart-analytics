import type { MulliganSnapshot, Seated } from "@lib/types";
import { registerEngineFactory } from "./engine.registry";
import { NO_INTENT, endedRefusal } from "./turn-log.module";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import { BULL_TARGET_NUMBER, numbersPath } from "./board-progression.module";
import { applyTrackDart, foldTrackSeats } from "./track-kernel.module";
import {
  anyRingEitherBull,
  closeAfter,
  noPoints,
  pathTarget,
} from "./track-policies";
import { activeSeat } from "./seat-rota.module";
import { activeSeatState, seatVisitOpen } from "./seat-state.module";
import type { DartGameSpec, TrackRules } from "./interfaces";
import type {
  BoardTarget,
  DartObservation,
  EngineFacts,
  JudgedDart,
  MulliganSeatState,
  MulliganState,
  TrackSeat,
} from "./types";

/** Marks that close a number (`mulligan.md` §Progress). */
export const MULLIGAN_MARKS_TO_CLOSE = 3;

const DARTS_PER_VISIT = 3;
const GAME_ENDED = endedRefusal("game has ended");

type MulliganExt = { marks: number; darts: number; hits: number };

/** Whether a dart is a mark on `target`: the treble of a number, either bull on the bull. */
export function isMulliganMark(
  target: BoardTarget,
  observation: DartObservation,
): boolean {
  if (target.kind === "BULL") return anyRingEitherBull(target, observation);
  return (
    target.kind === "NUMBER" &&
    observation.hitTargetNumber === target.number &&
    observation.hitZoneKey === "TREBLE"
  );
}

/**
 * Per-dart policy: count the dart; a mark on the bull finishes the seat, the
 * third mark on a number closes it and opens the next for the following dart.
 */
function markDart(
  seat: TrackSeat<MulliganExt>,
  dart: JudgedDart,
): TrackSeat<MulliganExt> {
  const darts = seat.ext.darts + 1;
  if (!dart.hit) return { ...seat, ext: { ...seat.ext, darts } };
  const hits = seat.ext.hits + 1;
  if (dart.target.kind === "BULL")
    return { ...seat, status: "DONE", ext: { marks: 0, darts, hits } };
  const marks = seat.ext.marks + 1;
  return marks < MULLIGAN_MARKS_TO_CLOSE
    ? { ...seat, ext: { marks, darts, hits } }
    : {
        ...seat,
        targetIndex: seat.targetIndex + 1,
        ext: { marks: 0, darts, hits },
      };
}

/** The course: the six numbers in closing order, then the bull. */
function courseOf(numbers: readonly number[]): number[] {
  return [...numbers, BULL_TARGET_NUMBER];
}

/** Mulligan on the Track kernel: the configured course, no points, a visit of three darts that a finish ends. */
function rulesFor(numbers: readonly number[]): TrackRules<MulliganExt> {
  const darts = closeAfter<MulliganExt>(DARTS_PER_VISIT);
  return {
    doneMessage: GAME_ENDED,
    target: pathTarget(numbersPath(courseOf(numbers))),
    hit: isMulliganMark,
    points: noPoints,
    onDart: markDart,
    visitOpen: (seat) => seat.status === "IN_PROGRESS" && darts(seat),
  };
}

function toSeatState(
  seat: TrackSeat<MulliganExt>,
  numbers: readonly number[],
): MulliganSeatState {
  const course = courseOf(numbers);
  const position = Math.min(seat.targetIndex, course.length - 1);
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    position,
    target: course[position],
    closed: Math.min(seat.targetIndex, numbers.length),
    marks: seat.ext.marks,
    darts: seat.ext.darts,
    hits: seat.ext.hits,
    dartsInVisit: seat.dartsThisVisit,
    status: seat.status === "DONE" ? "FINISHED" : "IN_PROGRESS",
  };
}

/**
 * Ranks seats furthest first: the finisher, then numbers closed, then marks
 * on the current number. Equal seats keep seat order.
 */
export function rankMulliganSeats<
  T extends Pick<MulliganSeatState, "status" | "closed" | "marks">,
>(seats: readonly T[]): T[] {
  const key = (seat: T) =>
    (seat.status === "FINISHED" ? 1000 : 0) + seat.closed * 10 + seat.marks;
  return [...seats].sort((a, b) => key(b) - key(a));
}

/**
 * Folds the fact log: every seat walks the same configured list on the Track
 * kernel, seat 1 first, in turn. The first seat to hit the bull with all six
 * numbers closed wins at once.
 */
export function foldMulliganState(
  facts: EngineFacts,
  config: Seated<MulliganSnapshot>,
): MulliganState {
  const seats = foldTrackSeats(
    facts.turns,
    config.seats,
    () => ({ marks: 0, darts: 0, hits: 0 }),
    rulesFor(config.numbers),
  ).map((seat) => toSeatState(seat, config.numbers));
  const finisher = seats.find((seat) => seat.status === "FINISHED");
  return {
    activeParticipantRef: activeSeat(facts, config.seats, "PER_SEAT")
      .participantRef,
    status: finisher ? "COMPLETE" : "IN_PROGRESS",
    winningSideKey: finisher?.sideKey ?? null,
    numbers: [...config.numbers],
    seats,
  };
}

function toTrackSeat(seat: MulliganSeatState): TrackSeat<MulliganExt> {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    targetIndex: seat.position,
    score: 0,
    dartsThisVisit: seat.dartsInVisit,
    hitsThisVisit: 0,
    status: "IN_PROGRESS",
    ext: { marks: seat.marks, darts: seat.darts, hits: seat.hits },
  };
}

/** Which of `darts`, thrown in order by `seat` from its folded state, were marks (the bull finish included). */
export function markedDarts(
  seat: MulliganSeatState,
  numbers: readonly number[],
  darts: readonly DartObservation[],
): boolean[] {
  const rules = rulesFor(numbers);
  const marked: boolean[] = [];
  darts.reduce((track, observation) => {
    if (track.status !== "IN_PROGRESS") return track;
    const next = applyTrackDart(track, observation, rules);
    marked.push(next.ext.hits > track.ext.hits);
    return next;
  }, toTrackSeat(seat));
  return marked;
}

/** Whether the dart ends the game: the active seat hits the bull with every number closed. */
function wouldCompleteMulligan(
  state: MulliganState,
  observation: DartObservation,
): boolean {
  if (state.status !== "IN_PROGRESS") return false;
  const seat = activeSeatState(state);
  return (
    applyTrackDart(toTrackSeat(seat), observation, rulesFor(state.numbers))
      .status === "DONE"
  );
}

/** Mulligan's rules for the dart engine shell: per-seat stages, no stored intent (the target is the seat's position). */
const mulliganSpec: DartGameSpec<Seated<MulliganSnapshot>, MulliganState> = {
  rulesetVersionKey: "MULLIGAN_V1",
  stageOwnership: "PER_SEAT",
  fold: foldMulliganState,
  refusal: (state) => (state.status === "IN_PROGRESS" ? null : GAME_ENDED),
  intent: () => NO_INTENT,
  isVisitOpen: seatVisitOpen(DARTS_PER_VISIT),
  wouldComplete: wouldCompleteMulligan,
};

/** Mulligan (Pattern 18) on the Track kernel, built by the dart engine shell. */
export class MulliganEngine extends dartGameEngineClass(mulliganSpec) {}

export const mulliganEngineFactory = dartGameEngineFactory(
  mulliganSpec,
  MulliganEngine,
);

registerEngineFactory(mulliganEngineFactory);
