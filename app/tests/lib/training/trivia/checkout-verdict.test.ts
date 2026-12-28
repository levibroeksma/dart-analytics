import { describe, expect, it } from "vitest";
import { CheckoutTriviaSet } from "@modules/training/trivia/checkout-trivia-set.module";
import { keyState, verdictOf } from "@lib/training/trivia/checkout-verdict";
import type { CheckoutTriviaResult } from "@lib/types";

function rated(target: number, answer: string): CheckoutTriviaResult {
  const set = new CheckoutTriviaSet([{ target, options: [answer] }], {
    atOnce: true,
  });
  return set.choose(answer)!;
}

describe("verdictOf", () => {
  it("only says Right after the chart's route or a bogey", () => {
    for (const result of [rated(74, "T14 D16"), rated(159, "Not possible")])
      expect(verdictOf(result, true)).toMatchObject({
        title: "Right",
        line: "",
        next: "",
      });
  });

  it("says what a wrong route adds up to and what a miss leaves", () => {
    expect(verdictOf(rated(134, "T20 T18 D13"), true)).toEqual({
      tier: "INCORRECT",
      title: "T20 T18 D13 is 140",
      line: "If you miss: single 20 leaves 114, no finish this visit.",
      next: "Tap the blue route to go on",
    });
  });

  it("names another finish and has no tap line in a speed round", () => {
    expect(verdictOf(rated(74, "T20 D7"), false)).toMatchObject({
      title: "Also finishes, but is not preferred",
      next: "",
    });
  });

  it("explains a bogey and a finish called not possible", () => {
    expect(verdictOf(rated(159, "T20 T20 D20"), true)).toMatchObject({
      line: "No three darts finish 159.",
      next: "Tap the blue answer to go on",
    });
    expect(verdictOf(rated(170, "Not possible"), true).title).toBe(
      "170 can be finished",
    );
  });
});

describe("keyState", () => {
  it("marks the right key, the player's own and the rest", () => {
    const wrong = rated(74, "T15 D16");
    expect(keyState(null, "T14 D16")).toBe("");
    expect(keyState(wrong, "T14 D16")).toBe("RIGHT");
    expect(keyState(wrong, "T15 D16")).toBe("WRONG");
    expect(keyState(wrong, "T14 D18")).toBe("REST");
    expect(keyState(rated(74, "T20 D7"), "T20 D7")).toBe("ALTERNATE");
  });
});
