import { checkoutPathFor } from "@modules/game/checkout-path.module";
import type {
  CheckoutAnswerTier,
  CheckoutTriviaAnswer,
  CheckoutTriviaResult,
  PreviewSegment,
  TapRing,
} from "@lib/types";
import {
  classifyCheckoutAnswer,
  isValidFinish,
} from "@lib/training/trivia/checkout-trivia-evaluation";
import { missNotes } from "@lib/training/trivia/checkout-trivia-miss";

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

/** One set of checkout questions: the open question's darts and the answers so far. */
export class CheckoutTriviaSet {
  darts: string[] = [];
  declared = false;
  ring: TapRing = "SINGLE";
  /** The last question is answered and waits for `finish()`. */
  confirming = false;
  results: CheckoutTriviaResult[] = [];

  constructor(readonly questions: readonly number[] = []) {}

  target(): number {
    return this.questions[this.results.length] ?? 0;
  }

  previewSegments(): PreviewSegment[] {
    return Array.from({ length: DARTS_PER_ANSWER }, (_, i) =>
      this.darts[i]
        ? { status: "value", label: this.darts[i] }
        : { status: "empty" },
    );
  }

  /** Arms a ring for the next number; a second tap returns to singles. */
  setRing(ring: TapRing): void {
    this.ring = this.ring === ring ? "SINGLE" : ring;
  }

  enterNumber(n: number): void {
    this.enter(`${RING_PREFIX[this.ring]}${n}`);
  }

  /** Adds a dart by its chart label; a valid finish or the third dart answers the question. */
  enter(label: string): void {
    if (!this.open()) return;
    this.darts.push(label);
    this.ring = "SINGLE";
    const done =
      isValidFinish(this.target(), this.darts) ||
      this.darts.length === DARTS_PER_ANSWER;
    if (done) this.submit();
  }

  declareNotPossible(): void {
    if (!this.open() || this.darts.length) return;
    this.declared = true;
    this.submit();
  }

  back(): void {
    this.darts.pop();
    this.ring = "SINGLE";
  }

  changeAnswer(): void {
    this.confirming = false;
    this.declared = false;
    this.back();
  }

  finish(): void {
    this.confirming = false;
    this.storeAnswer();
  }

  countOf(...tiers: CheckoutAnswerTier[]): number {
    return this.results.filter(({ tier }) => tiers.includes(tier)).length;
  }

  resultTitle(): string {
    const total = this.results.length;
    return `${total - this.countOf("INCORRECT")} of ${total} correct`;
  }

  private open(): boolean {
    return !this.confirming && this.results.length < this.questions.length;
  }

  /** The last answer waits for `finish()`; every other one brings the next question. */
  private submit(): void {
    if (this.results.length === this.questions.length - 1)
      this.confirming = true;
    else this.storeAnswer();
  }

  private storeAnswer(): void {
    const answer = this.declared ? "NOT_POSSIBLE" : [...this.darts];
    this.results.push(rateAnswer(this.target(), answer));
    this.darts = [];
    this.declared = false;
    this.ring = "SINGLE";
  }
}
