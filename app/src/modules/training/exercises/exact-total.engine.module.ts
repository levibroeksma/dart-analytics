import type { CheckoutSeat, TurnFact, VisitVerdict } from "@modules/types";
import { NO_INTENT, sumDartScores } from "@modules/game/turn-log.module";
import { checkoutRunExercise } from "./checkout-exercise-spec.module";
import type { CheckoutRunRules } from "./interfaces";
import type { ExactTotalExt } from "./types";

const EXACT_TOTAL = 100;
const DARTS_PER_VISIT = 3;
const VISITS_PER_ATTEMPT = 3;

/**
 * Judges a visit on board score alone, no double needed: exactly nothing
 * left succeeds and an overshoot fails, both on the dart that does it.
 */
function judgeExactTotal(
  { visitStart }: CheckoutSeat<ExactTotalExt>,
  turn: TurnFact,
): VisitVerdict {
  const darts = turn.darts.length;
  const remaining = visitStart - sumDartScores(turn.darts);
  if (remaining === 0) return { kind: "CHECKOUT", darts };
  if (remaining < 0) return { kind: "FAIL" };
  return darts === DARTS_PER_VISIT
    ? { kind: "SPENT", remaining }
    : { kind: "OPEN", remaining, darts };
}

/** Notes how the closing attempt ended and, on a success, the darts it took. */
function bookAttempt(
  seat: CheckoutSeat<ExactTotalExt>,
  _passed: boolean,
  verdict: VisitVerdict,
): CheckoutSeat<ExactTotalExt> {
  if (verdict.kind !== "CHECKOUT")
    return {
      ...seat,
      ext: {
        ...seat.ext,
        lastAttempt: verdict.kind === "FAIL" ? "OVER" : "UNDER",
      },
    };
  const darts = DARTS_PER_VISIT * seat.visitIndex + verdict.darts;
  return {
    ...seat,
    ext: {
      lastAttempt: "SUCCESS",
      successDarts: seat.ext.successDarts + darts,
    },
  };
}

const EXACT_TOTAL_RULES: CheckoutRunRules<ExactTotalExt> = {
  visitsPerAttempt: VISITS_PER_ATTEMPT,
  judge: judgeExactTotal,
  onAttemptClose: bookAttempt,
  nextTarget: () => EXACT_TOTAL,
};

const run = checkoutRunExercise({
  exerciseRulesetVersionKey: "EXACT_TOTAL_V1",
  firstTarget: EXACT_TOTAL,
  initialExt: { lastAttempt: null, successDarts: 0 },
  rules: EXACT_TOTAL_RULES,
  project: ({ remaining, visitIndex, dartsInVisit, checkouts, ext }) => ({
    ...ext,
    total: EXACT_TOTAL - remaining,
    remaining,
    attemptDart: DARTS_PER_VISIT * visitIndex + dartsInVisit,
    successes: checkouts,
  }),
  intent: () => NO_INTENT,
});

/**
 * Exact Total ("Nine Dart Century"): exactly 100 within nine darts, over and
 * over until the time runs out
 * (`docs/game-rules/training/exercises/nine-dart-century.md`), on the
 * Checkout kernel and the exercise shell. One `TurnFact` is one visit, at
 * most three to an attempt; free aim.
 */
export class ExactTotalEngine extends run.Engine {}

/** `foldExactTotalState` derives the state from a fact log alone, as the engine does. */
export const { factory: exactTotalEngineFactory, fold: foldExactTotalState } =
  run.register(ExactTotalEngine);
