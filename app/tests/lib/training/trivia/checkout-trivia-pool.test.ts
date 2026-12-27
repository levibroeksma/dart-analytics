import { describe, expect, it } from "vitest";
import { checkoutPathFor } from "@modules/game/checkout-path.module";
import {
  buildCheckoutTriviaPool,
  clampQuestionCount,
  clampRange,
  drawQuestions,
  questionHint,
} from "@lib/training/trivia/checkout-trivia-pool";

const full = { finish: "ALL", rangeMin: 41, rangeMax: 170 } as const;

describe("buildCheckoutTriviaPool", () => {
  it("splits 41-170 into two-dart, three-dart and bogey targets", () => {
    const all = buildCheckoutTriviaPool(full);
    expect(all).toHaveLength(130);
    expect(buildCheckoutTriviaPool({ ...full, finish: "TWO" })).toHaveLength(
      59,
    );
    expect(buildCheckoutTriviaPool({ ...full, finish: "THREE" })).toHaveLength(
      64,
    );
    expect(all.filter((target) => !checkoutPathFor(target))).toEqual([
      159, 162, 163, 165, 166, 168, 169,
    ]);
  });

  it("keeps the bogeys inside a range", () => {
    expect(
      buildCheckoutTriviaPool({ ...full, rangeMin: 158, rangeMax: 160 }),
    ).toEqual([158, 159, 160]);
  });
});

describe("clampRange", () => {
  it.each([
    [2, 500, [41, 170]],
    [120, 80, [80, 120]],
    [NaN, 60, [41, 60]],
  ])("reads %s to %s as %s", (rangeMin, rangeMax, expected) => {
    expect(clampRange({ rangeMin, rangeMax })).toEqual(expected);
  });
});

describe("clampQuestionCount", () => {
  it.each([
    [3, 130, 10],
    [500, 130, 130],
    [25, 6, 6],
    [NaN, 40, 40],
  ])("reads %s of a pool of %s as %s", (count, size, expected) => {
    expect(clampQuestionCount(count, size)).toBe(expected);
  });
});

describe("drawQuestions", () => {
  it("draws targets of the pool, none twice", () => {
    const pool = buildCheckoutTriviaPool(full);
    const drawn = drawQuestions(pool, 40);
    expect(new Set(drawn).size).toBe(40);
    expect(drawn.every((target) => pool.includes(target))).toBe(true);
  });
});

describe("questionHint", () => {
  it.each([
    [0, "No checkouts match these settings"],
    [10, "All 10 are asked"],
    [59, "Between 10 and 59"],
  ])("describes a pool of %i", (size, hint) => {
    expect(questionHint(size)).toBe(hint);
  });
});
