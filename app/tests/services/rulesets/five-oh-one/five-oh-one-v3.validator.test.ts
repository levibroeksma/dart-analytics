import { describe, expect, it } from "vitest";
import { fiveOhOneV3Validator } from "@services/rulesets/five-oh-one/five-oh-one.validator";
import { getRulesetValidator } from "@services/rulesets/registry";
import type { DartFactInput } from "@routes/types";

const config = {
  starting_score: 501,
  check_in: "DOUBLE_IN",
  check_out: "MASTER_OUT",
  max_darts_per_turn: 3,
  max_visit_score: 180,
  duration_type: "MATCH",
  duration_value: null,
  legs: { mode: "FIRST_TO", count: 1 },
  sets: null,
  win_by_two: null,
};

const dart = (
  sequence: number,
  score: number,
  hitZoneKey: string,
  locationY: number,
) =>
  ({
    sequence,
    score,
    hitZoneKey,
    hitTargetNumber: 20,
    intendedTargetNumber: null,
    intendedZoneKey: null,
    locationX: 0,
    locationY,
  }) as unknown as DartFactInput;

/** Single 20, double 20, treble 20: 120 on the board, 100 from the double on, 60 from the treble on. */
const DARTS = [
  dart(1, 20, "OUTER_SINGLE", -130),
  dart(2, 40, "DOUBLE", -166),
  dart(3, 60, "TREBLE", -102),
];

function verdict(checkIn: string, totalScore: number, darts = DARTS) {
  return fiveOhOneV3Validator.validateBatch({
    config: { ...config, check_in: checkIn },
    captureModeKey: "ANALYTICS",
    inputModeKey: "VISUAL_BOARD",
    batch: {
      stages: [
        {
          clientKey: "leg-1",
          stageTypeKey: "LEG",
          parentClientKey: null,
          sequence: 1,
          turns: [
            {
              clientKey: "t1",
              participantRef: "p1",
              sequence: 1,
              totalScore,
              kept: false,
              completedAt: "2026-12-24T10:00:00.000Z",
              darts,
            },
          ],
        },
      ],
    },
  } as never).valid;
}

describe("fiveOhOneV3Validator", () => {
  it("is registered", () => {
    expect(getRulesetValidator("501_V3")).toBe(fiveOhOneV3Validator);
  });

  it.each([
    ["RECREATIONAL", "QUICK_SCORE", true],
    ["ANALYTICS", "VISUAL_BOARD", true],
    ["RECREATIONAL", "DETAILED_DARTS", false],
  ])("answers %s + %s with %s", (captureModeKey, inputModeKey, valid) => {
    expect(
      fiveOhOneV3Validator.validateConfig({
        config,
        captureModeKey,
        inputModeKey,
      }).valid,
    ).toBe(valid);
  });

  it.each([
    ["DOUBLE_IN", 120, true],
    ["DOUBLE_IN", 100, true],
    ["DOUBLE_IN", 0, true],
    ["DOUBLE_IN", 60, false],
    ["DOUBLE_IN", 99, false],
    ["STRAIGHT_IN", 120, true],
    ["STRAIGHT_IN", 100, false],
  ])("under %s judges a total of %i as %s", (checkIn, total, valid) => {
    expect(verdict(checkIn, total)).toBe(valid);
  });
});
