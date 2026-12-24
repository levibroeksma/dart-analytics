import type { TurnFact } from "@modules/types";
import { initialCheckoutSeat } from "@modules/game/checkout-kernel.module";
import { dartWalkJudge } from "@modules/game/checkout-policies";
import { isCheckoutReachable } from "@modules/game/checkout-reachability.module";
import { NO_INTENT } from "@modules/game/turn-log.module";
import { checkoutRunExercise } from "./checkout-exercise-spec.module";
import type { CheckoutRunRules } from "./interfaces";

/** The outshots a run throws in order: 101 up to 130. */
export const CHECKOUT_TIERS_OUTSHOTS: readonly number[] = Array.from(
  { length: 30 },
  (_, index) => 101 + index,
);

const CHECKOUT_POINTS = 5;
const MISSED_FINISH_POINTS = 3;
const SETUP_POINTS = 1;

/** One visit per outshot, checked out or not; an overshoot ends the visit. */
const TIER_RULES: CheckoutRunRules<null> = {
  judge: dartWalkJudge,
  onAttemptClose: (seat) => seat,
  nextTarget: ({ attempts }) => CHECKOUT_TIERS_OUTSHOTS[attempts] ?? null,
};

/**
 * What a judged visit at `outshot` earns: 5 for a checkout, 3 when a dart was
 * thrown with a one-dart finish left but did not finish, 1 when only the last
 * dart left one, otherwise 0.
 */
function tierPoints(outshot: number, turn: TurnFact): number {
  const { kind } = dartWalkJudge(initialCheckoutSeat(outshot, null), turn);
  if (kind === "CHECKOUT") return CHECKOUT_POINTS;
  let remaining = outshot;
  for (const { score } of turn.darts) {
    if (isCheckoutReachable(remaining, 1)) return MISSED_FINISH_POINTS;
    remaining -= score;
  }
  return isCheckoutReachable(remaining, 1) ? SETUP_POINTS : 0;
}

const run = checkoutRunExercise({
  exerciseRulesetVersionKey: "CHECKOUT_TIERS_V1",
  firstTarget: CHECKOUT_TIERS_OUTSHOTS[0],
  initialExt: null,
  rules: TIER_RULES,
  project({ target, remaining, checkouts, attempts }, turns) {
    const earned = turns
      .slice(0, attempts)
      .map((turn, index) => tierPoints(CHECKOUT_TIERS_OUTSHOTS[index], turn));
    return {
      targetIndex: CHECKOUT_TIERS_OUTSHOTS.indexOf(target),
      remaining,
      checkouts,
      points: earned.reduce((sum, points) => sum + points, 0),
      lastPoints: earned.at(-1) ?? null,
    };
  },
  intent: () => NO_INTENT,
});

/**
 * Checkout Tiers ("Hubbe"): one visit at each outshot from 101 to 130, with
 * points for the setup as well as the checkout
 * (`docs/game-rules/training/exercises/hubbe.md`), on the Checkout kernel and
 * the exercise shell. One `TurnFact` is one outshot; free aim.
 */
export class CheckoutTiersEngine extends run.Engine {}

/** `foldCheckoutTiersState` derives the state from a fact log alone, as the engine does. */
export const {
  factory: checkoutTiersEngineFactory,
  fold: foldCheckoutTiersState,
} = run.register(CheckoutTiersEngine);
