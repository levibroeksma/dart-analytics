import { describe, it, expect } from "vitest";
import { clampToBounds } from "@lib/game/duration-clamp";
import {
  TIMED_RUN_DEFAULT_MINUTES,
  timedRunMinuteBounds,
  clampTimedRunMinutes,
} from "@lib/game/timed-run-duration";

describe("timedRunMinuteBounds", () => {
  it("gives a 3-30 minute range", () => {
    expect(timedRunMinuteBounds()).toEqual({ min: 3, max: 30 });
  });
});

describe("clampTimedRunMinutes", () => {
  it("clamps below the min", () => {
    expect(clampTimedRunMinutes(2)).toEqual({ value: 3, clamped: true });
  });

  it("clamps above the max", () => {
    expect(clampTimedRunMinutes(31)).toEqual({
      value: 30,
      clamped: true,
    });
  });

  it("floors a fraction", () => {
    expect(clampTimedRunMinutes(12.7)).toEqual({
      value: 12,
      clamped: true,
    });
  });

  it("maps a non-number to the min", () => {
    expect(clampTimedRunMinutes("x")).toEqual({
      value: 3,
      clamped: true,
    });
  });

  it("passes an in-range integer through", () => {
    expect(clampTimedRunMinutes(10)).toEqual({
      value: 10,
      clamped: false,
    });
  });
});

describe("ATC default minutes export", () => {
  it("is 10 and inside the duration bounds", () => {
    const { min, max } = timedRunMinuteBounds();
    expect(TIMED_RUN_DEFAULT_MINUTES).toBe(10);
    expect(TIMED_RUN_DEFAULT_MINUTES).toBeGreaterThanOrEqual(min);
    expect(TIMED_RUN_DEFAULT_MINUTES).toBeLessThanOrEqual(max);
  });
});

describe("clampTimedRunMinutes delegation", () => {
  it.each([2, 5.7, 31, Number.NaN, "x"])(
    "matches clampToBounds for %s",
    (v) => {
      expect(clampTimedRunMinutes(v)).toEqual(
        clampToBounds(timedRunMinuteBounds(), v),
      );
    },
  );
});
