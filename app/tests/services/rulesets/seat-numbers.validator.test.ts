import { describe, it, expect } from "vitest";
import { z } from "zod";
import { createSeatNumbersValidator } from "@services/rulesets/seat-numbers.validator";

const validator = createSeatNumbersValidator({
  label: "Pick",
  configSchema: z
    .object({ seat_numbers: z.array(z.number()).default([]) })
    .strict(),
  dartlessIssue: (clientKey) => `turn ${clientKey} needs darts`,
});

const keypad = (seat_numbers: number[]) =>
  validator.validateConfig({
    config: { seat_numbers },
    captureModeKey: "RECREATIONAL",
    inputModeKey: "DETAILED_DARTS",
  });

describe("createSeatNumbersValidator", () => {
  it("passes two distinct numbers through", () => {
    expect(keypad([3, 4])).toEqual({
      valid: true,
      config: { seat_numbers: [3, 4] },
    });
  });

  it("names the game when the count is not two, and rejects duplicates", () => {
    expect(keypad([3])).toEqual({
      valid: false,
      issues: ["Pick needs one number per seat (2)"],
    });
    expect(keypad([3, 3])).toEqual({
      valid: false,
      issues: ["Seat numbers must differ"],
    });
  });

  it("keeps the three-dart mode check ahead of the seat rule", () => {
    expect(
      validator.validateConfig({
        config: { seat_numbers: [3] },
        captureModeKey: "RECREATIONAL",
        inputModeKey: "QUICK_SCORE",
      }).valid,
    ).toBe(false);
  });
});
