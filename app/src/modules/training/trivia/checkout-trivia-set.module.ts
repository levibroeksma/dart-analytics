import { checkoutPathFor } from "@modules/game/checkout-path.module";
import type {
  CheckoutAnswerTier,
  CheckoutTriviaQuestion,
  CheckoutTriviaResult,
} from "@lib/types";
import { classifyCheckoutAnswer } from "@lib/training/trivia/checkout-trivia-evaluation";
import { missNotes } from "@lib/training/trivia/checkout-trivia-miss";

function rateAnswer(target: number, answer: string): CheckoutTriviaResult {
  const tier = classifyCheckoutAnswer(target, answer);
  const route = checkoutPathFor(target);
  const explained = route && (tier === "ALTERNATE" || tier === "INCORRECT");
  const misses = explained
    ? [{ label: "Preferred", lines: missNotes(target, route) }]
    : [];
  if (tier === "ALTERNATE")
    misses.push({
      label: "Yours",
      lines: missNotes(target, answer.split(" ")),
    });
  return {
    target,
    answer,
    tier,
    preferred: explained ? route.join(" ") : "",
    misses,
  };
}

/** One set of checkout questions: the open question and the answers so far. */
export class CheckoutTriviaSet {
  results: CheckoutTriviaResult[] = [];
  /** The answer to the last question while it waits for `finish()`; empty otherwise. */
  lastAnswer = "";

  constructor(readonly questions: readonly CheckoutTriviaQuestion[] = []) {}

  target(): number {
    return this.questions[this.results.length]?.target ?? 0;
  }

  options(): readonly string[] {
    return this.questions[this.results.length]?.options ?? [];
  }

  /** Answers the open question. The last answer waits for `finish()`; every other one brings the next question. */
  choose(option: string): void {
    if (this.lastAnswer || !this.options().includes(option)) return;
    if (this.results.length === this.questions.length - 1)
      this.lastAnswer = option;
    else this.results.push(rateAnswer(this.target(), option));
  }

  changeAnswer(): void {
    this.lastAnswer = "";
  }

  finish(): void {
    if (!this.lastAnswer) return;
    this.results.push(rateAnswer(this.target(), this.lastAnswer));
    this.lastAnswer = "";
  }

  countOf(...tiers: CheckoutAnswerTier[]): number {
    return this.results.filter(({ tier }) => tiers.includes(tier)).length;
  }

  resultTitle(): string {
    const total = this.results.length;
    return `${total - this.countOf("INCORRECT")} of ${total} correct`;
  }
}
