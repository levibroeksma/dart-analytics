import type { Seated, SteeplechaseSnapshot } from "@lib/types";
import { registerEngineFactory } from "./engine.registry";
import { NO_INTENT, endedRefusal } from "./turn-log.module";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import { BULL_TARGET_NUMBER, numbersPath } from "./board-progression.module";
import { applyTrackDart, foldTrackSeats } from "./track-kernel.module";
import {
  advanceToEnd,
  closeOnHitOrAfter,
  noPoints,
  pathTarget,
} from "./track-policies";
import { activeSeatState, nextSeatIn } from "./seat-state.module";
import type { DartGameSpec, TrackRules } from "./interfaces";
import type {
  BoardTarget,
  DartObservation,
  EngineFacts,
  SteeplechaseSeatState,
  SteeplechaseState,
  TrackSeat,
  TurnFact,
} from "./types";

/** The course (`steeplechase.md` §Course): the board's clockwise order from 20, then the bull. */
export const STEEPLECHASE_COURSE: readonly number[] = [
  20,
  1,
  18,
  4,
  13,
  6,
  10,
  15,
  2,
  17,
  3,
  19,
  7,
  16,
  8,
  11,
  14,
  9,
  12,
  5,
  BULL_TARGET_NUMBER,
];

/** The four fences, cleared only by their treble. */
export const STEEPLECHASE_FENCES: ReadonlySet<number> = new Set([13, 17, 8, 5]);

/** Visits in a row without a clear that put a seat out. */
export const STEEPLECHASE_STALL_LIMIT = 3;

const DARTS_PER_VISIT = 3;
const PATH = numbersPath(STEEPLECHASE_COURSE);
const LAST_INDEX = PATH.length - 1;
const GAME_ENDED = endedRefusal("game has ended");

type SteeplechaseExt = { stalls: number; visits: number };

/** The zone that clears `number`: the inner bull on the bull, the treble on a fence, else the inner single. */
export function clearingZone(
  number: number,
): "INNER_BULL" | "TREBLE" | "INNER_SINGLE" {
  if (number === BULL_TARGET_NUMBER) return "INNER_BULL";
  return STEEPLECHASE_FENCES.has(number) ? "TREBLE" : "INNER_SINGLE";
}

function targetNumber(target: BoardTarget): number {
  return target.kind === "NUMBER" ? target.number : BULL_TARGET_NUMBER;
}

/** Whether a dart clears `target`: it landed in the one zone that clears it. */
export function isSteeplechaseClear(
  target: BoardTarget,
  observation: DartObservation,
): boolean {
  const number = targetNumber(target);
  return (
    observation.hitTargetNumber === number &&
    observation.hitZoneKey === clearingZone(number)
  );
}

/** A clear moves on one (finishing past the bull) and resets the stalls; a blank visit adds one, the third puts the seat out. */
function closeVisit(
  seat: TrackSeat<SteeplechaseExt>,
): TrackSeat<SteeplechaseExt> {
  const visits = seat.ext.visits + 1;
  if (seat.hitsThisVisit > 0)
    return advanceToEnd<SteeplechaseExt>(LAST_INDEX)({
      ...seat,
      ext: { stalls: 0, visits },
    });
  const stalls = seat.ext.stalls + 1;
  const next = { ...seat, ext: { stalls, visits } };
  return stalls >= STEEPLECHASE_STALL_LIMIT
    ? { ...next, status: "OUT" as const }
    : next;
}

/** Steeplechase on the Track kernel: one target per seat, no points, a visit closes on its clearing dart or third dart. */
const RULES: TrackRules<SteeplechaseExt> = {
  doneMessage: GAME_ENDED,
  target: pathTarget(PATH),
  hit: isSteeplechaseClear,
  points: noPoints,
  visitOpen: closeOnHitOrAfter(DARTS_PER_VISIT),
  onVisitClose: closeVisit,
};

const SEAT_STATUS = {
  IN_PROGRESS: "IN_PROGRESS",
  DONE: "FINISHED",
  OUT: "OUT",
} as const;

function toSeatState(
  seat: TrackSeat<SteeplechaseExt>,
  outOrder: number | null,
): SteeplechaseSeatState {
  const position = Math.min(seat.targetIndex, LAST_INDEX);
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    position,
    target: STEEPLECHASE_COURSE[position],
    cleared: seat.status === "DONE" ? PATH.length : seat.targetIndex,
    stalls: seat.ext.stalls,
    visits: seat.ext.visits,
    dartsInVisit: seat.dartsThisVisit,
    status: SEAT_STATUS[seat.status],
    outOrder,
  };
}

/** Each seat's turn index of its last visit, for ordering seats that went out. */
function lastTurnIndex(participantRef: string, turns: readonly TurnFact[]) {
  return turns.findLastIndex((turn) => turn.participantRef === participantRef);
}

/**
 * Ranks seats furthest first: a finisher, then by course position; at equal
 * position a seat still in before one that is out, and of two out the later.
 * Returns the seats in order; equal still-in positions keep seat order.
 */
export function rankSteeplechaseSeats<
  T extends Pick<SteeplechaseSeatState, "status" | "cleared" | "outOrder">,
>(seats: readonly T[]): T[] {
  const key = (seat: T) => [
    seat.status === "FINISHED" ? 1 : 0,
    seat.cleared,
    seat.status === "OUT" ? 0 : 1,
    seat.outOrder ?? 0,
  ];
  return [...seats].sort((a, b) => {
    const [ka, kb] = [key(a), key(b)];
    const diff = ka.findIndex((value, index) => value !== kb[index]);
    return diff === -1 ? 0 : kb[diff] - ka[diff];
  });
}

function outcomeOf(
  seats: readonly SteeplechaseSeatState[],
): Pick<SteeplechaseState, "status" | "winningSideKey"> {
  const finisher = seats.find((seat) => seat.status === "FINISHED");
  if (finisher) return { status: "COMPLETE", winningSideKey: finisher.sideKey };
  if (seats.every((seat) => seat.status === "OUT"))
    return {
      status: "COMPLETE",
      winningSideKey: rankSteeplechaseSeats(seats)[0].sideKey,
    };
  return { status: "IN_PROGRESS", winningSideKey: null };
}

/** Whose throw it is: the open visit's seat, else the next seat still in after the last thrower. */
function activeRef(
  turns: readonly TurnFact[],
  seats: readonly SteeplechaseSeatState[],
): string {
  const last = turns.at(-1);
  if (!last) return seats[0].participantRef;
  if (last.completedAt === null) return last.participantRef;
  return nextSeatIn(
    seats.map((seat) => seat.participantRef),
    last.participantRef,
    (ref) =>
      seats.find((seat) => seat.participantRef === ref)?.status ===
      "IN_PROGRESS",
  ).ref;
}

/**
 * Folds the fact log: every seat runs its own copy of the course on the Track
 * kernel; play passes over seats that are out. The first seat to clear the
 * inner bull wins at once; if every seat goes out, the furthest wins.
 */
export function foldSteeplechaseState(
  facts: EngineFacts,
  config: Seated<SteeplechaseSnapshot>,
): SteeplechaseState {
  const seats = foldTrackSeats(
    facts.turns,
    config.seats,
    () => ({ stalls: 0, visits: 0 }),
    RULES,
  ).map((seat) =>
    toSeatState(
      seat,
      seat.status === "OUT"
        ? lastTurnIndex(seat.participantRef, facts.turns)
        : null,
    ),
  );
  return {
    activeParticipantRef: activeRef(facts.turns, seats),
    ...outcomeOf(seats),
    seats,
  };
}

/** Open while unstamped, short of three darts, the active seat's, and that seat's visit still counts darts. */
function isSteeplechaseVisitOpen(
  turn: TurnFact,
  state: SteeplechaseState,
): boolean {
  if (turn.completedAt !== null || turn.darts.length >= DARTS_PER_VISIT)
    return false;
  if (turn.participantRef !== state.activeParticipantRef) return false;
  return activeSeatState(state).dartsInVisit > 0;
}

function toTrackSeat(seat: SteeplechaseSeatState): TrackSeat<SteeplechaseExt> {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    targetIndex: seat.position,
    score: 0,
    dartsThisVisit: seat.dartsInVisit,
    hitsThisVisit: 0,
    status: "IN_PROGRESS",
    ext: { stalls: seat.stalls, visits: seat.visits },
  };
}

/** Whether the dart ends the game: it finishes the course, or puts out the last seat still in. */
function wouldCompleteSteeplechase(
  state: SteeplechaseState,
  observation: DartObservation,
): boolean {
  if (state.status !== "IN_PROGRESS") return false;
  const seat = activeSeatState(state);
  const after = applyTrackDart(toTrackSeat(seat), observation, RULES);
  if (after.status === "DONE") return true;
  return (
    after.status === "OUT" &&
    state.seats.every(
      (other) =>
        other.participantRef === seat.participantRef || other.status === "OUT",
    )
  );
}

/** Steeplechase's rules for the dart engine shell: per-seat stages, no stored intent (the target is the seat's position). */
const steeplechaseSpec: DartGameSpec<
  Seated<SteeplechaseSnapshot>,
  SteeplechaseState
> = {
  rulesetVersionKey: "STEEPLECHASE_V1",
  stageOwnership: "PER_SEAT",
  fold: foldSteeplechaseState,
  refusal: (state) => (state.status === "IN_PROGRESS" ? null : GAME_ENDED),
  intent: () => NO_INTENT,
  isVisitOpen: isSteeplechaseVisitOpen,
  wouldComplete: wouldCompleteSteeplechase,
};

/** Steeplechase (Pattern 18) on the Track kernel, built by the dart engine shell. */
export class SteeplechaseEngine extends dartGameEngineClass(steeplechaseSpec) {}

export const steeplechaseEngineFactory = dartGameEngineFactory(
  steeplechaseSpec,
  SteeplechaseEngine,
);

registerEngineFactory(steeplechaseEngineFactory);
