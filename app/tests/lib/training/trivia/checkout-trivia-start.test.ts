import { describe, expect, it } from "vitest";
import { quizRun, reviewRun } from "@lib/training/trivia/checkout-trivia-start";

const settings = {
  finish: "ALL" as const,
  rangeMin: 41,
  rangeMax: 60,
  practice: "QUIZ",
  answers: "AT_ONCE" as const,
  minutes: "2",
  questionCount: 10,
};

describe("quizRun", () => {
  it("draws the asked number of different checkouts from the range", () => {
    const run = quizRun(settings)!;
    const targets = run.questions.map((question) => question.target);
    expect(run.practice).toBe("QUIZ");
    expect(new Set(targets).size).toBe(10);
    expect(Math.min(...targets)).toBeGreaterThanOrEqual(41);
    expect(Math.max(...targets)).toBeLessThanOrEqual(60);
  });

  it("shows the answer right away or at the end", () => {
    expect(quizRun(settings)!.rule).toEqual({ atOnce: true });
    expect(quizRun({ ...settings, answers: "AT_END" })!.rule).toEqual({
      atOnce: false,
    });
  });

  it("asks every checkout of the range once before a speed round starts over", () => {
    const run = quizRun({ ...settings, practice: "SPEED" })!;
    const round = () =>
      Array.from({ length: 20 }, () => run.speed!.next().target).sort(
        (a, b) => a - b,
      );
    const range = Array.from({ length: 20 }, (_, i) => 41 + i);
    expect(run.speed!.minutes).toBe(2);
    expect(round()).toEqual(range);
    expect(round()).toEqual(range);
  });

  it("is null when the settings leave no checkout", () => {
    expect(
      quizRun({ ...settings, finish: "TWO", rangeMin: 165, rangeMax: 170 }),
    ).toBeNull();
  });
});

describe("reviewRun", () => {
  it("asks the targets in order and repeats a missed one", () => {
    const run = reviewRun([170, 41]);
    expect(run.questions.map((question) => question.target)).toEqual([170, 41]);
    expect(run.rule).toEqual({ atOnce: true, repeatMissed: true });
  });
});
