import { describe, expect, it } from "vitest";
import { checkoutSheet } from "@lib/training/trivia/checkout-results";
import type { CheckoutTriviaResult } from "@lib/types";

const answer = (
  target: number,
  tier: CheckoutTriviaResult["tier"],
  responseMs = 1000,
): CheckoutTriviaResult => ({
  target,
  answer: "T20 D7",
  tier,
  responseMs,
  right: "T14 D16",
  preferred: "",
  misses: [{ label: "Preferred", lines: [] }],
});

const RESULTS = [
  answer(74, "PREFERRED", 4000),
  answer(80, "INCORRECT", 2000),
  answer(159, "NO_FINISH"),
  answer(81, "ALTERNATE", 3000),
];

const SAME = { before: {}, after: {}, today: "2026-12-28" };
const quizSheet = (results: CheckoutTriviaResult[]) =>
  checkoutSheet({ practice: "QUIZ" }, results, SAME);
const speedSheet = (results: CheckoutTriviaResult[], minutes: number) => {
  const next = () => ({ target: 0, options: [] });
  const speed = { minutes, next };
  return checkoutSheet({ practice: "SPEED", speed }, results, SAME);
};

describe("a quiz's sheet", () => {
  it("counts per tier and keeps the order and the notes", () => {
    const sheet = quizSheet(RESULTS);
    expect([sheet.score, sheet.of]).toEqual(["3 of 4", "correct"]);
    expect(sheet.facts.map(({ value }) => value)).toEqual([2, 1, 1]);
    expect(sheet.bar.map(([size]) => size)).toEqual([2, 1, 1]);
    expect(sheet.rows).toEqual(RESULTS);
  });

  it("leaves an empty part out of the bar", () => {
    expect(quizSheet([RESULTS[0]]).bar).toEqual([[1, "bg-accent"]]);
  });
});

describe("a speed round's sheet", () => {
  it("puts missed answers first, then the slowest", () => {
    const sheet = speedSheet(RESULTS, 1);
    expect(sheet.rows.map(({ target, side }) => [target, side])).toEqual([
      [80, "2.0 s"],
      [74, "4.0 s"],
      [81, "3.0 s"],
      [159, "1.0 s"],
    ]);
    expect(sheet.rows.map(({ slow }) => slow)).toEqual([
      false,
      true,
      false,
      false,
    ]);
  });

  it("gives the score, the quick ones and the average", () => {
    const sheet = speedSheet(RESULTS, 1);
    expect([sheet.score, sheet.of]).toEqual(["3", "right in 1 minute"]);
    expect(sheet.facts.map(({ value }) => value)).toEqual([1, 2, "2.5 s"]);
  });

  it("holds up without a single answer", () => {
    const sheet = speedSheet([], 2);
    expect([sheet.score, sheet.of]).toEqual(["0", "right in 2 minutes"]);
    expect(sheet.facts[2].value).toBe("–");
  });
});

describe("a review's sheet", () => {
  it("shows the change per state and when each checkout comes back", () => {
    const first = "2026-12-01";
    const before = {
      74: { gap: 7, due: "2026-12-28", missed: false, first },
      81: { gap: 1, due: "2026-12-28", missed: true, first },
      90: { gap: 1, due: "2026-12-29", missed: true, first },
    };
    const after = {
      ...before,
      74: { gap: 14, due: "2027-01-11", missed: false, first },
      81: { gap: 3, due: "2026-12-31", missed: false, first },
    };
    const results = [RESULTS[0], answer(90, "INCORRECT"), RESULTS[3]];
    const sheet = checkoutSheet({ practice: "REVIEW" }, results, {
      ...SAME,
      before,
      after,
    });
    expect([sheet.score, sheet.of]).toEqual(["2 of 3", "known at once"]);
    expect(sheet.facts.map(({ value, change }) => [value, change])).toEqual([
      [1, "+1"],
      [1, ""],
      [1, "−1"],
    ]);
    expect(sheet.rows.map(({ side }) => side)).toEqual([
      "Tomorrow",
      "In 3 days",
      "In 14 days",
    ]);
  });
});
