import type {
  Seated,
  SeatFact,
  ShanghaiSnapshot,
  ShanghaiV2Snapshot,
  ShanghaiV3Snapshot,
  ShanghaiV4Snapshot,
} from "@lib/types";
import { numbersPath, targetAt } from "./board-progression.module";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import { registerEngineFactory } from "./engine.registry";
import { activeSeat } from "./seat-rota.module";
import {
  activeSeatState,
  otherSeatsComplete,
  seatedRefusal,
} from "./seat-state.module";
import { applyTrackDart, foldTrackSeats } from "./track-kernel.module";
import {
  advanceToEnd,
  anyRingEitherBull,
  boardScorePoints,
  closeAfter,
  halveOnBlank,
  pathTarget,
  recordVisitZone,
  restartOnEnd,
  shanghaiWin,
} from "./track-policies";
import { raceWinner, scoreCompareWinner } from "./match-outcome.module";
import type { DartGameSpec, TrackRules } from "./interfaces";
import type {
  BoardTarget,
  DartObservation,
  EngineFacts,
  ShanghaiSeatState,
  ShanghaiState,
  ShanghaiTrackExt,
  TrackSeat,
} from "./types";
import {
  endedRefusal,
  isVisitsClosed,
  NO_INTENT,
  visitOpenUnder,
} from "./turn-log.module";

export { zoneBucketOf } from "./track-policies";

const PATH = numbersPath();

/** A timed seat's tally before its first finished run. */
const NO_RUNS = { ended: 0, completed: 0, best: 0 };

type ShanghaiEngineConfig =
  | Seated<ShanghaiSnapshot>
  | Seated<ShanghaiV2Snapshot>
  | Seated<ShanghaiV3Snapshot>
  | Seated<ShanghaiV4Snapshot>;

type ShanghaiDifficulty = ShanghaiV2Snapshot["difficulty"];

type ShanghaiSettings = {
  difficulty: ShanghaiDifficulty;
  rangeStart: number;
  rangeEnd: number;
  instantWin: boolean;
  timed: boolean;
};

/**
 * Reads the settings off any ruleset version's config. A key a version's
 * schema lacks falls back to the full board, untimed, with instant win and
 * Normal difficulty, so a V1 or V2 engine folds exactly as it always did.
 */
function settingsOf(config: ShanghaiEngineConfig): ShanghaiSettings {
  return {
    difficulty: "difficulty" in config ? config.difficulty : "NORMAL",
    rangeStart: "rangeStart" in config ? config.rangeStart : 1,
    rangeEnd: "rangeEnd" in config ? config.rangeEnd : 20,
    instantWin: "instantWin" in config ? config.instantWin : true,
    timed: "durationType" in config && config.durationType === "MINUTES",
  };
}

function initialSeatState(
  seat: SeatFact,
  settings: ShanghaiSettings,
): ShanghaiSeatState {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    targetIndex: 0,
    totalScore: 0,
    dartsThisVisit: [],
    status: "IN_PROGRESS",
    rangeStart: settings.rangeStart,
    rangeEnd: settings.rangeEnd,
    instantWin: settings.instantWin,
    ...(settings.timed ? { runs: NO_RUNS, banked: 0 } : {}),
  };
}

/** Shanghai starting state: every configured seat at round 1, zero score, no darts thrown. */
export function initialShanghaiState(
  config: ShanghaiEngineConfig,
): ShanghaiState {
  const settings = settingsOf(config);
  return {
    activeParticipantRef: config.seats[0].participantRef,
    status: "IN_PROGRESS",
    winningSideKey: null,
    seats: config.seats.map((seat) => initialSeatState(seat, settings)),
  };
}

/** The number of a seat's `visitIndex`th visit (0-based); a timed game's next run starts the range over. */
export function numberAtVisit(
  seat: Pick<ShanghaiSeatState, "rangeStart" | "rangeEnd">,
  visitIndex: number,
): number {
  return seat.rangeStart + (visitIndex % roundCountOf(seat));
}

/** The number a seat is throwing at: its range start plus its round index. */
export function activeNumberOf(seat: ShanghaiSeatState): number {
  return seat.rangeStart + seat.targetIndex;
}

/** The seat's 1-based round within its range. */
export function roundOf(seat: ShanghaiSeatState): number {
  return seat.targetIndex + 1;
}

/** How many rounds the seat's range holds. */
export function roundCountOf(
  seat: Pick<ShanghaiSeatState, "rangeStart" | "rangeEnd">,
): number {
  return seat.rangeEnd - seat.rangeStart + 1;
}

/** The seat's active target: its active number on the 1..20 path, never BULL. */
export function activeTargetOf(seat: ShanghaiSeatState): BoardTarget {
  return targetAt(PATH, activeNumberOf(seat) - 1);
}

const SESSION_ENDED = endedRefusal("session has ended");

const MATCH_ENDED = endedRefusal("match has ended");

/** Starts a timed seat's next run once `seat` ended one, banking its score first: `restartOnEnd` clears it. */
function nextRun(
  seat: TrackSeat<ShanghaiTrackExt>,
): TrackSeat<ShanghaiTrackExt> {
  if (seat.ext.runs === null || seat.status === "IN_PROGRESS") return seat;
  const banked = seat.ext.banked + seat.score;
  return restartOnEnd({ ...seat, ext: { ...seat.ext, banked } });
}

/**
 * Shanghai as Track policies over the settings' round range: any ring on the
 * round's number scores its board value, three-dart visits. On close a Hard
 * blank visit halves the score, a single/double/treble finishes the seat as a
 * Shanghai when instant win is on, otherwise the seat advances, finishing
 * after the range's last round, where a timed game starts the next run.
 */
function shanghaiRules(
  settings: ShanghaiSettings,
): TrackRules<ShanghaiTrackExt> {
  const path = PATH.slice(settings.rangeStart - 1, settings.rangeEnd);
  const advance = advanceToEnd<ShanghaiTrackExt>(path.length - 1);
  const halve: (
    seat: TrackSeat<ShanghaiTrackExt>,
  ) => TrackSeat<ShanghaiTrackExt> =
    settings.difficulty === "HARD" ? halveOnBlank : (seat) => seat;
  const judge: (
    seat: TrackSeat<ShanghaiTrackExt>,
  ) => TrackSeat<ShanghaiTrackExt> = settings.instantWin
    ? shanghaiWin
    : (seat) => seat;
  return {
    doneMessage: SESSION_ENDED,
    target: pathTarget(path),
    hit: anyRingEitherBull,
    points: boardScorePoints,
    onDart: recordVisitZone,
    visitOpen: closeAfter(3),
    onVisitClose: (seat) => {
      const judged = judge(halve(seat));
      const moved =
        judged.status === "IN_PROGRESS" ? nextRun(advance(judged)) : judged;
      return { ...moved, ext: { ...moved.ext, zones: [] } };
    },
  };
}

/** Lifts a Shanghai seat into the kernel's shape: `totalScore` as the score, the zone list and Shanghai flag as the extra. */
function toTrackSeat(state: ShanghaiSeatState): TrackSeat<ShanghaiTrackExt> {
  return {
    participantRef: state.participantRef,
    sideKey: state.sideKey,
    targetIndex: state.targetIndex,
    score: state.totalScore,
    dartsThisVisit: state.dartsThisVisit.length,
    hitsThisVisit: state.dartsThisVisit.filter((zone) => zone !== null).length,
    status: state.status === "IN_PROGRESS" ? "IN_PROGRESS" : "DONE",
    ext: {
      zones: state.dartsThisVisit,
      shanghai: state.status === "SHANGHAI",
      rangeStart: state.rangeStart,
      rangeEnd: state.rangeEnd,
      instantWin: state.instantWin,
      runs: state.runs ?? null,
      banked: state.banked ?? 0,
    },
  };
}

/** Projects a kernel seat back to Shanghai's seat state; a `DONE` seat is `SHANGHAI` or `COMPLETE` by its flag. */
function toShanghaiSeat(seat: TrackSeat<ShanghaiTrackExt>): ShanghaiSeatState {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    targetIndex: seat.targetIndex,
    totalScore: seat.score,
    dartsThisVisit: seat.ext.zones,
    status: seatStatus(seat),
    rangeStart: seat.ext.rangeStart,
    rangeEnd: seat.ext.rangeEnd,
    instantWin: seat.ext.instantWin,
    ...(seat.ext.runs === null
      ? {}
      : { runs: seat.ext.runs, banked: seat.ext.banked }),
  };
}

/** A kernel seat's Shanghai status: the Shanghai flag first, then done or not. */
function seatStatus(
  seat: TrackSeat<ShanghaiTrackExt>,
): ShanghaiSeatState["status"] {
  if (seat.ext.shanghai) return "SHANGHAI";
  return seat.status === "IN_PROGRESS" ? "IN_PROGRESS" : "COMPLETE";
}

/**
 * Pure reducer, via the Track kernel: folds one dart observation onto one
 * seat's `ShanghaiSeatState`. `difficulty` defaults to `"NORMAL"`. Under
 * `"HARD"`, a visit with zero target hits halves `totalScore` (round half
 * up); a visit with a hit is never penalized. A single/double/treble visit
 * is a Shanghai when the seat's instant win is on; otherwise the range's last
 * round closing completes the seat, or starts a timed seat's next run.
 * @throws when `state.status` is not `IN_PROGRESS`; undo first to correct it.
 */
export function applyShanghaiDart(
  state: ShanghaiSeatState,
  observation: DartObservation,
  difficulty: ShanghaiDifficulty = "NORMAL",
): ShanghaiSeatState {
  return toShanghaiSeat(
    applyTrackDart(
      toTrackSeat(state),
      observation,
      shanghaiRules({
        difficulty,
        rangeStart: state.rangeStart,
        rangeEnd: state.rangeEnd,
        instantWin: state.instantWin,
        timed: state.runs !== undefined,
      }),
    ),
  );
}

/** The seats of a timed game once its clock ran out: `COMPLETE` with a closed visit and none open, so the visit in hand still finishes. */
function expiredSeats(
  seats: readonly ShanghaiSeatState[],
  turns: EngineFacts["turns"],
): ShanghaiSeatState[] {
  return seats.map((seat) =>
    isVisitsClosed(
      turns.filter((turn) => turn.participantRef === seat.participantRef),
    )
      ? { ...seat, status: "COMPLETE" as const }
      : seat,
  );
}

/**
 * The match's status and winner. Composes `raceWinner` and
 * `scoreCompareWinner`: a Shanghai short-circuits the whole match the instant
 * either seat hits one, whatever the other seat's own round is — this is
 * score-compare's own race-shaped exception. Absent that, the match resolves
 * only once both seats reach `COMPLETE` (the whole range, no Shanghai), by
 * total score. A solo session takes its seat's status and has no winner.
 */
function matchOutcome(
  seats: readonly ShanghaiSeatState[],
): Pick<ShanghaiState, "status" | "winningSideKey"> {
  if (seats.length === 1) {
    return { status: seats[0].status, winningSideKey: null };
  }
  const raced = raceWinner(
    seats.map((seat) => ({
      sideKey: seat.sideKey,
      finished: seat.status === "SHANGHAI",
    })),
  );
  if (raced !== null) return { status: "SHANGHAI", winningSideKey: raced };
  if (seats.some((seat) => seat.status === "IN_PROGRESS")) {
    return { status: "IN_PROGRESS", winningSideKey: null };
  }
  const compared = scoreCompareWinner(
    seats.map((seat) => ({
      sideKey: seat.sideKey,
      completed: true,
      metric: seat.totalScore,
    })),
    "HIGHEST",
  );
  return {
    status: compared === null ? "TIE" : "COMPLETE",
    winningSideKey: compared,
  };
}

/**
 * Folds the whole fact log into the session's state, mirroring
 * `foldAroundTheClockState`; `matchOutcome` decides the match. No seat of a
 * timed game completes on darts, only once `timerExpired`.
 */
export function foldShanghaiState(
  facts: EngineFacts,
  config: ShanghaiEngineConfig,
  timerExpired = false,
): ShanghaiState {
  const settings = settingsOf(config);
  const folded = foldTrackSeats(
    facts.turns,
    config.seats,
    () => ({
      zones: [],
      shanghai: false,
      rangeStart: settings.rangeStart,
      rangeEnd: settings.rangeEnd,
      instantWin: settings.instantWin,
      runs: settings.timed ? NO_RUNS : null,
      banked: 0,
    }),
    shanghaiRules(settings),
  ).map(toShanghaiSeat);
  const seats =
    settings.timed && timerExpired ? expiredSeats(folded, facts.turns) : folded;

  return {
    activeParticipantRef: activeSeat(facts, config.seats, "PER_SEAT")
      .participantRef,
    ...matchOutcome(seats),
    ...(settings.timed ? { timerExpired } : {}),
    seats,
  };
}

/** The match-ended message first — a Shanghai ends the match while another seat still reads `IN_PROGRESS` — then the seat's own. */
const shanghaiRefusal = seatedRefusal<ShanghaiState>(
  MATCH_ENDED,
  SESSION_ENDED,
);

/**
 * Whether `observation` would end the WHOLE match: it completes a Shanghai,
 * or closes the active seat's last round while every other seat has ended.
 * A timed game completes on the dart that closes a visit after the clock
 * ended. False once the match has already ended.
 */
function wouldCompleteMatch(
  state: ShanghaiState,
  observation: DartObservation,
): boolean {
  if (state.status !== "IN_PROGRESS") return false;
  const seat = activeSeatState(state);
  if (seat.status !== "IN_PROGRESS" || seat.dartsThisVisit.length < 2)
    return false;
  if (seat.runs !== undefined) return state.timerExpired === true;
  const after = applyShanghaiDart(seat, observation);
  if (after.status === "SHANGHAI") return true;
  return (
    after.status === "COMPLETE" &&
    otherSeatsComplete(
      state.seats,
      seat.participantRef,
      (other) => other.status !== "IN_PROGRESS",
    )
  );
}

/** Everything a seat has scored in `state`, a timed game's finished runs included; 0 for a participant not seated. */
function scoreOf(state: ShanghaiState, participantRef: string): number {
  const seat = state.seats.find(
    (candidate) => candidate.participantRef === participantRef,
  );
  return seat ? seat.totalScore + (seat.banked ?? 0) : 0;
}

/**
 * Shanghai's rules for the dart engine shell, V1 to V4. A closed visit
 * persists its counted total — the change it made to the seat's score — so
 * a Hard halving is a negative visit total and a seat's turn totals sum to
 * its score.
 */
const shanghaiSpec: DartGameSpec<ShanghaiEngineConfig, ShanghaiState> = {
  rulesetVersionKey: "SHANGHAI_V1",
  rulesetVersionKeys: ["SHANGHAI_V2", "SHANGHAI_V3", "SHANGHAI_V4"],
  stageOwnership: "PER_SEAT",
  fold: foldShanghaiState,
  refusal: shanghaiRefusal,
  intent: () => NO_INTENT,
  isVisitOpen: visitOpenUnder(3),
  wouldComplete: wouldCompleteMatch,
  closedVisitTotal: (opened, closed, participantRef) =>
    scoreOf(closed, participantRef) - scoreOf(opened, participantRef),
};

/**
 * Shanghai (Pattern 18), built by the dart engine shell: one round per number
 * of the configured range (1..20 by default), three darts each at that
 * round's own number, per seat. A single/double/treble
 * Shanghai on any seat's visit ends the whole match immediately —
 * score-compare's own race-shaped exception. Otherwise every seat plays the
 * whole range, then the higher total score wins. A timed game repeats the
 * range and ends only through `expireTimer()`.
 */
export class ShanghaiEngine extends dartGameEngineClass(shanghaiSpec) {}

function factoryFor(
  key: "SHANGHAI_V1" | "SHANGHAI_V2" | "SHANGHAI_V3" | "SHANGHAI_V4",
) {
  return dartGameEngineFactory(shanghaiSpec, ShanghaiEngine, key);
}

export const shanghaiEngineFactory = factoryFor("SHANGHAI_V1");

export const shanghaiV2EngineFactory = factoryFor("SHANGHAI_V2");

export const shanghaiV3EngineFactory = factoryFor("SHANGHAI_V3");

export const shanghaiV4EngineFactory = factoryFor("SHANGHAI_V4");

registerEngineFactory(shanghaiEngineFactory);
registerEngineFactory(shanghaiV2EngineFactory);
registerEngineFactory(shanghaiV3EngineFactory);
registerEngineFactory(shanghaiV4EngineFactory);
