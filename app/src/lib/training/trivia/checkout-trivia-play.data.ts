import { CheckoutTriviaSet } from "@modules/training/trivia/checkout-trivia-set.module";
import { buildQuestion } from "./checkout-trivia-options";
import type { CheckoutTriviaFinish } from "@lib/types";
import {
  buildCheckoutTriviaPool,
  clampQuestionCount,
  clampRange,
  drawQuestions,
  questionHint,
  TRIVIA_MIN_QUESTIONS,
} from "./checkout-trivia-pool";

/** The Checkout Trivia page: the settings, the running set and its results. Nothing outlives the page. */
export function checkoutTriviaPlay() {
  return {
    phase: "configure" as "configure" | "play" | "results",
    finish: "ALL" as CheckoutTriviaFinish,
    rangeMin: 41,
    rangeMax: 170,
    questionCount: 25,
    set: new CheckoutTriviaSet(),
    openNote: null as number | null,

    poolSize(): number {
      return buildCheckoutTriviaPool(this).length;
    },
    questionHint(): string {
      return questionHint(this.poolSize());
    },
    /** Puts typed settings back inside their bounds. */
    settle() {
      [this.rangeMin, this.rangeMax] = clampRange(this);
      const size = Math.max(this.poolSize(), TRIVIA_MIN_QUESTIONS);
      this.questionCount = clampQuestionCount(this.questionCount, size);
    },
    start() {
      this.settle();
      const pool = buildCheckoutTriviaPool(this);
      if (!pool.length) return;
      const count = clampQuestionCount(this.questionCount, pool.length);
      this.set = new CheckoutTriviaSet(
        drawQuestions(pool, count).map(buildQuestion),
      );
      this.openNote = null;
      this.phase = "play";
    },
    progressLabel(): string {
      if (this.phase !== "play") return "";
      return `Question ${this.set.results.length + 1} of ${this.set.questions.length}`;
    },
    seeResults() {
      this.set.finish();
      this.phase = "results";
    },
    toggleNote(index: number) {
      this.openNote = this.openNote === index ? null : index;
    },
    reset() {
      this.phase = "configure";
    },
    exit() {
      window.location.href = "/training";
    },
  };
}
