import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CheckoutRun } from "@modules/training/trivia/checkout-run.module";

const QUESTION = { target: 74, options: ["T14 D16", "T20 D7", "T15 D16"] };

function run() {
  const [onAnswer, onEnd] = [vi.fn(), vi.fn()];
  const game = new CheckoutRun({
    practice: "QUIZ",
    questions: [QUESTION],
    rule: { atOnce: true },
    onAnswer,
    onEnd,
  });
  game.start();
  return { game, onAnswer, onEnd };
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-28T10:00:00Z") });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("CheckoutRun", () => {
  it("is idle without options", () => {
    const idle = new CheckoutRun();
    idle.togglePause();
    expect([idle.set.target(), idle.paused, idle.timeLeft()]).toEqual([
      0,
      false,
      0,
    ]);
  });

  it("reports the answer with its time, capped at ten minutes", () => {
    const { game, onAnswer } = run();
    vi.advanceTimersByTime(700_000);
    game.choose("T15 D16");
    expect(onAnswer).toHaveBeenCalledWith({
      target: 74,
      answer: "T15 D16",
      responseMs: 600_000,
      answeredAt: "2026-12-28T10:11:40.000Z",
    });
  });

  it("ends once, after the last answer has shown", () => {
    const { game, onEnd } = run();
    game.choose("T14 D16");
    expect(onEnd).not.toHaveBeenCalled();
    vi.advanceTimersByTime(5000);
    expect(onEnd).toHaveBeenCalledOnce();
  });

  it("does not go on after stop()", () => {
    const { game, onEnd } = run();
    game.choose("T14 D16");
    game.stop();
    vi.advanceTimersByTime(5000);
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("holds the last answer of a quiz without feedback until finish()", () => {
    const onEnd = vi.fn();
    const quiz = new CheckoutRun({
      practice: "QUIZ",
      questions: [QUESTION],
      rule: {},
      onAnswer: vi.fn(),
      onEnd,
    });
    quiz.start();
    quiz.choose("T14 D16");
    expect([quiz.verdict(), onEnd.mock.calls.length]).toEqual([null, 0]);
    expect(quiz.keyState("T14 D16")).toBe("");
    quiz.finish();
    expect([quiz.set.results.length, onEnd.mock.calls.length]).toEqual([1, 1]);
  });

  it("counts a speed round down", () => {
    const speed = new CheckoutRun({
      practice: "SPEED",
      questions: [],
      rule: { atOnce: true },
      speed: { minutes: 2, next: () => QUESTION },
      onAnswer: vi.fn(),
      onEnd: vi.fn(),
    });
    expect([speed.clock(), speed.timeLeft()]).toEqual(["02:00", 1]);
    expect(speed.label()).toBe("2 minutes");
  });
});
