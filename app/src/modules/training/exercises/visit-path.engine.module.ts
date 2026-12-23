import type { VisitPathConfigData } from "@lib/types";
import { VisitPathV1Config } from "@lib/training/exercises/rulesets/types";
import type { DartFact, DartIntent, EngineFacts } from "@modules/types";
import {
  dartExerciseEngineClass,
  registerDartExercise,
} from "./dart-exercise-shell.module";
import type { DartExerciseSpec } from "@modules/interfaces";
import type { VisitPathState } from "./types";

const EXERCISE_RULESET_VERSION_KEY = "VISIT_PATH_V1" as const;

const TREBLE_20: DartIntent = {
  intendedTargetNumber: 20,
  intendedZoneKey: "TREBLE",
};
const BULLSEYE: DartIntent = {
  intendedTargetNumber: 25,
  intendedZoneKey: "INNER_BULL",
};

/** The intended target of each dart slot: the 170 checkout, T20, T20, bullseye. */
export const VISIT_PATH: readonly DartIntent[] = [
  TREBLE_20,
  TREBLE_20,
  BULLSEYE,
];

const INITIAL_STATE: Omit<VisitPathState, "status"> = {
  attempts: 0,
  checkouts: 0,
  twoOfThree: 0,
  trebleHits: 0,
  trebleDarts: 0,
  bullseyes: 0,
  bullDarts: 0,
  lastAttempt: null,
  slotHits: [],
  dartsInVisit: 0,
  dartsThrown: 0,
};

/** Whether the dart in `slot` landed on that slot's own target. */
function onPath(dart: DartFact, slot: number): boolean {
  const aim = VISIT_PATH[slot];
  return (
    dart.hitTargetNumber === aim.intendedTargetNumber &&
    dart.hitZoneKey === aim.intendedZoneKey
  );
}

/** Folds one judged attempt (three darts) onto the running counts. */
function judgeAttempt(
  progress: Omit<VisitPathState, "status">,
  hits: boolean[],
): Omit<VisitPathState, "status"> {
  const onTarget = hits.filter(Boolean).length;
  const trebleHits = hits.slice(0, 2).filter(Boolean).length;
  return {
    ...progress,
    attempts: progress.attempts + 1,
    checkouts: progress.checkouts + (onTarget === VISIT_PATH.length ? 1 : 0),
    twoOfThree: progress.twoOfThree + (onTarget >= 2 ? 1 : 0),
    trebleHits: progress.trebleHits + trebleHits,
    trebleDarts: progress.trebleDarts + 2,
    bullseyes: progress.bullseyes + (hits[2] ? 1 : 0),
    bullDarts: progress.bullDarts + 1,
    lastAttempt: onTarget,
    slotHits: [],
    dartsInVisit: 0,
  };
}

/**
 * Folds the whole fact log into Visit Path state, a pure function of `facts`
 * and `expired`. A visit of three darts is judged; a shorter one is the open
 * attempt and stays unjudged at expiry.
 */
export function foldVisitPathState(
  facts: EngineFacts,
  _config: VisitPathConfigData,
  expired: boolean,
): VisitPathState {
  const progress = facts.turns.reduce((acc, turn) => {
    const hits = turn.darts.map(onPath);
    const counted = { ...acc, dartsThrown: acc.dartsThrown + hits.length };
    return hits.length < VISIT_PATH.length
      ? { ...counted, slotHits: hits, dartsInVisit: hits.length }
      : judgeAttempt(counted, hits);
  }, INITIAL_STATE);
  return { ...progress, status: expired ? "COMPLETE" : "IN_PROGRESS" };
}

const visitPathSpec: DartExerciseSpec<VisitPathConfigData, VisitPathState> = {
  exerciseRulesetVersionKey: EXERCISE_RULESET_VERSION_KEY,
  parse: (config) => VisitPathV1Config.parse(config),
  fold: foldVisitPathState,
  intent: (state) => VISIT_PATH[state.dartsInVisit],
  isVisitOpen: (turn) => turn.darts.length < VISIT_PATH.length,
};

/**
 * Visit Path ("170 Practice"): one visit per attempt at T20, T20, bullseye,
 * all three darts thrown, a checkout when each hits its own target
 * (`docs/game-rules/training/exercises/170-practice.md`), on the exercise
 * shell. Attempts continue until the routine step's timer expires.
 */
export class VisitPathEngine extends dartExerciseEngineClass(visitPathSpec) {}

export const visitPathEngineFactory = registerDartExercise(
  visitPathSpec,
  VisitPathEngine,
).factory;
