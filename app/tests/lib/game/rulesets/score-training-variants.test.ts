import { describe, expect, it } from "vitest";
import {
  countsAsScoring,
  SCORING_STATISTICS_VARIANTS,
  isBoardOnlyVariant,
  isTimedVariant,
  variantModePair,
  variantVisits,
} from "@lib/game/rulesets/score-training-variants";

describe("isBoardOnlyVariant", () => {
  it.each([
    ["STANDARD", false],
    ["BIG_BULL", true],
    ["MULTIPLE_COUNT_UP", true],
    ["EAGLES_EYE", true],
    ["STREAK", false],
    ["UP_DOWN", false],
  ] as const)("%s → %s", (variant, expected) => {
    expect(isBoardOnlyVariant(variant)).toBe(expected);
  });
});

describe("the variant's play conditions", () => {
  it.each([
    ["STANDARD", true, undefined],
    ["BIG_BULL", true, undefined],
    ["MULTIPLE_COUNT_UP", true, undefined],
    ["EAGLES_EYE", false, 8],
    ["STREAK", false, 20],
    ["UP_DOWN", false, undefined],
  ] as const)("%s → timed %s, visits %s", (variant, timed, visits) => {
    expect(isTimedVariant(variant)).toBe(timed);
    expect(variantVisits(variant)).toBe(visits);
  });

  it("names the visual board for a board-only variant and nothing else", () => {
    expect(variantModePair("EAGLES_EYE")).toEqual({
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    });
    expect(variantModePair("STREAK")).toBeUndefined();
  });
});

describe("countsAsScoring", () => {
  it("counts Standard and Streak only", () => {
    expect(SCORING_STATISTICS_VARIANTS).toEqual(["STANDARD", "STREAK"]);
    expect(countsAsScoring({ variant: "STREAK" })).toBe(true);
    for (const variant of [
      "BIG_BULL",
      "MULTIPLE_COUNT_UP",
      "EAGLES_EYE",
      "UP_DOWN",
    ])
      expect(countsAsScoring({ variant })).toBe(false);
  });

  it("counts a V1 session, whose snapshot names no variant", () => {
    expect(countsAsScoring({ duration_value: 10 })).toBe(true);
    expect(countsAsScoring(null)).toBe(true);
  });
});
