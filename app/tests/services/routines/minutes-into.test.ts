import { describe, it, expect } from "vitest";
import { minutesInto } from "@services/routines/minutes-into";

describe("minutesInto", () => {
  it("writes the minutes and leaves the other keys alone", () => {
    const config = { duration_type: "TARGET", difficulty: "EASY" };
    minutesInto(config, 12);
    expect(config).toEqual({
      duration_type: "MINUTES",
      duration_value: 12,
      difficulty: "EASY",
    });
  });
});
