import type { BullRunConfigData } from "@lib/types";
import { BullRunV1Config } from "@lib/training/exercises/rulesets/types";
import type { BoardTarget, JudgedDart, TrackSeat } from "@modules/types";
import type { TrackRules } from "@modules/interfaces";
import { doubleTargetIntent } from "@modules/game/turn-log.module";
import {
  anyRingEitherBull,
  boardScorePoints,
  closeAfter,
  pathTarget,
} from "@modules/game/track-policies";
import {
  dartExerciseEngineClass,
  registerDartExercise,
} from "./dart-exercise-shell.module";
import { trackExerciseSpec } from "./track-exercise-spec.module";
import type { BullRunState } from "./types";

const DARTS_PER_VISIT = 3;
const BULL: BoardTarget = { kind: "BULL" };

/** The running total that finishes a run; a total past it finishes too. */
const BULL_RUN_GOAL = 500;

type BullRunExt = Omit<BullRunState, "total" | "finishes" | "status">;

/**
 * Per-dart policy: a hit on either bull keeps the seat's score as the
 * running total, finishing the run at the goal; a miss clears it, counting a
 * reset only when there was a total to lose.
 */
function buildOrReset(
  seat: TrackSeat<BullRunExt>,
  { hit, observation }: JudgedDart,
): TrackSeat<BullRunExt> {
  const ext = { ...seat.ext, dartsThrown: seat.ext.dartsThrown + 1 };
  if (!hit)
    return {
      ...seat,
      score: 0,
      ext: { ...ext, resets: ext.resets + (seat.score > 0 ? 1 : 0) },
    };
  return {
    ...seat,
    status: seat.score >= BULL_RUN_GOAL ? "DONE" : seat.status,
    ext: {
      ...ext,
      hits: ext.hits + 1,
      bullseyes:
        ext.bullseyes + (observation.hitZoneKey === "INNER_BULL" ? 1 : 0),
      bestTotal: Math.max(ext.bestTotal, seat.score),
    },
  };
}

/** Bullseye 500's Track rules: one target, the bull, scored at board value. */
function bullRunRules(): TrackRules<BullRunExt> {
  return {
    doneMessage: "A finished Bullseye 500 run takes no more darts.",
    target: pathTarget([BULL]),
    hit: anyRingEitherBull,
    points: boardScorePoints,
    onDart: buildOrReset,
    visitOpen: closeAfter(DARTS_PER_VISIT),
  };
}

function projectBullRun(
  { score, status, ext }: TrackSeat<BullRunExt>,
  _config: BullRunConfigData,
  expired: boolean,
): BullRunState {
  const finished = status === "DONE";
  return {
    ...ext,
    total: score,
    finishes: finished ? 1 : 0,
    status: expired || finished ? "COMPLETE" : "IN_PROGRESS",
  };
}

const bullRunSpec = trackExerciseSpec<
  BullRunConfigData,
  BullRunExt,
  BullRunState
>({
  exerciseRulesetVersionKey: "BULL_RUN_V1",
  intent: () => doubleTargetIntent(BULL),
  rules: bullRunRules,
  ends: (state) => state.finishes === 1,
  project: projectBullRun,
  initialExt: () => ({
    bestTotal: 0,
    resets: 0,
    hits: 0,
    bullseyes: 0,
    dartsThrown: 0,
  }),
  parse: (config) => BullRunV1Config.parse(config),
});

/** Bullseye 500's state from a fact log alone, through the same fold the engine uses. */
export const foldBullRunState = bullRunSpec.fold;

/**
 * Bull Run ("Bullseye 500"): every dart at the bull adds its board score to
 * the running total, a miss resets it, and 500 ends the run
 * (`docs/game-rules/training/exercises/bullseye-500.md`), on the Track
 * kernel and the exercise shell.
 */
export class BullRunEngine extends dartExerciseEngineClass(bullRunSpec) {}

export const bullRunEngineFactory = registerDartExercise(
  bullRunSpec,
  BullRunEngine,
).factory;
