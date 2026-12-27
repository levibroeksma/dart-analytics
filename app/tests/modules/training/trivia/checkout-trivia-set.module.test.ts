import { describe, expect, it } from "vitest";
import { CheckoutTriviaSet } from "@modules/training/trivia/checkout-trivia-set.module";

const answering = (...questions: number[]) => new CheckoutTriviaSet(questions);

describe("CheckoutTriviaSet answers", () => {
  it("moves on at a valid finish and returns the ring to singles", () => {
    const set = answering(74, 60);
    set.setRing("TREBLE");
    set.enterNumber(14);
    expect([set.ring, set.darts]).toEqual(["SINGLE", ["T14"]]);
    expect(set.previewSegments().map(({ status }) => status)).toEqual([
      "value",
      "empty",
      "empty",
    ]);
    set.setRing("DOUBLE");
    set.enterNumber(16);
    expect(set.target()).toBe(60);
    expect(set.results[0]).toMatchObject({ tier: "PREFERRED", preferred: "" });
  });

  it("moves on after a third dart without a finish", () => {
    const set = answering(134, 60);
    for (const label of ["T20", "T20", "D8"]) set.enter(label);
    expect(set.results[0]).toMatchObject({
      answer: "T20 T20 D8",
      tier: "INCORRECT",
      preferred: "T20 T14 D16",
    });
    expect(set.results[0].misses.map(({ label }) => label)).toEqual([
      "Preferred",
    ]);
  });

  it("explains both routes of an alternate answer", () => {
    const set = answering(74, 60);
    for (const label of ["T20", "D7"]) set.enter(label);
    expect(set.results[0].misses.map(({ label }) => label)).toEqual([
      "Preferred",
      "Yours",
    ]);
  });

  it("takes back one dart at a time, within the question", () => {
    const set = answering(134, 60);
    set.enter("T20");
    set.enter("T14");
    set.back();
    expect(set.darts).toEqual(["T20"]);
    set.back();
    set.back();
    expect(set.darts).toEqual([]);
  });

  it("takes Not possible only before the first dart", () => {
    const set = answering(159, 60, 61);
    set.declareNotPossible();
    expect(set.results[0]).toMatchObject({
      answer: "Not possible",
      tier: "NO_FINISH",
      misses: [],
    });
    set.enter("20");
    set.declareNotPossible();
    expect(set.results).toHaveLength(1);
  });
});

describe("CheckoutTriviaSet end", () => {
  it("holds the last answer until the results are asked for", () => {
    const set = answering(60);
    set.enter("20");
    set.enter("D20");
    set.enter("5");
    expect([set.confirming, set.results.length]).toEqual([true, 0]);
    set.changeAnswer();
    expect([set.confirming, set.darts]).toEqual([false, ["20"]]);
    set.enter("D20");
    set.finish();
    expect(set.results.map(({ tier }) => tier)).toEqual(["PREFERRED"]);
    set.enter("20");
    expect(set.darts).toEqual([]);
  });

  it("clears a changed Not possible", () => {
    const set = answering(60);
    set.declareNotPossible();
    set.changeAnswer();
    expect([set.declared, set.darts]).toEqual([false, []]);
  });

  it("counts answers by tier", () => {
    const set = answering(159, 74, 60);
    set.declareNotPossible();
    for (const label of ["T20", "D7"]) set.enter(label);
    set.declareNotPossible();
    set.finish();
    expect(set.countOf("PREFERRED", "NO_FINISH")).toBe(1);
    expect(set.countOf("INCORRECT")).toBe(1);
  });
});
