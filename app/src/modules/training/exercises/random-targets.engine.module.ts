import type { DartZoneKey, JudgedDart, TrackSeat } from "@modules/types";
import type { TrackRules } from "@modules/interfaces";
import type { RandomTargetsConfigData } from "@lib/types";
import { RandomTargetsV1Config } from "@lib/training/exercises/rulesets/types";
import {
  BULL_TARGET_NUMBER,
  isHitOn,
} from "@modules/game/board-progression.module";
import { seededUniform } from "@modules/game/seeded-rng.module";
import { advanceEveryDart, closeAfter } from "@modules/game/track-policies";
import { trackExercise } from "./track-exercise-spec.module";
import type {
  RandomTarget,
  RandomTargetBed,
  RandomTargetsState,
  RandomTargetsTrackExt,
} from "./types";

const DARTS_PER_VISIT = 3;

/**
 * Every bed of the board: the single, double and treble of 1 to 20, the outer
 * bull and the bullseye. Frozen, order included, for `RANDOM_TARGETS_V1`: a
 * stored draw seed must replay to the same targets forever (D424). A
 * `lowestTreble` in the configuration filters it, keeping the order.
 */
export const RANDOM_TARGETS_POOL: readonly RandomTarget[] = [
  ...(["SINGLE", "DOUBLE", "TREBLE"] as const).flatMap((kind) =>
    Array.from({ length: 20 }, (_, i): RandomTarget => ({
      kind,
      number: i + 1,
    })),
  ),
  { kind: "OUTER_BULL" },
  { kind: "BULL" },
];

/** The board number a target lies on; both bulls are 25. */
function numberOf(target: RandomTarget): number {
  return "number" in target ? target.number : BULL_TARGET_NUMBER;
}

/** Whether the configuration lets a bed come up: every bed but the trebles below `lowestTreble`. */
function inPlay(
  bed: RandomTarget,
  { lowestTreble = 1 }: RandomTargetsConfigData,
): boolean {
  return bed.kind !== "TREBLE" || bed.number >= lowestTreble;
}

/**
 * The three targets of visit `visitIndex` (0-based), no number twice: uniform
 * picks among the beds in play, keyed by `(drawSeed, visitIndex)` and never
 * by earlier darts, so undo and replay redraw them exactly.
 */
export function drawVisitTargets(
  config: RandomTargetsConfigData,
  visitIndex: number,
): RandomTarget[] {
  const uniform = seededUniform(config.drawSeed, visitIndex);
  const pool = RANDOM_TARGETS_POOL.filter((bed) => inPlay(bed, config));
  const drawn: RandomTarget[] = [];
  while (drawn.length < DARTS_PER_VISIT) {
    const numbers = drawn.map(numberOf);
    const open = pool.filter((bed) => !numbers.includes(numberOf(bed)));
    drawn.push(open[Math.floor(uniform() * open.length)]);
  }
  return drawn;
}

const BED_OF: Record<RandomTarget["kind"], RandomTargetBed> = {
  SINGLE: "single",
  DOUBLE: "double",
  TREBLE: "treble",
  OUTER_BULL: "bull",
  BULL: "bull",
};

const INTENDED_ZONE: Record<RandomTarget["kind"], DartZoneKey> = {
  SINGLE: "SINGLE",
  DOUBLE: "DOUBLE",
  TREBLE: "TREBLE",
  OUTER_BULL: "OUTER_BULL",
  BULL: "INNER_BULL",
};

/** Per-dart policy: books the dart to its kind of bed and moves to the next target, hit or miss. */
function bookDart(
  seat: TrackSeat<RandomTargetsTrackExt>,
  { observation, target, hit }: JudgedDart<RandomTarget>,
): TrackSeat<RandomTargetsTrackExt> {
  const { ext } = seat;
  const bed = BED_OF[target.kind];
  const onNumber = observation.hitTargetNumber === numberOf(target);
  return advanceEveryDart({
    ...seat,
    ext: {
      ...ext,
      [`${bed}Hits`]: ext[`${bed}Hits`] + (hit ? 1 : 0),
      [`${bed}Darts`]: ext[`${bed}Darts`] + 1,
      rightNumbers: ext.rightNumbers + (onNumber ? 1 : 0),
    },
  });
}

/** Visit-close policy: counts a visit whose three darts all hit. */
function countPerfectVisit(
  seat: TrackSeat<RandomTargetsTrackExt>,
): TrackSeat<RandomTargetsTrackExt> {
  if (seat.hitsThisVisit < DARTS_PER_VISIT) return seat;
  const perfectVisits = seat.ext.perfectVisits + 1;
  return { ...seat, ext: { ...seat.ext, perfectVisits } };
}

/** The visit a dart index falls in, and its slot there. */
function visitSlot(dartIndex: number): { visit: number; slot: number } {
  return {
    visit: Math.floor(dartIndex / DARTS_PER_VISIT),
    slot: dartIndex % DARTS_PER_VISIT,
  };
}

function randomTargetsRules(
  config: RandomTargetsConfigData,
): TrackRules<RandomTargetsTrackExt, RandomTarget> {
  return {
    target: ({ targetIndex }) => {
      const { visit, slot } = visitSlot(targetIndex);
      return drawVisitTargets(config, visit)[slot];
    },
    hit: isHitOn,
    points: (_target, _observation, hit) => (hit ? 1 : 0),
    onDart: bookDart,
    visitOpen: closeAfter(DARTS_PER_VISIT),
    onVisitClose: countPerfectVisit,
  };
}

const run = trackExercise<
  RandomTargetsConfigData,
  RandomTargetsTrackExt,
  RandomTargetsState,
  RandomTarget
>({
  exerciseRulesetVersionKey: "RANDOM_TARGETS_V1",
  parse: (config) => RandomTargetsV1Config.parse(config),
  rules: randomTargetsRules,
  initialExt: () => ({
    singleHits: 0,
    singleDarts: 0,
    doubleHits: 0,
    doubleDarts: 0,
    trebleHits: 0,
    trebleDarts: 0,
    bullHits: 0,
    bullDarts: 0,
    rightNumbers: 0,
    perfectVisits: 0,
  }),
  project({ targetIndex, score, ext }, config, expired) {
    const { visit, slot } = visitSlot(targetIndex);
    return {
      ...ext,
      targets: drawVisitTargets(config, visit),
      targetIndex: slot,
      hits: score,
      dartsThrown: targetIndex,
      status: expired ? "COMPLETE" : "IN_PROGRESS",
    };
  },
  intent({ targets, targetIndex }) {
    const target = targets[targetIndex];
    return {
      intendedTargetNumber: numberOf(target),
      intendedZoneKey: INTENDED_ZONE[target.kind],
    };
  },
});

/**
 * Random Targets: three drawn beds per visit, one per dart, each hit only in
 * its own bed, visit after visit until the time runs out
 * (`docs/game-rules/training/exercises/random-targets.md`), on the Track
 * kernel and the exercise shell. The seat's `targetIndex` counts every dart
 * of the run.
 */
export class RandomTargetsEngine extends run.Engine {}

/** `foldRandomTargetsState` derives the state from a fact log alone, as the engine does. */
export const {
  factory: randomTargetsEngineFactory,
  fold: foldRandomTargetsState,
} = run.register(RandomTargetsEngine);
