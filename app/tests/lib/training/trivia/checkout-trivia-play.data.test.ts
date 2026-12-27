import { describe, expect, it } from "vitest";
import { checkoutTriviaPlay } from "@lib/training/trivia/checkout-trivia-play.data";

describe("checkoutTriviaPlay settings", () => {
  it("starts a set of 25 different targets", () => {
    const ctx = checkoutTriviaPlay();
    expect(ctx.phase).toBe("configure");
    ctx.start();
    expect(ctx.phase).toBe("play");
    expect(new Set(ctx.set.questions.map(({ target }) => target)).size).toBe(
      25,
    );
    expect(ctx.progressLabel()).toBe("Question 1 of 25");
  });

  it("puts settings back inside their bounds", () => {
    const ctx = checkoutTriviaPlay();
    Object.assign(ctx, { rangeMin: 1, rangeMax: 60, questionCount: 99 });
    ctx.settle();
    expect([ctx.rangeMin, ctx.rangeMax, ctx.questionCount]).toEqual([
      41, 60, 20,
    ]);
    expect(ctx.questionHint()).toBe("Between 10 and 20");
  });

  it("asks a small pool whole and does not start an empty one", () => {
    const ctx = checkoutTriviaPlay();
    Object.assign(ctx, { rangeMin: 158, rangeMax: 160 });
    expect(ctx.questionHint()).toBe("All 3 are asked");
    Object.assign(ctx, { rangeMin: 159, rangeMax: 159, finish: "TWO" });
    expect(ctx.questionHint()).toBe("No checkouts match these settings");
    ctx.start();
    expect(ctx.phase).toBe("configure");
  });
});

describe("checkoutTriviaPlay results", () => {
  it("shows the results after the last answer and returns to the settings", () => {
    const ctx = checkoutTriviaPlay();
    Object.assign(ctx, { rangeMin: 159, rangeMax: 159 });
    ctx.start();
    expect(ctx.set.options()).toHaveLength(4);
    ctx.set.choose("Not possible");
    ctx.seeResults();
    expect([ctx.phase, ctx.set.resultTitle()]).toEqual([
      "results",
      "1 of 1 correct",
    ]);
    ctx.reset();
    expect(ctx.phase).toBe("configure");
  });

  it("opens one note at a time", () => {
    const ctx = checkoutTriviaPlay();
    ctx.toggleNote(1);
    ctx.toggleNote(2);
    expect(ctx.openNote).toBe(2);
    ctx.toggleNote(2);
    expect(ctx.openNote).toBeNull();
  });
});
