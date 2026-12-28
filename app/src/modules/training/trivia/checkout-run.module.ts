import type {
  CheckoutRunOptions,
  CheckoutTriviaResult,
  CheckoutVerdict,
} from "@lib/types";
import { formatSeconds } from "@lib/game/play-countdown";
import { keyState, verdictOf } from "@lib/training/trivia/checkout-verdict";
import { SegmentTimer } from "@modules/ui/segment-timer.module";
import { CheckoutTriviaSet } from "./checkout-trivia-set.module";

/** How long a right answer shows before the next question. */
const RIGHT_MS = 400;
/** How long the preferred route shows in a speed round. */
const SPEED_MISS_MS = 1500;
/** The longest answering time that is saved (`checkout_answers.response_ms`). */
const MAX_RESPONSE_MS = 600_000;

const IDLE: CheckoutRunOptions = {
  practice: "QUIZ",
  questions: [],
  rule: {},
  onAnswer: () => {},
  onEnd: () => {},
};

/** A set being played: the answering time, the pace of the feedback and, in a speed round, the clock. */
export class CheckoutRun {
  readonly set: CheckoutTriviaSet;
  /** Seconds left; 0 without a clock. */
  remaining: number;
  paused = false;
  private timer: SegmentTimer | null = null;
  private moveOn: ReturnType<typeof setTimeout> | undefined;
  private askedAt = 0;
  private pausedAt = 0;

  constructor(private readonly options: CheckoutRunOptions = IDLE) {
    this.set = new CheckoutTriviaSet(options.questions, options.rule);
    this.remaining = this.seconds();
  }

  private seconds(): number {
    return (this.options.speed?.minutes ?? 0) * 60;
  }

  /** Must run inside a tap, or the clock's sound stays blocked. */
  start(): void {
    this.askedAt = Date.now();
    const { speed } = this.options;
    if (!speed) return;
    this.set.add(speed.next());
    this.timer = new SegmentTimer({
      totalMinutes: speed.minutes,
      intervalMinutes: speed.minutes,
      onTick: (seconds) => {
        this.remaining = seconds;
      },
      onComplete: () => this.end(),
    });
    this.timer.unlockAudio();
    this.timer.start();
  }

  /** A tap on a key: the answer, or with an answer on screen, the right key to go on. */
  choose(option: string): void {
    if (!this.set.shown) this.keep(this.set.choose(option, this.responseMs()));
    else if (option === this.set.shown.right) this.advance();
  }

  private responseMs(): number {
    const elapsed = Date.now() - this.askedAt;
    return Math.min(MAX_RESPONSE_MS, Math.max(0, elapsed));
  }

  private keep(result: CheckoutTriviaResult | null): void {
    if (!result) return;
    const { target, answer, responseMs } = result;
    const answeredAt = new Date().toISOString();
    this.options.onAnswer({ target, answer, responseMs, answeredAt });
    this.askedAt = Date.now();
    this.scheduleAdvance();
  }

  /** Goes on by itself after a right answer, and after any answer in a speed round. */
  private scheduleAdvance(): void {
    clearTimeout(this.moveOn);
    if (!this.set.shown) return;
    const right = this.set.shown.answer === this.set.shown.right;
    if (!right && !this.options.speed) return;
    this.moveOn = setTimeout(
      () => this.advance(),
      right ? RIGHT_MS : SPEED_MISS_MS,
    );
  }

  private advance(): void {
    clearTimeout(this.moveOn);
    if (this.options.speed) this.set.add(this.options.speed.next());
    this.set.next();
    this.askedAt = Date.now();
    if (this.set.done()) this.end();
  }

  /** Rates the last answer of a set that holds it back, and ends the run. */
  finish(): void {
    this.keep(this.set.finish());
    this.end();
  }

  private end(): void {
    this.stop();
    this.options.onEnd();
  }

  togglePause(): void {
    if (!this.timer) return;
    this.paused = !this.paused;
    if (this.paused) {
      this.timer.pause();
      clearTimeout(this.moveOn);
      this.pausedAt = Date.now();
      return;
    }
    this.timer.resume();
    this.askedAt += Date.now() - this.pausedAt;
    this.scheduleAdvance();
  }

  /** Stops the clock and the feedback; nothing changes by itself any more. */
  stop(): void {
    clearTimeout(this.moveOn);
    this.timer?.stop();
    this.timer = null;
  }

  clock(): string {
    return formatSeconds(this.remaining);
  }

  /** The share of the time that is left, from 1 to 0. */
  timeLeft(): number {
    return this.remaining / (this.seconds() || 1);
  }

  verdict(): CheckoutVerdict | null {
    const { shown } = this.set;
    return shown && verdictOf(shown, !this.options.speed);
  }

  keyState(option: string): string {
    return keyState(this.set.shown, option);
  }

  /** The line under the page title. */
  label(): string {
    const { practice, speed } = this.options;
    if (speed)
      return `${speed.minutes} ${speed.minutes === 1 ? "minute" : "minutes"}`;
    const again = this.set.repeatsLeft();
    if (again) return `Once more: ${again} left`;
    const place = `${this.set.number()} of ${this.set.questions.length}`;
    return practice === "REVIEW" ? place : `Question ${place}`;
  }
}
