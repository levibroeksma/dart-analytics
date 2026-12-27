import { describe, expect, it } from "vitest";
import { missNotes } from "@lib/training/trivia/checkout-trivia-miss";

describe("missNotes", () => {
  it.each([
    [
      74,
      ["T14", "D16"],
      ["Single 14 leaves 60, 20 D20.", "Single 16 leaves 16, D8."],
    ],
    [
      74,
      ["T20", "D7"],
      ["Single 20 leaves 54, 14 D20.", "Single 7 leaves 7, no double."],
    ],
    [
      170,
      ["T20", "T20", "BULL"],
      [
        "Single 20 leaves 150, no finish this visit.",
        "Single 25 leaves 25, no double.",
      ],
    ],
    [60, ["20", "D20"], ["Single 20 leaves 20, D10."]],
    [50, ["BULL"], ["Single 25 leaves 25, no double."]],
  ])("explains %i by %j", (target, route, lines) => {
    expect(missNotes(target, route)).toEqual(lines);
  });
});
