import { describe, expect, it } from "vitest";
import {
  CheckoutReviewResponse,
  MAX_CHECKOUT_ANSWERS,
  SaveCheckoutAnswersRequest,
} from "@pages/api/checkout-answers/types";

const answer = {
  target: 170,
  answer: "T20 T20 Bull",
  responseMs: 1200,
  answeredAt: "2026-12-28T10:00:00.000Z",
};
const accepts = (answers: unknown[]) =>
  SaveCheckoutAnswersRequest.safeParse({ answers }).success;

describe("SaveCheckoutAnswersRequest", () => {
  it.each([
    { target: 41 },
    { target: 170 },
    { responseMs: 0 },
    { responseMs: 600_000 },
    { answer: "x".repeat(20) },
  ])("accepts the bound %o", (change) => {
    expect(accepts([{ ...answer, ...change }])).toBe(true);
  });

  it.each([
    { target: 40 },
    { target: 171 },
    { responseMs: -1 },
    { responseMs: 600_001 },
    { answer: "" },
    { answer: "x".repeat(21) },
    { answeredAt: "yesterday" },
  ])("rejects %o", (change) => {
    expect(accepts([{ ...answer, ...change }])).toBe(false);
  });

  it("takes one to the maximum number of answers", () => {
    const many = (length: number) => Array.from({ length }, () => answer);
    expect(accepts([])).toBe(false);
    expect(accepts(many(MAX_CHECKOUT_ANSWERS))).toBe(true);
    expect(accepts(many(MAX_CHECKOUT_ANSWERS + 1))).toBe(false);
  });
});

describe("CheckoutReviewResponse", () => {
  it("accepts where a checkout stands", () => {
    const items = [
      {
        target: 170,
        gap: 3,
        due: "2026-12-31",
        missed: false,
        first: "2026-12-28",
      },
    ];
    expect(CheckoutReviewResponse.parse({ items })).toEqual({ items });
  });
});
