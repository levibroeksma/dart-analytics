import { CHECKOUT_PYRAMID_LEVELS } from "@modules/training/exercises/checkout-pyramid.engine.module";
import { CHECKOUT_TIERS_OUTSHOTS } from "@modules/training/exercises/checkout-tiers.engine.module";
import {
  WIDE_CHIPS,
  countReadouts,
  pathChipReadouts,
  rateReadouts,
  stateReadouts,
} from "./readouts";
import { checkoutMark, signedPoints } from "./result-labels";

/** Panel readouts of the exercises that check out a score. */
export const checkoutReadouts = {
  ...countReadouts("bullseyeCheckoutEngine", {
    bullseyeCheckoutCheckouts: "checkouts",
    bullseyeCheckoutVisits: "visits",
    bullseyeCheckoutLeft: "currentLeft",
  }),
  ...stateReadouts("bullseyeCheckoutEngine", "—", {
    bullseyeCheckoutLastResult: (state) =>
      checkoutMark(state.lastVisitCheckout),
  }),
  ...rateReadouts("bullseyeCheckoutEngine", {
    bullseyeCheckoutRate: ["checkouts", "visits"],
  }),

  ...countReadouts("checkoutSequenceEngine", {
    checkoutSequencePoints: "points",
    checkoutSequenceLeft: "remaining",
    checkoutSequenceAttemptDart: "attemptDart",
    checkoutSequenceCheckouts: "checkouts",
  }),
  ...stateReadouts("checkoutSequenceEngine", "—", {
    checkoutSequenceOutshot: (state) => String(state.currentOutshot ?? "—"),
    checkoutSequenceLastResult: (state) =>
      signedPoints(state.lastAttemptPoints),
  }),

  ...countReadouts("randomCheckoutEngine", {
    randomCheckoutCheckouts: "checkouts",
    randomCheckoutStart: "startScore",
    randomCheckoutLeft: "remaining",
    randomCheckoutAttemptDart: "dartsInVisit",
  }),
  ...stateReadouts("randomCheckoutEngine", "—", {
    randomCheckoutLastResult: (state) => checkoutMark(state.lastAttempt),
  }),
  ...rateReadouts("randomCheckoutEngine", {
    randomCheckoutRate: ["checkouts", "attempts"],
  }),

  ...countReadouts("checkoutPyramidEngine", {
    checkoutPyramidLeft: "remaining",
    checkoutPyramidAttempts: "attempts",
    checkoutPyramidDarts: "dartsThrown",
  }),
  /** The highest level checked out, or a dash before the first. */
  ...stateReadouts("checkoutPyramidEngine", "—", {
    checkoutPyramidHighest: (state) => String(state.highestLevel || "—"),
  }),
  ...pathChipReadouts(
    "checkoutPyramid",
    CHECKOUT_PYRAMID_LEVELS,
    (ctx) =>
      CHECKOUT_PYRAMID_LEVELS.indexOf(
        ctx.checkoutPyramidEngine?.state().level ?? CHECKOUT_PYRAMID_LEVELS[0],
      ),
    WIDE_CHIPS,
  ),

  ...countReadouts("checkoutTiersEngine", {
    checkoutTiersPoints: "points",
    checkoutTiersLeft: "remaining",
    checkoutTiersCheckouts: "checkouts",
  }),
  ...stateReadouts("checkoutTiersEngine", "—", {
    checkoutTiersLastResult: (state) => signedPoints(state.lastPoints),
  }),
  ...pathChipReadouts(
    "checkoutTiers",
    CHECKOUT_TIERS_OUTSHOTS,
    (ctx) => ctx.checkoutTiersEngine?.state().targetIndex ?? 0,
    WIDE_CHIPS,
  ),
};
