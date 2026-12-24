import { describe, it, expect } from "vitest";
import {
  MARKS_DEFAULT_MINUTES,
  marksDurationBounds,
  marksMinutesOf,
} from "@lib/game/marks-duration";

describe("marksDurationBounds", () => {
  it("gives a 3-30 minute range around the default", () => {
    expect(marksDurationBounds()).toEqual({ min: 3, max: 30 });
    expect(MARKS_DEFAULT_MINUTES).toBe(10);
  });
});

describe("marksMinutesOf", () => {
  it.each([
    [null, 10],
    ["", 10],
    [2, 3],
    [31, 30],
    ["12", 12],
    [12.7, 12],
    ["x", 3],
  ])("reads %o as %i", (value, minutes) => {
    expect(marksMinutesOf(value)).toBe(minutes);
  });
});
