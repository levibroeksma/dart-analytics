import type { BaseballSnapshot, BaseballV2Snapshot, Seated } from "@lib/types";
import { numbersPath, targetAt } from "./board-progression.module";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import { registerEngineFactory } from "./engine.registry";
import { scoreCompareOutcome } from "./match-outcome.module";
import { activeSeat } from "./seat-rota.module";
import { activeSeatState, otherSeatsComplete } from "./seat-state.module";
import { applyTrackDart, foldTrackSeats } from "./track-kernel.module";
import {
  advanceToEnd,
  anyRingEitherBull,
  closeAfter,
  pathTarget,
  pointsTable,
  restartOnEnd,
  tallyRoundPoints,
} from "./track-policies";
import type { DartGameSpec, TrackRules } from "./interfaces";
import type {
  BaseballSeatState,
  BaseballState,
  BaseballTrackExt,
  BoardTarget,
  DartIntent,
  DartObservation,
  EngineFacts,
  SeatState,
  TrackSeat,
} from "./types";
import {
  endedRefusal,
  isVisitsClosed,
  visitOpenUnder,
} from "./turn-log.module";

type BaseballEngineConfig =
  Seated<BaseballSnapshot> | Seated<BaseballV2Snapshot>;

/** Nine innings; inning n aims at number n. */
export const BASEBALL_INNINGS = 9;

const LAST_INNING_INDEX = BASEBALL_INNINGS - 1;

const PATH = numbersPath().slice(0, BASEBALL_INNINGS);

const advanceInning = advanceToEnd<BaseballTrackExt>(LAST_INNING_INDEX);

const GAME_ENDED = endedRefusal("game has ended");

const NO_INTENT: DartIntent = {
  intendedTargetNumber: null,
  intendedZoneKey: null,
};

/**
 * Baseball Darts as Track policies: innings 1–9, runs by ring on the
 * inning's number (1/2/3), nothing elsewhere; three-dart visits, the seat
 * finishing on inning 9's close.
 */
const BASEBALL_RULES: TrackRules<BaseballTrackExt> = {
  doneMessage: GAME_ENDED,
  target: pathTarget<BaseballTrackExt>(PATH),
  hit: anyRingEitherBull,
  points: pointsTable({
    number: {
      SINGLE: 1,
      INNER_SINGLE: 1,
      OUTER_SINGLE: 1,
      DOUBLE: 2,
      TREBLE: 3,
    },
    bull: {},
  }),
  onDart: tallyRoundPoints<BaseballTrackExt>(1),
  visitOpen: closeAfter<BaseballTrackExt>(3),
  onVisitClose: advanceInning,
};

/** The timed session's policies: inning 9's close books the game and starts the next at inning 1. */
const TIMED_RULES: TrackRules<BaseballTrackExt> = {
  ...BASEBALL_RULES,
  onVisitClose: (seat) => restartOnEnd(advanceInning(seat)),
};

/** Whether the config is V2's, whose games repeat until the clock ends. */
function isTimed(config: BaseballEngineConfig): boolean {
  return "durationType" in config;
}

function initialExt(timed: boolean): BaseballTrackExt {
  return {
    roundTotals: Array.from({ length: BASEBALL_INNINGS }, () => 0),
    runs: timed ? { ended: 0, completed: 0, best: 0 } : null,
  };
}

function initialSeatState(seat: SeatState, timed: boolean): BaseballSeatState {
  const { roundTotals, runs: games } = initialExt(timed);
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    targetIndex: 0,
    runs: 0,
    runsPerInning: roundTotals,
    dartsThisVisit: 0,
    hitsThisVisit: 0,
    status: "IN_PROGRESS",
    ...(games ? { games } : {}),
  };
}

/** Baseball starting state: every seat at inning 1 with no runs. */
export function initialBaseballState(
  config: BaseballEngineConfig,
): BaseballState {
  return {
    activeParticipantRef: config.seats[0].participantRef,
    status: "IN_PROGRESS",
    winningSideKey: null,
    seats: config.seats.map((seat) => initialSeatState(seat, isTimed(config))),
  };
}

/** The seat's active target: inning n's number on the 1..9 path. */
export function activeTargetOf(seat: BaseballSeatState): BoardTarget {
  return targetAt(PATH, seat.targetIndex);
}

/** Lifts a Baseball seat into the kernel's shape: runs as the score, runs per inning as the extra. */
function toTrackSeat(state: BaseballSeatState): TrackSeat<BaseballTrackExt> {
  return {
    participantRef: state.participantRef,
    sideKey: state.sideKey,
    targetIndex: state.targetIndex,
    score: state.runs,
    dartsThisVisit: state.dartsThisVisit,
    hitsThisVisit: state.hitsThisVisit,
    status: state.status === "IN_PROGRESS" ? "IN_PROGRESS" : "DONE",
    ext: { roundTotals: state.runsPerInning, runs: state.games ?? null },
  };
}

/** Projects a kernel seat back to Baseball's seat state. */
function toBaseballSeat(seat: TrackSeat<BaseballTrackExt>): BaseballSeatState {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    targetIndex: seat.targetIndex,
    runs: seat.score,
    runsPerInning: seat.ext.roundTotals,
    dartsThisVisit: seat.dartsThisVisit,
    hitsThisVisit: seat.hitsThisVisit,
    status: seat.status === "IN_PROGRESS" ? "IN_PROGRESS" : "COMPLETE",
    ...(seat.ext.runs ? { games: seat.ext.runs } : {}),
  };
}

/**
 * Pure reducer, via the Track kernel: folds one dart onto one seat. A timed
 * seat (one with `games`) starts its next game on inning 9's close.
 * @throws when the seat has finished inning 9; undo first to correct it.
 */
export function applyBaseballDart(
  state: BaseballSeatState,
  observation: DartObservation,
): BaseballSeatState {
  return toBaseballSeat(
    applyTrackDart(
      toTrackSeat(state),
      observation,
      state.games ? TIMED_RULES : BASEBALL_RULES,
    ),
  );
}

/**
 * Folds the fact log into the session's state; complete once every seat has
 * closed inning 9; most runs wins, equal runs is a tie. No dart completes a
 * timed session: once `timerExpired`, its seat is complete when it has a
 * closed visit and none open.
 */
export function foldBaseballState(
  facts: EngineFacts,
  config: BaseballEngineConfig,
  timerExpired = false,
): BaseballState {
  const timed = isTimed(config);
  const isTimeUp = timed && timerExpired && isVisitsClosed(facts.turns);
  const seats = foldTrackSeats(
    facts.turns,
    config.seats,
    () => initialExt(timed),
    timed ? TIMED_RULES : BASEBALL_RULES,
  )
    .map(toBaseballSeat)
    .map((seat) =>
      isTimeUp ? { ...seat, status: "COMPLETE" as const } : seat,
    );
  const outcome = scoreCompareOutcome(
    seats.map((seat) => ({
      sideKey: seat.sideKey,
      completed: seat.status === "COMPLETE",
      metric: seat.runs,
    })),
    "HIGHEST",
    seats[0].status,
  );
  return {
    activeParticipantRef: activeSeat(facts, config.seats, "PER_SEAT")
      .participantRef,
    status: outcome.status,
    winningSideKey: outcome.winningSideKey,
    ...(timed ? { timerExpired } : {}),
    seats,
  };
}

/** Every run a seat has scored: a timed session's finished games plus the current one. */
export function sessionRunsOf(
  seat: Pick<BaseballSeatState, "runsPerInning">,
): number {
  return seat.runsPerInning.reduce((total, runs) => total + runs, 0);
}

/** A timed seat's most runs in a finished game; null before the first, and for nine innings. */
export function bestGameOf(
  seat: Pick<BaseballSeatState, "games">,
): number | null {
  return seat.games?.completed ? seat.games.best : null;
}

/** A seat's session runs in `state`; 0 for a participant not seated. */
function runsOf(state: BaseballState, participantRef: string): number {
  const seat = state.seats.find(
    (candidate) => candidate.participantRef === participantRef,
  );
  return seat ? sessionRunsOf(seat) : 0;
}

/**
 * Whether the next dart ends the session: inning 9's third with every other
 * seat already closed, or, on the clock, the third dart of the visit still
 * open when time ran out.
 */
function closesSession(state: BaseballState): boolean {
  if (state.status !== "IN_PROGRESS") return false;
  const seat = activeSeatState(state);
  if (seat.dartsThisVisit !== 2) return false;
  if (seat.games) return state.timerExpired === true;
  return (
    seat.targetIndex === LAST_INNING_INDEX &&
    otherSeatsComplete(
      state.seats,
      seat.participantRef,
      (other) => other.status === "COMPLETE",
    )
  );
}

/**
 * Baseball Darts for the dart engine shell: three darts an inning, no
 * stored intent, and a closed visit persists the runs it scored. V2 is the
 * timed session.
 */
const baseballSpec: DartGameSpec<BaseballEngineConfig, BaseballState> = {
  rulesetVersionKey: "BASEBALL_V1",
  rulesetVersionKeys: ["BASEBALL_V2"],
  stageOwnership: "PER_SEAT",
  fold: foldBaseballState,
  refusal: (state) => (state.status === "IN_PROGRESS" ? null : GAME_ENDED),
  intent: () => NO_INTENT,
  isVisitOpen: visitOpenUnder(3),
  wouldComplete: closesSession,
  closedVisitTotal: (opened, closed, participantRef) =>
    runsOf(closed, participantRef) - runsOf(opened, participantRef),
};

/** Baseball Darts engine (Pattern 18), built by the dart engine shell. */
export class BaseballEngine extends dartGameEngineClass(baseballSpec) {}

export const baseballEngineFactory = dartGameEngineFactory(
  baseballSpec,
  BaseballEngine,
);

export const baseballV2EngineFactory = dartGameEngineFactory(
  baseballSpec,
  BaseballEngine,
  "BASEBALL_V2",
);

registerEngineFactory(baseballEngineFactory);
registerEngineFactory(baseballV2EngineFactory);
