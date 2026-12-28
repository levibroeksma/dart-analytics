import { CheckoutRun } from "@modules/training/trivia/checkout-run.module";
import { dayOf } from "./checkout-progress";
import { checkoutSheet } from "./checkout-results";
import { reviewTargets } from "./checkout-review";
import {
  buildCheckoutTriviaPool,
  clampQuestionCount,
  clampRange,
  questionHint,
  TRIVIA_MIN_QUESTIONS,
} from "./checkout-trivia-pool";
import { quizRun, reviewRun } from "./checkout-trivia-start";
import type {
  CheckoutAnswersAccess,
  CheckoutPractice,
  CheckoutRunOptions,
  CheckoutSheet,
  CheckoutTriviaFinish,
} from "@lib/types";

type PlayContext = {
  $store: { checkoutAnswers: CheckoutAnswersAccess };
  phase: "configure" | "play" | "results";
  run: CheckoutRun;
  sheet: CheckoutSheet | null;
  openNote: number | null;
};

/** Plays `parts` to its end, saves every answer and then opens the results. */
function play(
  page: PlayContext,
  parts: Omit<CheckoutRunOptions, "onAnswer" | "onEnd"> | null,
): void {
  if (!parts) return;
  const answers = page.$store.checkoutAnswers;
  const before = answers.progress ?? {};
  page.run = new CheckoutRun({
    ...parts,
    onAnswer: (answer) => answers.add(answer),
    onEnd: () => {
      const after = answers.progress ?? {};
      const today = dayOf(new Date());
      page.sheet = checkoutSheet(parts, page.run.set.results, {
        before,
        after,
        today,
      });
      page.openNote = null;
      page.phase = "results";
      void answers.flush();
    },
  });
  page.phase = "play";
  page.run.start();
}

/**
 * The Checkout Trivia page: the settings, the running set and its results, for
 * the quiz, the speed round and the weak spots review. Every answer goes to
 * `$store.checkoutAnswers`, which saves it.
 */
export function checkoutTriviaPlay() {
  return {
    phase: "configure" as PlayContext["phase"],
    practice: "QUIZ" as CheckoutPractice,
    answers: "AT_ONCE" as "AT_ONCE" | "AT_END",
    minutes: "1",
    finish: "ALL" as CheckoutTriviaFinish,
    rangeMin: 41,
    rangeMax: 170,
    questionCount: 25,
    run: new CheckoutRun(),
    sheet: null as CheckoutSheet | null,
    openNote: null as number | null,

    init(this: PlayContext) {
      void this.$store.checkoutAnswers.load();
    },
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
      play(this as unknown as PlayContext, quizRun(this));
    },
    /** Starts today's review, or loads again after a failure. */
    startReview(this: PlayContext) {
      const { progress } = this.$store.checkoutAnswers;
      if (!progress) return void this.$store.checkoutAnswers.load();
      play(this, reviewRun(reviewTargets(progress, dayOf(new Date()))));
    },
    toggleNote(index: number) {
      this.openNote = this.openNote === index ? null : index;
    },
    reset() {
      this.phase = "configure";
    },
    destroy() {
      this.run.stop();
    },
    exit() {
      this.run.stop();
      window.location.href = "/training";
    },
  };
}
