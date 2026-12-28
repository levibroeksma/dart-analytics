import { describe, expect, it } from "vitest";
import {
  addDays,
  advanceProgress,
  daysUntil,
  dayOf,
  foldAnswers,
  stateOf,
} from "@lib/training/trivia/checkout-progress";
import type { CheckoutProgress } from "@lib/types";

const TODAY = "2026-12-28";
const RIGHT = { target: 134, answer: "T20 T14 D16", responseMs: 1500 };
const SLOW = { ...RIGHT, responseMs: 3001 };
const WRONG = { ...RIGHT, answer: "T20 T18 D13" };
const OTHER = { target: 74, answer: "T16 D13", responseMs: 1500 };

const at = (gap: number, due = TODAY, missed = false): CheckoutProgress => ({
  gap,
  due,
  missed,
  first: "2026-12-01",
});

describe("days", () => {
  it("reads an instant as the calendar day of a time zone", () => {
    const instant = new Date("2026-12-27T23:30:00Z");
    expect(dayOf(instant, "Europe/Amsterdam")).toBe(TODAY);
    expect(dayOf(instant, "America/New_York")).toBe("2026-12-27");
  });

  it("counts over month ends and clock changes", () => {
    expect(addDays("2026-12-28", 7)).toBe("2027-01-04");
    expect(addDays("2027-03-27", 2)).toBe("2027-03-29");
    expect(daysUntil("2027-03-27", "2027-03-29")).toBe(2);
  });
});

describe("advanceProgress", () => {
  it.each([
    [1, 3],
    [3, 7],
    [7, 14],
    [14, 30],
    [30, 30],
  ])("takes a quick right answer from %i to %i days", (gap, next) => {
    expect(advanceProgress(at(gap), RIGHT, TODAY)).toMatchObject({
      gap: next,
      due: addDays(TODAY, next),
      missed: false,
    });
  });

  it("brings a missed checkout back the next day", () => {
    const missed = advanceProgress(at(14), WRONG, TODAY);
    expect(missed).toEqual(at(1, "2026-12-29", true));
  });

  it.each([
    ["a slow answer", SLOW],
    ["another finish", OTHER],
  ])("keeps the gap after %s", (_name, fact) => {
    expect(advanceProgress(at(7), fact, TODAY)).toMatchObject({
      gap: 7,
      due: "2027-01-04",
    });
    expect(advanceProgress(undefined, fact, TODAY).gap).toBe(1);
  });

  it("changes nothing for a right answer before its day", () => {
    const early = at(1, "2026-12-29", true);
    expect(advanceProgress(early, RIGHT, TODAY)).toBe(early);
  });

  it("starts a new checkout at three days", () => {
    expect(advanceProgress(undefined, RIGHT, TODAY)).toEqual({
      gap: 3,
      due: "2026-12-31",
      missed: false,
      first: TODAY,
    });
  });
});

describe("foldAnswers", () => {
  it("folds each target by the day of the time zone", () => {
    const answers = [
      { ...WRONG, answeredAt: "2026-12-26T23:30:00.000Z" },
      { ...RIGHT, answeredAt: "2026-12-28T08:00:00.000Z" },
      { ...OTHER, answeredAt: "2026-12-28T08:00:05.000Z" },
    ];
    const progress = foldAnswers(answers, "Europe/Amsterdam");
    expect(progress[134]).toEqual({
      gap: 3,
      due: "2026-12-31",
      missed: false,
      first: "2026-12-27",
    });
    expect(progress[74].gap).toBe(1);
  });
});

describe("stateOf", () => {
  it.each([
    [undefined, "NEW"],
    [at(1, TODAY, true), "WEAK"],
    [at(7), "LEARNING"],
    [at(14), "KNOWN"],
  ])("reads %j as %s", (progress, state) => {
    expect(stateOf(progress)).toBe(state);
  });
});
