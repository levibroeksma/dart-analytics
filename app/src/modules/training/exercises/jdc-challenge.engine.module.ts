import type {
  BoardTarget,
  JdcChallengeTrackExt,
  JudgedDart,
  TrackSeat,
} from "@modules/types";
import type { TrackRules } from "@modules/interfaces";
import type { EmptyConfigData } from "@lib/types";
import { EmptyV1Config } from "@lib/training/exercises/rulesets/types";
import { doublesPath, isHitOn } from "@modules/game/board-progression.module";
import { doubleTargetIntent } from "@modules/game/turn-log.module";
import {
  advanceToEnd,
  boardScorePoints,
  closeAfter,
  isShanghai,
  recordVisitZone,
} from "@modules/game/track-policies";
import { trackExercise } from "./track-exercise-spec.module";
import type { JdcChallengePart, JdcChallengeState } from "./types";

const DARTS_PER_VISIT = 3;
const DOUBLE_POINTS = 50;
const BULLSEYE_POINTS = 100;
const SHANGHAI_BONUS = 100;
const NUMBERS_PER_SHANGHAI = 6;

/** Six Shanghai numbers from `first`, as targets of their own: 15 is in both Shanghai parts. */
function shanghaiNumbers(first: number): BoardTarget[] {
  return Array.from({ length: NUMBERS_PER_SHANGHAI }, (_, index) => ({
    kind: "NUMBER",
    number: first + index,
  }));
}

const LOW_NUMBERS = shanghaiNumbers(10);
const HIGH_NUMBERS = shanghaiNumbers(15);

/** Every target of a run in order: 10 to 15, D1 to D20 and the bullseye, 15 to 20. */
export const JDC_CHALLENGE_TARGETS: readonly BoardTarget[] = [
  ...LOW_NUMBERS,
  ...doublesPath(),
  ...HIGH_NUMBERS,
];

function threeDartsAt(target: BoardTarget): BoardTarget[] {
  return Array.from({ length: DARTS_PER_VISIT }, () => target);
}

/** The doubles part as visits of three, one dart per target. */
const DOUBLES_VISITS = Array.from(
  { length: doublesPath().length / DARTS_PER_VISIT },
  (_, visit) =>
    doublesPath().slice(visit * DARTS_PER_VISIT, (visit + 1) * DARTS_PER_VISIT),
);

/** The run's nineteen visits, each as the target of its three darts. */
export const JDC_CHALLENGE_VISITS: readonly (readonly BoardTarget[])[] = [
  ...LOW_NUMBERS.map(threeDartsAt),
  ...DOUBLES_VISITS,
  ...HIGH_NUMBERS.map(threeDartsAt),
];

function partOf(visitIndex: number): JdcChallengePart {
  if (visitIndex < LOW_NUMBERS.length) return "lowNumbers";
  return visitIndex < LOW_NUMBERS.length + DOUBLES_VISITS.length
    ? "doubles"
    : "highNumbers";
}

type JdcSeat = TrackSeat<JdcChallengeTrackExt>;

/** Adds `points` to the part the seat's visit belongs to. */
function scorePart(seat: JdcSeat, points: number): JdcSeat {
  const part = partOf(seat.targetIndex);
  return {
    ...seat,
    ext: { ...seat.ext, [part]: seat.ext[part] + points },
  };
}

/** Per-dart policy: log the zone for the Shanghai check, score the part, and tally the doubles. */
function onDart(seat: JdcSeat, dart: JudgedDart): JdcSeat {
  const scored = scorePart(recordVisitZone(seat, dart), dart.points);
  if (dart.target.kind === "NUMBER") return scored;
  const { doublesHit, doublesThrown } = scored.ext;
  return {
    ...scored,
    ext: {
      ...scored.ext,
      doublesHit: doublesHit + (dart.hit ? 1 : 0),
      doublesThrown: doublesThrown + 1,
    },
  };
}

const nextVisit = advanceToEnd<JdcChallengeTrackExt>(
  JDC_CHALLENGE_VISITS.length - 1,
);

/** Visit-close policy: a Shanghai adds its bonus, then the run moves on or finishes. */
function onVisitClose(seat: JdcSeat): JdcSeat {
  const shanghai = isShanghai(seat.ext.zones);
  const paid = shanghai ? scorePart(seat, SHANGHAI_BONUS) : seat;
  return nextVisit({
    ...paid,
    ext: {
      ...paid.ext,
      zones: [],
      shanghais: paid.ext.shanghais + (shanghai ? 1 : 0),
    },
  });
}

/**
 * The JDC Challenge's Track rules, one path step per visit: a number takes
 * any ring at board value, a double pays 50 and the bullseye 100.
 */
function jdcChallengeRules(): TrackRules<JdcChallengeTrackExt> {
  return {
    doneMessage: "A finished JDC Challenge takes no more darts.",
    target: (seat) =>
      JDC_CHALLENGE_VISITS[seat.targetIndex][seat.dartsThisVisit],
    hit: isHitOn,
    points: (target, observation, hit) => {
      if (target.kind === "NUMBER")
        return boardScorePoints(target, observation, hit);
      if (!hit) return 0;
      return target.kind === "BULL" ? BULLSEYE_POINTS : DOUBLE_POINTS;
    },
    onDart,
    visitOpen: closeAfter(DARTS_PER_VISIT),
    onVisitClose,
  };
}

const run = trackExercise<
  EmptyConfigData,
  JdcChallengeTrackExt,
  JdcChallengeState
>({
  exerciseRulesetVersionKey: "JDC_CHALLENGE_V1",
  rules: jdcChallengeRules,
  project(
    { ext, status, targetIndex, dartsThisVisit },
    _config,
    expired,
    facts,
  ) {
    const { zones: _zones, ...counts } = ext;
    const finished = status === "DONE";
    const currentTarget = JDC_CHALLENGE_VISITS[targetIndex][dartsThisVisit];
    return {
      ...counts,
      total: ext.lowNumbers + ext.doubles + ext.highNumbers,
      finishes: finished ? 1 : 0,
      dartsThrown: facts.turns.flatMap((turn) => turn.darts).length,
      targetIndex: JDC_CHALLENGE_TARGETS.indexOf(currentTarget),
      currentTarget,
      status: expired || finished ? "COMPLETE" : "IN_PROGRESS",
    };
  },
  ends: (state) => state.finishes === 1,
  intent: ({ currentTarget }) =>
    currentTarget.kind === "NUMBER"
      ? { intendedTargetNumber: currentTarget.number, intendedZoneKey: null }
      : doubleTargetIntent(currentTarget),
  initialExt: () => ({
    zones: [],
    lowNumbers: 0,
    doubles: 0,
    highNumbers: 0,
    shanghais: 0,
    doublesHit: 0,
    doublesThrown: 0,
  }),
  parse: (config) => EmptyV1Config.parse(config),
});

/**
 * JDC Challenge: Shanghai on 10 to 15, one dart at each double and the
 * bullseye, Shanghai on 15 to 20, one total
 * (`docs/game-rules/training/exercises/jdc-challenge.md`), on the Track
 * kernel and the exercise shell. One `TurnFact` is three darts throughout.
 */
export class JdcChallengeEngine extends run.Engine {}

/** `foldJdcChallengeState` derives the state from a fact log alone, as the engine does. */
export const {
  factory: jdcChallengeEngineFactory,
  fold: foldJdcChallengeState,
} = run.register(JdcChallengeEngine);
