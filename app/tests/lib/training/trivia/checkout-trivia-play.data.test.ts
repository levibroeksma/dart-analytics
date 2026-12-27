import { describe, expect, it } from "vitest";
import { checkoutTriviaPlay } from "@lib/training/trivia/checkout-trivia-play.data";

function playing(...questions: number[]) {
  const ctx = checkoutTriviaPlay();
  ctx.start();
  ctx.questions = questions;
  return ctx;
}

describe("checkoutTriviaPlay settings", () => {
  it("starts a set of 25 different targets", () => {
    const ctx = checkoutTriviaPlay();
    expect(ctx.phase).toBe("configure");
    ctx.start();
    expect(ctx.phase).toBe("play");
    expect(new Set(ctx.questions).size).toBe(25);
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

describe("checkoutTriviaPlay answers", () => {
  it("moves on at a valid finish and returns the ring to singles", () => {
    const ctx = playing(74, 60);
    ctx.setRing("TREBLE");
    ctx.enterNumber(14);
    expect([ctx.ring, ctx.darts]).toEqual(["SINGLE", ["T14"]]);
    expect(ctx.previewSegments().map(({ status }) => status)).toEqual([
      "value",
      "empty",
      "empty",
    ]);
    ctx.setRing("DOUBLE");
    ctx.enterNumber(16);
    expect(ctx.target()).toBe(60);
    expect(ctx.results[0]).toMatchObject({ tier: "PREFERRED", preferred: "" });
  });

  it("moves on after a third dart without a finish", () => {
    const ctx = playing(134, 60);
    for (const label of ["T20", "T20", "D8"]) ctx.enter(label);
    expect(ctx.results[0]).toMatchObject({
      answer: "T20 T20 D8",
      tier: "INCORRECT",
      preferred: "T20 T14 D16",
    });
    expect(ctx.results[0].misses.map(({ label }) => label)).toEqual([
      "Preferred",
    ]);
  });

  it("explains both routes of an alternate answer", () => {
    const ctx = playing(74, 60);
    for (const label of ["T20", "D7"]) ctx.enter(label);
    expect(ctx.results[0].misses.map(({ label }) => label)).toEqual([
      "Preferred",
      "Yours",
    ]);
  });

  it("takes back one dart at a time, within the question", () => {
    const ctx = playing(134, 60);
    ctx.enter("T20");
    ctx.enter("T14");
    ctx.back();
    expect(ctx.darts).toEqual(["T20"]);
    ctx.back();
    ctx.back();
    expect(ctx.darts).toEqual([]);
  });

  it("takes Not possible only before the first dart", () => {
    const ctx = playing(159, 60, 61);
    ctx.declareNotPossible();
    expect(ctx.results[0]).toMatchObject({
      answer: "Not possible",
      tier: "NO_FINISH",
      misses: [],
    });
    ctx.enter("20");
    ctx.declareNotPossible();
    expect(ctx.results).toHaveLength(1);
  });
});

describe("checkoutTriviaPlay end of the set", () => {
  it("holds the last answer until the results are asked for", () => {
    const ctx = playing(60);
    ctx.enter("20");
    ctx.enter("D20");
    ctx.enter("5");
    expect([ctx.confirming, ctx.results.length]).toEqual([true, 0]);
    ctx.changeAnswer();
    expect([ctx.confirming, ctx.darts]).toEqual([false, ["20"]]);
    ctx.enter("D20");
    ctx.seeResults();
    expect([ctx.phase, ctx.resultTitle()]).toEqual([
      "results",
      "1 of 1 correct",
    ]);
  });

  it("clears a changed Not possible", () => {
    const ctx = playing(60);
    ctx.declareNotPossible();
    ctx.changeAnswer();
    expect([ctx.declared, ctx.darts]).toEqual([false, []]);
  });

  it("counts tiers, opens one note at a time and returns to the settings", () => {
    const ctx = playing(159, 74, 60);
    ctx.declareNotPossible();
    for (const label of ["T20", "D7"]) ctx.enter(label);
    ctx.declareNotPossible();
    ctx.seeResults();
    expect(ctx.countOf("PREFERRED", "NO_FINISH")).toBe(1);
    expect(ctx.resultTitle()).toBe("2 of 3 correct");
    ctx.toggleNote(1);
    ctx.toggleNote(2);
    expect(ctx.openNote).toBe(2);
    ctx.toggleNote(2);
    expect(ctx.openNote).toBeNull();
    ctx.reset();
    expect(ctx.phase).toBe("configure");
  });
});
