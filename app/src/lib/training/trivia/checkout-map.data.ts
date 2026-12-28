import { dayOf, stateOf } from "./checkout-progress";
import {
  CHECKOUT_STATES,
  dueCard,
  reviewTargets,
  stateCounts,
  targetDetail,
} from "./checkout-review";
import { TRIVIA_TARGETS } from "./checkout-trivia-pool";
import type {
  CheckoutAnswersAccess,
  CheckoutDueCard,
  CheckoutProgressMap,
  CheckoutState,
} from "@lib/types";

/** Shapes the card's loading blocks; its text never shows. */
const LOADING_CARD: CheckoutDueCard = {
  count: 24,
  title: "Checkouts to review",
  line: "8 weak, 6 due again and 10 new. About 3 minutes.",
  button: "Start review",
};
const FAILED_CARD: CheckoutDueCard = {
  count: "–",
  title: "Your checkouts did not load",
  line: "Check your connection and try again.",
  button: "Try again",
};

type MapContext = {
  targets: readonly number[];
  $store: { checkoutAnswers: CheckoutAnswersAccess };
  openTarget: number;
};

const progressOf = ({ $store }: MapContext): CheckoutProgressMap =>
  $store.checkoutAnswers.progress ?? {};

/** The weak spots overview: what waits today, and where every checkout stands. */
export function checkoutMap() {
  return {
    states: CHECKOUT_STATES,
    targets: TRIVIA_TARGETS,
    /** The tapped target; 0 shows the first of today's review. */
    openTarget: 0,

    loading(this: MapContext): boolean {
      return !this.$store.checkoutAnswers.progress;
    },
    failed(this: MapContext): boolean {
      return this.$store.checkoutAnswers.failed;
    },
    due(this: MapContext): CheckoutDueCard {
      const { progress, failed } = this.$store.checkoutAnswers;
      if (progress) return dueCard(progress, dayOf(new Date()));
      return failed ? FAILED_CARD : LOADING_CARD;
    },
    targetState(this: MapContext, target: number): CheckoutState {
      return stateOf(progressOf(this)[target]);
    },
    countState(this: MapContext, state: CheckoutState): number {
      return stateCounts(progressOf(this))[state];
    },
    detail(this: MapContext) {
      const today = dayOf(new Date());
      const [first = this.targets[0]] = reviewTargets(progressOf(this), today);
      return targetDetail(progressOf(this), this.openTarget || first, today);
    },
  };
}
