import type {
  CheckoutSeat,
  DartFact,
  TurnFact,
  VisitVerdict,
} from "@modules/types";
import { isHitOn } from "@modules/game/board-progression.module";
import { doubleTargetIntent } from "@modules/game/turn-log.module";
import { checkoutRunExercise } from "./checkout-exercise-spec.module";
import type { CheckoutRunRules } from "./interfaces";
import type { HalvingDoublesState } from "./types";

const DARTS_PER_DOUBLE = 3;

/** The doubles a run throws in order: the even ones, D20 to D2. */
export const HALVING_DOUBLES_PATH = [20, 18, 16, 14, 12, 10, 8, 6, 4, 2].map(
  (number) => ({ kind: "DOUBLE" as const, number }),
);

/** The list as start scores, 40 to 4. */
const START_SCORES = HALVING_DOUBLES_PATH.map(({ number }) => number * 2);

/** Whether a dart landed in `number`'s single, large or small. */
export function isSingleOf(
  number: number,
  dart: Pick<DartFact, "hitTargetNumber" | "score">,
): boolean {
  return dart.hitTargetNumber === number && dart.score === number;
}

/**
 * Judges a visit at one listed double. Each dart is aimed at half of what is
 * left: the double checks out, its single halves the rest, anything else
 * changes nothing. A half that is odd has no double, so it fails the visit at
 * once; so does the third dart without a checkout.
 */
function judgeHalving(
  { visitStart }: CheckoutSeat<HalvingExt>,
  { darts }: TurnFact,
): VisitVerdict {
  let remaining = visitStart;
  for (const [index, dart] of darts.entries()) {
    const number = remaining / 2;
    if (isHitOn({ kind: "DOUBLE", number }, dart))
      return { kind: "CHECKOUT", darts: index + 1 };
    if (!isSingleOf(number, dart)) continue;
    if (number % 2 === 1) return { kind: "FAIL" };
    remaining = number;
  }
  return darts.length === DARTS_PER_DOUBLE
    ? { kind: "FAIL" }
    : { kind: "OPEN", remaining, darts: darts.length };
}

type HalvingExt = Pick<HalvingDoublesState, "points" | "lastPoints">;

/** One visit per listed double: 3, 2 or 1 points by the dart that finished it, or its start score lost. */
const HALVING_RULES: CheckoutRunRules<HalvingExt> = {
  judge: judgeHalving,
  onAttemptClose(seat, _passed, verdict) {
    const lastPoints =
      verdict.kind === "CHECKOUT"
        ? DARTS_PER_DOUBLE + 1 - verdict.darts
        : -seat.target;
    return {
      ...seat,
      ext: { points: seat.ext.points + lastPoints, lastPoints },
    };
  },
  nextTarget: ({ attempts }) => START_SCORES[attempts] ?? null,
};

const run = checkoutRunExercise({
  exerciseRulesetVersionKey: "HALVING_DOUBLES_V1",
  firstTarget: START_SCORES[0],
  initialExt: { points: 0, lastPoints: null },
  rules: HALVING_RULES,
  project: ({ target, remaining, checkouts, ext }) => ({
    targetIndex: START_SCORES.indexOf(target),
    remaining,
    checkouts,
    ...ext,
  }),
  intent: ({ remaining }) =>
    doubleTargetIntent({ kind: "DOUBLE", number: remaining / 2 }),
});

/**
 * Halving Doubles: one visit at each even double from D20 to D2, following
 * the split when a single halves what is left
 * (`docs/game-rules/training/exercises/halving-doubles.md`), on the Checkout
 * kernel and the exercise shell. One `TurnFact` is one listed double; every
 * dart carries the double it was aimed at.
 */
export class HalvingDoublesEngine extends run.Engine {}

/** `foldHalvingDoublesState` derives the state from a fact log alone, as the engine does. */
export const {
  factory: halvingDoublesEngineFactory,
  fold: foldHalvingDoublesState,
} = run.register(HalvingDoublesEngine);
