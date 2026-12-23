import type { MarksToCloseConfigData } from "@lib/types";
import { MarksToCloseV1Config } from "@lib/training/exercises/rulesets/types";
import type { BoardTarget, DartFact, EngineFacts } from "@modules/types";
import type { DartExerciseSpec } from "@modules/interfaces";
import {
  BULL_TARGET_NUMBER,
  isEitherBull,
  numbersPath,
} from "@modules/game/board-progression.module";
import {
  dartExerciseEngineClass,
  registerDartExercise,
} from "./dart-exercise-shell.module";
import type { MarksToCloseState } from "./types";

const DARTS_PER_VISIT = 3;

/** A1 Routine's targets, in round order: 20 down to 13, then the bull. */
export const MARKS_TO_CLOSE_TARGETS: readonly BoardTarget[] = numbersPath([
  20, 19, 18, 17, 16, 15, 14, 13, 25,
]);

/** Marks that close a target. */
export const MARKS_TO_CLOSE = 5;

/** Darts on target a visit needs before its hits count as marks. */
export const MARKS_HIT_THRESHOLD = 2;

/**
 * A dart's intent: the current target's number (25 for the bull) and no
 * zone, since any bed of it counts (migration 0056 lets a dart carry a
 * number without a ring).
 */
function targetIntent(state: MarksToCloseState): {
  intendedTargetNumber: number;
  intendedZoneKey: null;
} {
  const target = MARKS_TO_CLOSE_TARGETS[state.targetIndex];
  return {
    intendedTargetNumber:
      target.kind === "NUMBER" ? target.number : BULL_TARGET_NUMBER,
    intendedZoneKey: null,
  };
}

type Progress = Omit<MarksToCloseState, "status">;

const INITIAL: Progress = {
  targetIndex: 0,
  round: 1,
  visits: 0,
  marks: 0,
  closed: 0,
  finishes: 0,
  hits: 0,
  dartsThrown: 0,
  dartsInVisit: 0,
  visitHits: 0,
  marksPerTarget: MARKS_TO_CLOSE_TARGETS.map(() => 0),
};

/** Whether `dart` landed in any bed of `target`; for the bull, outer or inner. */
function onTarget(target: BoardTarget, dart: DartFact): boolean {
  if (target.kind === "BULL") return isEitherBull(dart);
  return target.kind === "NUMBER" && dart.hitTargetNumber === target.number;
}

/** The next open target after `from`, wrapping; `null` once all are closed. */
function nextOpen(
  marksPerTarget: readonly number[],
  from: number,
): number | null {
  for (let step = 1; step <= marksPerTarget.length; step += 1) {
    const index = (from + step) % marksPerTarget.length;
    if (marksPerTarget[index] < MARKS_TO_CLOSE) return index;
  }
  return null;
}

/**
 * Closes one visit: two or more hits each add a mark (capped at five), then
 * the run moves to the next open target, a new round when it wraps past the
 * bull, or finishes once every target is closed.
 */
function closeVisit(progress: Progress): Progress {
  const { targetIndex, visitHits } = progress;
  const gained = visitHits >= MARKS_HIT_THRESHOLD ? visitHits : 0;
  const marksPerTarget = progress.marksPerTarget.map((marks, index) =>
    index === targetIndex ? Math.min(MARKS_TO_CLOSE, marks + gained) : marks,
  );
  const counted = marksPerTarget.reduce((sum, marks) => sum + marks, 0);
  const closed = marksPerTarget.filter((m) => m >= MARKS_TO_CLOSE).length;
  const next = nextOpen(marksPerTarget, targetIndex);
  const base = {
    ...progress,
    marksPerTarget,
    marks: counted,
    closed,
    visits: progress.visits + 1,
    dartsInVisit: 0,
    visitHits: 0,
  };
  if (next === null) return { ...base, finishes: 1 };
  return {
    ...base,
    targetIndex: next,
    round: next <= targetIndex ? progress.round + 1 : progress.round,
  };
}

function foldDart(progress: Progress, dart: DartFact): Progress {
  const hit = onTarget(MARKS_TO_CLOSE_TARGETS[progress.targetIndex], dart);
  const thrown = {
    ...progress,
    hits: progress.hits + (hit ? 1 : 0),
    dartsThrown: progress.dartsThrown + 1,
    dartsInVisit: progress.dartsInVisit + 1,
    visitHits: progress.visitHits + (hit ? 1 : 0),
  };
  return thrown.dartsInVisit < DARTS_PER_VISIT ? thrown : closeVisit(thrown);
}

/**
 * Folds the whole fact log into A1 Routine state, a pure function of
 * `facts` and `expired`; a run with every target closed is complete.
 */
export function foldMarksToCloseState(
  facts: EngineFacts,
  _config: MarksToCloseConfigData,
  expired: boolean,
): MarksToCloseState {
  const progress = facts.turns
    .flatMap((turn) => turn.darts)
    .reduce(foldDart, INITIAL);
  const done = expired || progress.finishes === 1;
  return { ...progress, status: done ? "COMPLETE" : "IN_PROGRESS" };
}

const marksToCloseSpec: DartExerciseSpec<
  MarksToCloseConfigData,
  MarksToCloseState
> = {
  exerciseRulesetVersionKey: "MARKS_TO_CLOSE_V1",
  parse: (config) => MarksToCloseV1Config.parse(config),
  fold: foldMarksToCloseState,
  intent: targetIntent,
  isVisitOpen: (turn) => turn.darts.length < DARTS_PER_VISIT,
  ends: (state) => state.finishes === 1,
};

/**
 * Marks to Close ("A1 Routine"): one visit at each open target from 20 down
 * to the bull per round; a visit with two or more hits adds a mark per hit,
 * five close a target, and the run ends once all nine are closed
 * (`docs/game-rules/training/exercises/a1-routine.md`), on the exercise shell.
 */
export class MarksToCloseEngine extends dartExerciseEngineClass(
  marksToCloseSpec,
) {}

export const marksToCloseEngineFactory = registerDartExercise(
  marksToCloseSpec,
  MarksToCloseEngine,
).factory;
