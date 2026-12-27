import { describe, expect, it } from "vitest";
import { CheckoutTriviaSet } from "@modules/training/trivia/checkout-trivia-set.module";

const SEVENTY_FOUR = {
  target: 74,
  options: ["T14 D16", "T20 D7", "T15 D16", "T14 D18"],
};
const BOGEY = {
  target: 159,
  options: ["T20 T20 D19", "Not possible", "T20 T20 D20", "T19 T20 D20"],
};

const setOf = (...questions: (typeof BOGEY)[]) =>
  new CheckoutTriviaSet(questions);

describe("CheckoutTriviaSet", () => {
  it("rates a chosen answer and brings the next question", () => {
    const set = setOf(SEVENTY_FOUR, BOGEY);
    set.choose("T14 D16");
    expect(set.results[0]).toMatchObject({
      answer: "T14 D16",
      tier: "PREFERRED",
      preferred: "",
      misses: [],
    });
    expect([set.target(), set.options()]).toEqual([159, BOGEY.options]);
  });

  it("ignores an answer that is not on offer", () => {
    const set = setOf(SEVENTY_FOUR, BOGEY);
    set.choose("Not possible");
    expect(set.results).toEqual([]);
  });

  it.each([
    ["T20 D7", "ALTERNATE", ["Preferred", "Yours"]],
    ["T15 D16", "INCORRECT", ["Preferred"]],
  ])("explains %s as %s", (option, tier, labels) => {
    const set = setOf(SEVENTY_FOUR, BOGEY);
    set.choose(option);
    expect(set.results[0]).toMatchObject({ tier, preferred: "T14 D16" });
    expect(set.results[0].misses.map(({ label }) => label)).toEqual(labels);
  });

  it("holds the last answer until the set is finished", () => {
    const set = setOf(BOGEY);
    set.choose("T20 T20 D20");
    set.choose("Not possible");
    expect([set.lastAnswer, set.results]).toEqual(["T20 T20 D20", []]);
    set.changeAnswer();
    set.finish();
    expect(set.results).toEqual([]);
    set.choose("Not possible");
    set.finish();
    expect(set.results[0].tier).toBe("NO_FINISH");
    expect([set.target(), set.options()]).toEqual([0, []]);
  });

  it("counts answers by tier", () => {
    const set = setOf(SEVENTY_FOUR, SEVENTY_FOUR, BOGEY);
    set.choose("T20 D7");
    set.choose("T14 D18");
    set.choose("Not possible");
    set.finish();
    expect(set.countOf("PREFERRED", "NO_FINISH")).toBe(1);
    expect(set.countOf("INCORRECT")).toBe(1);
    expect(set.resultTitle()).toBe("2 of 3 correct");
  });
});
