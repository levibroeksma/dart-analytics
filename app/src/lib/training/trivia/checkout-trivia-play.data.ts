import { checkoutPathFor } from "@modules/game/checkout-path.module";
import type { PreviewSegment, TapRing } from "@lib/types";
import {
  buildCheckoutTriviaPool,
  clampQuestionCount,
  clampRange,
  drawQuestions,
  TRIVIA_MIN_QUESTIONS,
} from "./checkout-trivia-pool";
import {
  classifyCheckoutAnswer,
  isValidFinish,
} from "./checkout-trivia-evaluation";
import { missNotes } from "./checkout-trivia-miss";
import type {
  CheckoutAnswerTier,
  CheckoutTriviaAnswer,
  CheckoutTriviaFinish,
  CheckoutTriviaResult,
} from "./types";

const DARTS_PER_ANSWER = 3;
const RING_PREFIX: Record<TapRing, string> = {
  SINGLE: "",
  DOUBLE: "D",
  TREBLE: "T",
};

function rateAnswer(
  target: number,
  answer: CheckoutTriviaAnswer,
): CheckoutTriviaResult {
  const tier = classifyCheckoutAnswer(target, answer);
  const route = checkoutPathFor(target);
  const explained = route && (tier === "ALTERNATE" || tier === "INCORRECT");
  const misses = explained
    ? [{ label: "Preferred", lines: missNotes(target, route) }]
    : [];
  if (tier === "ALTERNATE" && answer !== "NOT_POSSIBLE")
    misses.push({ label: "Yours", lines: missNotes(target, answer) });
  return {
    target,
    answer: answer === "NOT_POSSIBLE" ? "Not possible" : answer.join(" "),
    tier,
    preferred: explained ? route.join(" ") : "",
    misses,
  };
}

/** The Checkout Trivia page: the settings, the running set and its results. Nothing outlives the page. */
export function checkoutTriviaPlay() {
  return {
    phase: "configure" as "configure" | "play" | "results",
    finish: "ALL" as CheckoutTriviaFinish,
    rangeMin: 41,
    rangeMax: 170,
    questionCount: 25,
    questions: [] as number[],
    darts: [] as string[],
    declared: false,
    ring: "SINGLE" as TapRing,
    confirming: false,
    results: [] as CheckoutTriviaResult[],
    openNote: null as number | null,

    poolSize(): number {
      return buildCheckoutTriviaPool(this).length;
    },

    questionHint(): string {
      const size = this.poolSize();
      if (size === 0) return "No checkouts match these settings";
      if (size <= TRIVIA_MIN_QUESTIONS) return `All ${size} are asked`;
      return `Between ${TRIVIA_MIN_QUESTIONS} and ${size}`;
    },

    /** Puts typed settings back inside their bounds. */
    settle() {
      [this.rangeMin, this.rangeMax] = clampRange(this);
      this.questionCount = clampQuestionCount(
        this.questionCount,
        Math.max(this.poolSize(), TRIVIA_MIN_QUESTIONS),
      );
    },

    start() {
      this.settle();
      const pool = buildCheckoutTriviaPool(this);
      if (!pool.length) return;
      this.questions = drawQuestions(
        pool,
        clampQuestionCount(this.questionCount, pool.length),
      );
      this.results = [];
      this.openNote = null;
      this.clearEntry();
      this.phase = "play";
    },

    clearEntry() {
      this.darts = [];
      this.declared = false;
      this.ring = "SINGLE";
    },

    target(): number {
      return this.questions[this.results.length] ?? 0;
    },

    progressLabel(): string {
      if (this.phase !== "play") return "";
      return `Question ${this.results.length + 1} of ${this.questions.length}`;
    },

    previewSegments(): PreviewSegment[] {
      return Array.from({ length: DARTS_PER_ANSWER }, (_, i) =>
        this.darts[i]
          ? { status: "value", label: this.darts[i] }
          : { status: "empty" },
      );
    },

    /** Arms a ring for the next number; a second tap returns to singles. */
    setRing(ring: TapRing) {
      this.ring = this.ring === ring ? "SINGLE" : ring;
    },

    enterNumber(n: number) {
      this.enter(`${RING_PREFIX[this.ring]}${n}`);
    },

    enter(label: string) {
      if (this.phase !== "play" || this.confirming) return;
      this.darts.push(label);
      this.ring = "SINGLE";
      const done =
        isValidFinish(this.target(), this.darts) ||
        this.darts.length === DARTS_PER_ANSWER;
      if (done) this.submit();
    },

    declareNotPossible() {
      if (this.phase !== "play" || this.confirming || this.darts.length) return;
      this.declared = true;
      this.submit();
    },

    back() {
      this.darts.pop();
      this.ring = "SINGLE";
    },

    /** The last answer waits for `seeResults()`; every other one brings the next question. */
    submit() {
      if (this.results.length === this.questions.length - 1)
        this.confirming = true;
      else this.storeAnswer();
    },

    storeAnswer() {
      this.results.push(
        rateAnswer(
          this.target(),
          this.declared ? "NOT_POSSIBLE" : [...this.darts],
        ),
      );
      this.clearEntry();
    },

    changeAnswer() {
      this.confirming = false;
      this.declared = false;
      this.back();
    },

    seeResults() {
      this.confirming = false;
      this.storeAnswer();
      this.phase = "results";
    },

    countOf(...tiers: CheckoutAnswerTier[]): number {
      return this.results.filter(({ tier }) => tiers.includes(tier)).length;
    },

    resultTitle(): string {
      const wrong = this.countOf("INCORRECT");
      return `${this.results.length - wrong} of ${this.results.length} correct`;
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
