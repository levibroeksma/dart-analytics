import type { DoublesCountdownConfigData } from "@lib/types";
import { DoublesCountdownV1Config } from "@lib/training/exercises/rulesets/types";
import type { BoardTarget, TargetTallyExt, TrackSeat } from "@modules/types";
import type { TrackRules } from "@modules/interfaces";
import { doublesPath, isHitOn } from "@modules/game/board-progression.module";
import { doubleTargetIntent } from "@modules/game/turn-log.module";
import {
  advanceToEnd,
  boardScorePoints,
  closeAfter,
  pathTarget,
  tallyOnTarget,
} from "@modules/game/track-policies";
import {
  dartExerciseEngineClass,
  registerDartExercise,
} from "./dart-exercise-shell.module";
import { tallyTotals, trackExerciseSpec } from "./track-exercise-spec.module";
import type { DoublesCountdownState } from "./types";

const DARTS_PER_VISIT = 3;
const DONE_MESSAGE = "A finished 420 run takes no more darts.";

/** The countdown's path: D1 up to D20, then the bullseye, one round each. */
export const DOUBLES_COUNTDOWN_PATH: readonly BoardTarget[] = doublesPath();

/** The countdown's start: the sum of D1 to D20. */
export const DOUBLES_COUNTDOWN_START = 420;

/**
 * 420's Track rules: only the round's double (the bullseye in round 21)
 * hits (`isHitOn`), and a hit subtracts its board score from the remaining.
 * Every visit closes after three darts and steps to the next round; the
 * last round's close finishes the run (`advanceToEnd`).
 */
function doublesCountdownRules(): TrackRules<TargetTallyExt> {
  return {
    doneMessage: DONE_MESSAGE,
    startScore: DOUBLES_COUNTDOWN_START,
    target: pathTarget(DOUBLES_COUNTDOWN_PATH),
    hit: isHitOn,
    points: (target, observation, hit) =>
      hit ? -boardScorePoints(target, observation, hit) : 0,
    onDart: tallyOnTarget,
    visitOpen: closeAfter(DARTS_PER_VISIT),
    onVisitClose: advanceToEnd(DOUBLES_COUNTDOWN_PATH.length - 1),
  };
}

function projectDoublesCountdown(
  seat: TrackSeat<TargetTallyExt>,
  _config: DoublesCountdownConfigData,
  expired: boolean,
  facts: Parameters<typeof tallyTotals>[1],
): DoublesCountdownState {
  const finished = seat.status === "DONE";
  return {
    ...tallyTotals(seat.ext.hitsPerTarget, facts),
    status: expired || finished ? "COMPLETE" : "IN_PROGRESS",
    remaining: seat.score,
    finishes: finished ? 1 : 0,
    rounds: finished ? DOUBLES_COUNTDOWN_PATH.length : seat.targetIndex,
    targetIndex: seat.targetIndex,
    currentTarget: DOUBLES_COUNTDOWN_PATH[seat.targetIndex],
  };
}

const doublesCountdownSpec = trackExerciseSpec<
  DoublesCountdownConfigData,
  TargetTallyExt,
  DoublesCountdownState
>({
  exerciseRulesetVersionKey: "DOUBLES_COUNTDOWN_V1",
  rules: doublesCountdownRules,
  project: projectDoublesCountdown,
  ends: (state) => state.finishes === 1,
  intent: (state) => doubleTargetIntent(state.currentTarget),
  initialExt: () => ({
    hitsPerTarget: DOUBLES_COUNTDOWN_PATH.map(() => 0),
    dartsOnTarget: 0,
  }),
  parse: (config) => DoublesCountdownV1Config.parse(config),
});

/** 420's state from a fact log alone, through the same fold the engine uses. */
export const foldDoublesCountdownState = doublesCountdownSpec.fold;

/** 420 exercise engine, built by the exercise shell. */
export class DoublesCountdownEngine extends dartExerciseEngineClass(
  doublesCountdownSpec,
) {}

export const doublesCountdownEngineFactory = registerDartExercise(
  doublesCountdownSpec,
  DoublesCountdownEngine,
).factory;
