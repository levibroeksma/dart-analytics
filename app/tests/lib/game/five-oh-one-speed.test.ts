import { describe, expect, it } from "vitest";
import {
  clampSpeedMinutes,
  SPEED_MINUTES_MAX,
  SPEED_MINUTES_MIN,
} from "@lib/game/five-oh-one-speed";

describe("clampSpeedMinutes", () => {
  it("keeps both bounds as they are", () => {
    expect(clampSpeedMinutes(SPEED_MINUTES_MIN)).toEqual({
      value: 3,
      clamped: false,
    });
    expect(clampSpeedMinutes(SPEED_MINUTES_MAX)).toEqual({
      value: 30,
      clamped: false,
    });
  });

  it("pulls a value outside the bounds back to the nearest one", () => {
    expect(clampSpeedMinutes(2)).toEqual({ value: 3, clamped: true });
    expect(clampSpeedMinutes(31)).toEqual({ value: 30, clamped: true });
  });

  it("gives the minimum for a blank field", () => {
    expect(clampSpeedMinutes("").value).toBe(3);
  });
});
