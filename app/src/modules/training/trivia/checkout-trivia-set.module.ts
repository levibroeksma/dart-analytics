import { checkoutPathFor } from "@modules/game/checkout-path.module";
import type {
  CheckoutSetRule,
  CheckoutTriviaQuestion,
  CheckoutTriviaResult,
} from "@lib/types";
import {
  classifyCheckoutAnswer,
  NOT_POSSIBLE,
} from "@lib/training/trivia/checkout-trivia-evaluation";
import { missNotes } from "@lib/training/trivia/checkout-trivia-miss";

function rateAnswer(
  target: number,
  answer: string,
  responseMs: number,
): CheckoutTriviaResult {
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
    responseMs,
    right: route?.join(" ") ?? NOT_POSSIBLE,
    preferred: explained ? route.join(" ") : "",
    misses,
  };
}

/** One set of checkout questions: the open question and the answers so far. */
export class CheckoutTriviaSet {
  /** The first answer to every question; an answer to a repeated question is left out. */
  results: CheckoutTriviaResult[] = [];
  /** The answer on screen before the next question; only in an `atOnce` set. */
  shown: CheckoutTriviaResult | null = null;
  /** The answer to the last question while it waits for `finish()`; empty otherwise. */
  lastAnswer = "";
  private lastResponseMs = 0;
  private position = 0;
  private readonly repeats: CheckoutTriviaQuestion[] = [];

  constructor(
    readonly questions: CheckoutTriviaQuestion[] = [],
    private readonly rule: CheckoutSetRule = {},
  ) {}

  private current(): CheckoutTriviaQuestion | undefined {
    return (
      this.questions[this.position] ??
      this.repeats[this.position - this.questions.length]
    );
  }

  target(): number {
    return this.current()?.target ?? 0;
  }

  options(): readonly string[] {
    return this.current()?.options ?? [];
  }

  /** The number of the open question, from 1. */
  number(): number {
    return this.position + 1;
  }

  /** Missed questions still to be asked again, once every question had its turn; 0 before. */
  repeatsLeft(): number {
    const left = this.questions.length + this.repeats.length - this.position;
    return this.position < this.questions.length ? 0 : left;
  }

  done(): boolean {
    return !this.current();
  }

  /** Puts one more question at the end. */
  add(question: CheckoutTriviaQuestion): void {
    this.questions.push(question);
  }

  /**
   * Answers the open question and returns the rating, or `null` when nothing
   * was rated: the option is not on offer, an answer still shows, or the last
   * answer of a set without `atOnce` waits for `finish()`.
   */
  choose(option: string, responseMs = 0): CheckoutTriviaResult | null {
    if (this.shown || this.lastAnswer) return null;
    if (!this.options().includes(option)) return null;
    if (this.rule.atOnce || this.position < this.questions.length - 1)
      return this.record(option, responseMs);
    this.lastAnswer = option;
    this.lastResponseMs = responseMs;
    return null;
  }

  private record(option: string, responseMs: number): CheckoutTriviaResult {
    const result = rateAnswer(this.target(), option, responseMs);
    if (this.position < this.questions.length) this.results.push(result);
    if (this.rule.repeatMissed && result.tier === "INCORRECT")
      this.repeats.push({
        target: this.target(),
        options: this.options().toReversed(),
      });
    if (this.rule.atOnce) this.shown = result;
    else this.position += 1;
    return result;
  }

  /** Leaves the shown answer for the next question. */
  next(): void {
    if (!this.shown) return;
    this.shown = null;
    this.position += 1;
  }

  changeAnswer(): void {
    this.lastAnswer = "";
  }

  finish(): CheckoutTriviaResult | null {
    if (!this.lastAnswer) return null;
    const result = this.record(this.lastAnswer, this.lastResponseMs);
    this.lastAnswer = "";
    return result;
  }

  /** How many questions were answered with a finish, or rightly with none. */
  correct(): number {
    return this.results.filter(({ tier }) => tier !== "INCORRECT").length;
  }
}
