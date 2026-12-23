import type { CheckoutPyramidConfigData } from "@lib/types";
import { CheckoutPyramidV1Config } from "@lib/training/exercises/rulesets/types";
import type { CheckoutRules, DartExerciseSpec } from "@modules/interfaces";
import {
  foldCheckoutVisits,
  initialCheckoutSeat,
} from "@modules/game/checkout-kernel.module";
import { unreachableFails } from "@modules/game/checkout-policies";
import { NO_INTENT } from "@modules/game/turn-log.module";
import {
  dartExerciseEngineClass,
  registerDartExercise,
} from "./dart-exercise-shell.module";
import type { CheckoutPyramidState } from "./types";

/** The start scores a run climbs, first to summit. */
export const CHECKOUT_PYRAMID_LEVELS: readonly number[] = [
  60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170,
];

/**
 * One visit per attempt. A run clears levels in order, so the checkouts so
 * far index the level to throw next: a failed attempt keeps it, and past the
 * summit there is none.
 */
const PYRAMID_RULES: CheckoutRules<null> = {
  visitsPerAttempt: 1,
  judge: unreachableFails,
  onAttemptClose: (seat) => seat,
  nextTarget: (seat) => CHECKOUT_PYRAMID_LEVELS[seat.checkouts] ?? null,
};

const checkoutPyramidSpec: DartExerciseSpec<
  CheckoutPyramidConfigData,
  CheckoutPyramidState
> = {
  exerciseRulesetVersionKey: "CHECKOUT_PYRAMID_V1",
  parse: (config) => CheckoutPyramidV1Config.parse(config),
  intent: () => NO_INTENT,
  isVisitOpen: (_turn, { dartsInVisit }) => dartsInVisit > 0,
  ends: ({ finishes }) => finishes === 1,
  fold({ turns }, _config, expired) {
    const { target, remaining, checkouts, attempts, dartsInVisit, status } =
      foldCheckoutVisits(
        turns,
        initialCheckoutSeat(CHECKOUT_PYRAMID_LEVELS[0], null),
        PYRAMID_RULES,
      );
    const summit = status === "DONE";
    return {
      level: target,
      remaining: summit ? 0 : remaining,
      highestLevel: CHECKOUT_PYRAMID_LEVELS[checkouts - 1] ?? 0,
      checkouts,
      attempts,
      finishes: summit ? 1 : 0,
      dartsInVisit,
      dartsThrown: turns.flatMap((turn) => turn.darts).length,
      status: expired || summit ? "COMPLETE" : "IN_PROGRESS",
    };
  },
};

/** Finishing Pyramid's state from a fact log alone, through the same fold the engine uses. */
export const foldCheckoutPyramidState = checkoutPyramidSpec.fold;

/**
 * Checkout Pyramid ("Finishing Pyramid"): check out 60 in one visit, then
 * 70, up to 170, X01 double-out; a failed attempt retries its level
 * (`docs/game-rules/training/exercises/finishing-pyramid.md`), on the
 * Checkout kernel and the exercise shell. One `TurnFact` is one attempt;
 * free aim.
 */
export class CheckoutPyramidEngine extends dartExerciseEngineClass(
  checkoutPyramidSpec,
) {}

export const checkoutPyramidEngineFactory = registerDartExercise(
  checkoutPyramidSpec,
  CheckoutPyramidEngine,
).factory;
