import type {
  Seated,
  SeatFact,
  SinglesSnapshot,
  SinglesV2Snapshot,
  SinglesV3Snapshot,
  SinglesV4Snapshot,
  SinglesV5Snapshot,
} from "@lib/types";
import { numbersPath, targetAt } from "./board-progression.module";
import { registerEngineFactory } from "./engine.registry";
import { activeSeat } from "./seat-rota.module";
import { activeSeatState, otherSeatsComplete } from "./seat-state.module";
import { eliminationWinner, scoreCompareOutcome } from "./match-outcome.module";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import { applyTrackDart, foldTrackSeats } from "./track-kernel.module";
import {
  advanceToEnd,
  anyRingEitherBull,
  closeAfter,
  outBelowHits,
  pathTarget,
  pointsTable,
  restartOnEnd,
} from "./track-policies";
import type { DartGameSpec, TrackRules } from "./interfaces";
import type {
  BoardTarget,
  DartIntent,
  DartObservation,
  EngineFacts,
  PointsTable,
  RunsTrackExt,
  SinglesTrainingSeatState,
  SinglesTrainingState,
  TrackSeat,
} from "./types";
import {
  endedRefusal,
  isVisitsClosed,
  visitOpenUnder,
} from "./turn-log.module";

type SinglesEngineConfig =
  | Seated<SinglesSnapshot>
  | Seated<SinglesV2Snapshot>
  | Seated<SinglesV3Snapshot>
  | Seated<SinglesV4Snapshot>
  | Seated<SinglesV5Snapshot>;

/** Whether the config plays runs against a clock; every V5 one does. */
export function isTimedSingles(config: SinglesEngineConfig): boolean {
  return "durationType" in config;
}

function initialExt(config: SinglesEngineConfig): RunsTrackExt {
  return {
    runs: isTimedSingles(config) ? { ended: 0, completed: 0, best: 0 } : null,
  };
}

function initialSeatState(
  seat: SeatFact,
  { runs }: RunsTrackExt,
): SinglesTrainingSeatState {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    targetIndex: 0,
    totalPoints: 0,
    dartsThisVisit: 0,
    hitsThisVisit: 0,
    ...(runs === null ? {} : { runs }),
    status: "IN_PROGRESS",
  };
}

/** Singles Training starting state: every configured seat aimed at NUMBER 1, no darts thrown. */
export function initialSinglesTrainingState(
  config: SinglesEngineConfig,
): SinglesTrainingState {
  return {
    activeParticipantRef: config.seats[0].participantRef,
    status: "IN_PROGRESS",
    winningSideKey: null,
    seats: config.seats.map((seat) =>
      initialSeatState(seat, initialExt(config)),
    ),
  };
}

/** How many of a visit's three darts must hit the target to stay in the match. */
const REQUIRED_HITS: Record<SinglesEngineConfig["difficulty"], number> = {
  EASY: 0,
  HARD: 1,
  EXTREME: 2,
  PROFESSIONAL: 3,
};

/** `scoringMode` is absent on every V1/V2 config; reads as `"STANDARD"` —
 * the ring-quality point ladder both those versions have always used. */
function scoringModeOf(
  config: SinglesEngineConfig,
): SinglesV4Snapshot["scoringMode"] {
  return "scoringMode" in config ? config.scoringMode : "STANDARD";
}

/**
 * The seat's active target: `config.targetOrder`'s entry at `targetIndex`.
 * The one place Singles Training answers "what am I aiming at" — the
 * reducer and every external reader (the derived-aims fold) go through it.
 */
export function activeTargetOf(
  state: SinglesTrainingSeatState,
  config: SinglesEngineConfig,
): BoardTarget {
  return targetAt(numbersPath(config.targetOrder), state.targetIndex);
}

const MATCH_ENDED = endedRefusal("match has ended");
const SESSION_DONE = endedRefusal("session is complete");

/** Accuracy scoring: 1 for the outer single on a NUMBER target or either bull, 0 for every other ring. */
const ACCURACY_POINTS: PointsTable = {
  number: { OUTER_SINGLE: 1 },
  bull: { OUTER_BULL: 1, INNER_BULL: 1 },
};

/** One-eighty scoring: single 1, double 1, treble 3, whatever the config's ring points; the bull is never a target. */
const ONE_EIGHTY_POINTS: PointsTable = {
  number: {
    SINGLE: 1,
    INNER_SINGLE: 1,
    OUTER_SINGLE: 1,
    DOUBLE: 1,
    TREBLE: 3,
  },
  bull: {},
};

/** Standard scoring: the configured single/double/treble values; outer bull as a single, inner as a double. */
function standardPoints(config: SinglesEngineConfig): PointsTable {
  const { pointsSingle: s, pointsDouble: d, pointsTreble: t } = config;
  return {
    number: {
      SINGLE: s,
      INNER_SINGLE: s,
      OUTER_SINGLE: s,
      DOUBLE: d,
      TREBLE: t,
    },
    bull: { OUTER_BULL: s, INNER_BULL: d },
  };
}

/** The highest score of any run in a timed seat, the one in progress included. */
export function bestRunOf(seat: SinglesTrainingSeatState): number {
  return Math.max(seat.runs?.best ?? 0, seat.totalPoints);
}

/** The points table the config's scoring mode names. */
function pointsFor(config: SinglesEngineConfig): PointsTable {
  const mode = scoringModeOf(config);
  if (mode === "ACCURACY") return ACCURACY_POINTS;
  if (mode === "ONE_EIGHTY") return ONE_EIGHTY_POINTS;
  return standardPoints(config);
}

const TO_TRACK = {
  IN_PROGRESS: "IN_PROGRESS",
  COMPLETE: "DONE",
  LOST: "OUT",
} as const;
const FROM_TRACK = {
  IN_PROGRESS: "IN_PROGRESS",
  DONE: "COMPLETE",
  OUT: "LOST",
} as const;

/**
 * Singles Training as Track policies: the configured path (21 targets, or
 * 20 without the bull), any ring or either bull is a hit, points from the
 * scoring mode's table, three-dart visits; a visit below the difficulty's
 * mandatory hits is out, before clearing the last target is checked. A timed
 * run that ends either way restarts at the first target.
 */
function singlesRules(config: SinglesEngineConfig): TrackRules<RunsTrackExt> {
  const path = numbersPath(config.targetOrder);
  const judge = outBelowHits<RunsTrackExt>(REQUIRED_HITS[config.difficulty]);
  const advance = advanceToEnd<RunsTrackExt>(path.length - 1);
  return {
    doneMessage: SESSION_DONE,
    target: pathTarget(path),
    hit: anyRingEitherBull,
    points: pointsTable(pointsFor(config)),
    visitOpen: closeAfter(3),
    onVisitClose: (seat) => {
      const judged = judge(seat);
      return restartOnEnd(judged.status === "OUT" ? judged : advance(judged));
    },
  };
}

/** Lifts a Singles seat into the kernel's shape: `totalPoints` is the score, a timed run's finished runs the extra. */
function toTrackSeat(state: SinglesTrainingSeatState): TrackSeat<RunsTrackExt> {
  const { totalPoints, status, runs, ...progress } = state;
  return {
    ...progress,
    score: totalPoints,
    status: TO_TRACK[status],
    ext: { runs: runs ?? null },
  };
}

/** Projects a kernel seat back to Singles Training's seat state. */
function toSinglesSeat(
  seat: TrackSeat<RunsTrackExt>,
): SinglesTrainingSeatState {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    targetIndex: seat.targetIndex,
    totalPoints: seat.score,
    dartsThisVisit: seat.dartsThisVisit,
    hitsThisVisit: seat.hitsThisVisit,
    ...(seat.ext.runs === null ? {} : { runs: seat.ext.runs }),
    status: FROM_TRACK[seat.status],
  };
}

/**
 * Pure reducer, via the Track kernel: folds one dart observation onto one seat's
 * `SinglesTrainingSeatState`.
 * @throws when `state.status` is not `IN_PROGRESS`; undo first to correct it.
 */
export function applySinglesTrainingDart(
  config: SinglesEngineConfig,
  state: SinglesTrainingSeatState,
  observation: DartObservation,
): SinglesTrainingSeatState {
  return toSinglesSeat(
    applyTrackDart(toTrackSeat(state), observation, singlesRules(config)),
  );
}

/**
 * Folds the whole fact log into the session's state, mirroring
 * `foldAroundTheClockState`. Under EASY, score-compare (highest
 * training-point total) decides the match exactly as before. Under
 * every other difficulty, the instant any seat fails its mandatory-hit requirement
 * (`status: "LOST"`), the match ends immediately via `eliminationWinner` —
 * the same Bob's-27 pattern — regardless of any other seat's own progress.
 *
 * A timed run (V5, solo) never ends on darts. Once `timerExpired`,
 * its seat is `COMPLETE` when no visit is open, so the visit in hand when time
 * runs out still counts.
 */
export function foldSinglesTrainingState(
  facts: EngineFacts,
  config: SinglesEngineConfig,
  timerExpired = false,
): SinglesTrainingState {
  const isTimed = isTimedSingles(config);
  const isTimeUp = isTimed && timerExpired && isVisitsClosed(facts.turns);
  const seats = foldTrackSeats(
    facts.turns,
    config.seats,
    () => initialExt(config),
    singlesRules(config),
  )
    .map(toSinglesSeat)
    .map((seat) =>
      isTimeUp ? { ...seat, status: "COMPLETE" as const } : seat,
    );

  const failedSeats = seats.filter((seat) => seat.status === "LOST");
  const outcome: {
    status: SinglesTrainingState["status"];
    winningSideKey: string | null;
  } =
    seats.length === 1
      ? { status: seats[0].status, winningSideKey: null }
      : failedSeats.length > 0
        ? {
            status: "COMPLETE",
            winningSideKey: eliminationWinner(
              seats.map((seat) => ({
                sideKey: seat.sideKey,
                failed: seat.status === "LOST",
              })),
            ),
          }
        : scoreCompareOutcome(
            seats.map((seat) => ({
              sideKey: seat.sideKey,
              completed: seat.status === "COMPLETE",
              metric: seat.totalPoints,
            })),
            "HIGHEST",
            "IN_PROGRESS",
          );

  return {
    activeParticipantRef: activeSeat(facts, config.seats, "PER_SEAT")
      .participantRef,
    status: outcome.status,
    winningSideKey: outcome.winningSideKey,
    ...(isTimed ? { timerExpired } : {}),
    seats,
  };
}

/**
 * Both intention columns are always null — Singles treats single, double
 * and treble on the current segment as equally valid, so no ring is "the"
 * intended one (D0144). The intended target is recoverable from the visit
 * index. Do not restore either field without revisiting D0144.
 */
const NO_INTENT: DartIntent = {
  intendedTargetNumber: null,
  intendedZoneKey: null,
};

/**
 * Singles Training's rules for the dart engine shell, serving V1–V5: one
 * visit of three darts per target, scored per ring. Refused once the match has
 * ended.
 */
const singlesSpec: DartGameSpec<SinglesEngineConfig, SinglesTrainingState> = {
  rulesetVersionKey: "SINGLES_V1",
  rulesetVersionKeys: ["SINGLES_V2", "SINGLES_V3", "SINGLES_V4", "SINGLES_V5"],
  stageOwnership: "PER_SEAT",
  fold: foldSinglesTrainingState,
  refusal: (state) => (state.status === "IN_PROGRESS" ? null : MATCH_ENDED),
  intent: () => NO_INTENT,
  isVisitOpen: visitOpenUnder(3),
  wouldComplete: (state, observation, config) => {
    if (state.status !== "IN_PROGRESS") return false;
    const seat = activeSeatState(state);
    if (seat.status !== "IN_PROGRESS" || seat.dartsThisVisit < 2) return false;
    if (isTimedSingles(config)) return state.timerExpired === true;
    const after = applySinglesTrainingDart(config, seat, observation);
    if (after.status !== "COMPLETE") return after.status === "LOST";
    return otherSeatsComplete(
      state.seats,
      seat.participantRef,
      (other) => other.status === "COMPLETE",
    );
  },
};

/**
 * Singles Training engine (Pattern 18), built by the dart engine shell; one
 * class for V1–V5, the key passed per factory. EASY decides by
 * score-compare; the other difficulties can end the match by elimination. A V5 run
 * ends only through `expireTimer()`.
 */
export class SinglesTrainingEngine extends dartGameEngineClass(singlesSpec) {}

export const singlesTrainingEngineFactory = dartGameEngineFactory(
  singlesSpec,
  SinglesTrainingEngine,
);

registerEngineFactory(singlesTrainingEngineFactory);

export const singlesTrainingV2EngineFactory = dartGameEngineFactory(
  singlesSpec,
  SinglesTrainingEngine,
  "SINGLES_V2",
);

registerEngineFactory(singlesTrainingV2EngineFactory);

export const singlesTrainingV3EngineFactory = dartGameEngineFactory(
  singlesSpec,
  SinglesTrainingEngine,
  "SINGLES_V3",
);

registerEngineFactory(singlesTrainingV3EngineFactory);

export const singlesTrainingV4EngineFactory = dartGameEngineFactory(
  singlesSpec,
  SinglesTrainingEngine,
  "SINGLES_V4",
);

registerEngineFactory(singlesTrainingV4EngineFactory);

export const singlesTrainingV5EngineFactory = dartGameEngineFactory(
  singlesSpec,
  SinglesTrainingEngine,
  "SINGLES_V5",
);

registerEngineFactory(singlesTrainingV5EngineFactory);
