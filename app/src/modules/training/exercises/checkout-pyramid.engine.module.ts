import { unreachableFails } from "@modules/game/checkout-policies";
import { NO_INTENT } from "@modules/game/turn-log.module";
import { checkoutRunExercise } from "./checkout-exercise-spec.module";
import type { CheckoutRunRules } from "./interfaces";

/** The start scores a run climbs, first to summit. */
export const CHECKOUT_PYRAMID_LEVELS: readonly number[] = [
  60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170,
];

/**
 * One visit per attempt. A run clears levels in order, so the checkouts so
 * far index the level to throw next: a failed attempt keeps it, and past the
 * summit there is none.
 */
const PYRAMID_RULES: CheckoutRunRules<null> = {
  judge: unreachableFails,
  onAttemptClose: (seat) => seat,
  nextTarget: (seat) => CHECKOUT_PYRAMID_LEVELS[seat.checkouts] ?? null,
};

const run = checkoutRunExercise({
  exerciseRulesetVersionKey: "CHECKOUT_PYRAMID_V1",
  firstTarget: CHECKOUT_PYRAMID_LEVELS[0],
  initialExt: null,
  rules: PYRAMID_RULES,
  project: ({ target, remaining, checkouts, status }) => ({
    level: target,
    remaining: status === "DONE" ? 0 : remaining,
    highestLevel: CHECKOUT_PYRAMID_LEVELS[checkouts - 1] ?? 0,
    checkouts,
  }),
  intent: () => NO_INTENT,
});

/**
 * Checkout Pyramid ("Finishing Pyramid"): check out 60 in one visit, then
 * 70, up to 170, X01 double-out; a failed attempt retries its level
 * (`docs/game-rules/training/exercises/finishing-pyramid.md`), on the
 * Checkout kernel and the exercise shell. One `TurnFact` is one attempt;
 * free aim.
 */
export class CheckoutPyramidEngine extends run.Engine {}

/** `foldCheckoutPyramidState` derives the state from a fact log alone, as the engine does. */
export const {
  factory: checkoutPyramidEngineFactory,
  fold: foldCheckoutPyramidState,
} = run.register(CheckoutPyramidEngine);
