import { describe, expect, it } from "vitest";
import {
  BULL_500_DEFAULT_MINUTES,
  bull500DurationBounds,
  bull500Minutes,
} from "@lib/game/bull-500-duration";

describe("bull500DurationBounds", () => {
  it("gives the routine step's 3-30 minute range", () => {
    expect(bull500DurationBounds()).toEqual({ min: 3, max: 30 });
  });
});

describe("bull500Minutes", () => {
  it.each([
    [null, BULL_500_DEFAULT_MINUTES],
    ["", BULL_500_DEFAULT_MINUTES],
    [2, 3],
    [31, 30],
    [12.7, 12],
    [10, 10],
  ])("reads %s as %s minutes", (typed, minutes) => {
    expect(bull500Minutes(typed)).toBe(minutes);
  });
});
