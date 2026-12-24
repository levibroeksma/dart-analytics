import type { BoardTarget, TrackSeat } from "@modules/types";
import type { TrackRules } from "@modules/interfaces";
import type { EmptyConfigData } from "@lib/types";
import { EmptyV1Config } from "@lib/training/exercises/rulesets/types";
import { numbersPath } from "@modules/game/board-progression.module";
import {
  anyRingEitherBull,
  closeAfter,
  passOnWrap,
  pathTarget,
  pointsTable,
  sectionOf,
} from "@modules/game/track-policies";
import { trackExercise } from "./track-exercise-spec.module";
import type { CricketNumbersState, CricketNumbersTrackExt } from "./types";

const DARTS_PER_VISIT = 3;

/** Marks that close a number. */
export const CRICKET_NUMBERS_MARKS = 3;

/** The cricket numbers in the order they are thrown: 20 down to 15, then the bull. */
export const CRICKET_NUMBERS_PATH: readonly BoardTarget[] = numbersPath([
  20, 19, 18, 17, 16, 15, 25,
]);

const restartLap = passOnWrap<CricketNumbersTrackExt>(
  CRICKET_NUMBERS_PATH.length - 1,
);

/**
 * Per-dart policy: the dart's marks count towards the number in play, and
 * the third one moves on at once, inside the visit too. Marks past the third
 * are dropped, never carried to the next number.
 */
function addMarks(
  seat: TrackSeat<CricketNumbersTrackExt>,
  { hit, points }: { hit: boolean; points: number },
): TrackSeat<CricketNumbersTrackExt> {
  const marks = seat.ext.targetMarks + points;
  const closed = marks >= CRICKET_NUMBERS_MARKS;
  return restartLap({
    ...seat,
    targetIndex: seat.targetIndex + (closed ? 1 : 0),
    ext: {
      ...seat.ext,
      hits: seat.ext.hits + (hit ? 1 : 0),
      targetMarks: closed ? 0 : marks,
    },
  });
}

const CRICKET_NUMBERS_RULES: TrackRules<CricketNumbersTrackExt> = {
  target: pathTarget(CRICKET_NUMBERS_PATH),
  hit: anyRingEitherBull,
  points: pointsTable({
    number: {
      SINGLE: 1,
      INNER_SINGLE: 1,
      OUTER_SINGLE: 1,
      DOUBLE: 2,
      TREBLE: 3,
    },
    bull: { OUTER_BULL: 1, INNER_BULL: 2 },
  }),
  onDart: addMarks,
  visitOpen: closeAfter(DARTS_PER_VISIT),
};

const run = trackExercise<
  EmptyConfigData,
  CricketNumbersTrackExt,
  CricketNumbersState
>({
  exerciseRulesetVersionKey: "CRICKET_NUMBERS_V1",
  parse: (config) => EmptyV1Config.parse(config),
  rules: () => CRICKET_NUMBERS_RULES,
  initialExt: () => ({ passes: 0, hits: 0, targetMarks: 0 }),
  project({ targetIndex, ext }, _config, expired, { turns }) {
    const closed = ext.passes * CRICKET_NUMBERS_PATH.length + targetIndex;
    return {
      targetIndex,
      targetMarks: ext.targetMarks,
      marks: closed * CRICKET_NUMBERS_MARKS + ext.targetMarks,
      closed,
      laps: ext.passes,
      hits: ext.hits,
      dartsThrown: turns.flatMap(({ darts }) => darts).length,
      status: expired ? "COMPLETE" : "IN_PROGRESS",
    };
  },
  intent: ({ targetIndex }) => ({
    intendedTargetNumber: sectionOf(CRICKET_NUMBERS_PATH[targetIndex]),
    intendedZoneKey: null,
  }),
});

/**
 * Cricket Numbers: 20 down to 15 and the bull in order, three marks to close
 * each, lap after lap until the time runs out
 * (`docs/game-rules/training/exercises/cricket-numbers.md`), on the Track
 * kernel and the exercise shell. Any bed of the number counts, so a dart's
 * intent names no zone.
 */
export class CricketNumbersEngine extends run.Engine {}

/** `foldCricketNumbersState` derives the state from a fact log alone, as the engine does. */
export const {
  factory: cricketNumbersEngineFactory,
  fold: foldCricketNumbersState,
} = run.register(CricketNumbersEngine);
