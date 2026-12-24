import { describe, it, expect } from "vitest";
import {
  aroundTheClockValidator,
  aroundTheClockV2Validator,
  aroundTheClockV3Validator,
  aroundTheClockV5Validator,
} from "@services/rulesets/around-the-clock/around-the-clock.validator";
import type { DartFactInput } from "@routes/types";

const validConfig = {};

const hitDart: DartFactInput = {
  sequence: 1,
  intendedTargetNumber: null,
  intendedZoneKey: null,
  hitTargetNumber: 1,
  hitZoneKey: "SINGLE",
  score: 1,
  locationX: null,
  locationY: null,
};

function batchWithTurns(darts: DartFactInput[][]) {
  return {
    stages: [
      {
        clientKey: "block-1",
        stageTypeKey: "EXERCISE_BLOCK",
        parentClientKey: null,
        sequence: 1,
        turns: darts.map((turnDarts, i) => ({
          clientKey: `t${i + 1}`,
          participantRef: "p1",
          sequence: i + 1,
          totalScore: turnDarts.reduce((total, dart) => total + dart.score, 0),
          kept: false,
          completedAt: null,
          darts: turnDarts,
        })),
      },
    ],
  };
}

describe("aroundTheClockValidator.validateConfig", () => {
  it("accepts RECREATIONAL + DETAILED_DARTS with the empty config", () => {
    const result = aroundTheClockValidator.validateConfig({
      config: validConfig,
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(true);
  });

  it("rejects a capture/input mode combination the ruleset does not support", () => {
    const result = aroundTheClockValidator.validateConfig({
      config: validConfig,
      captureModeKey: "ANALYTICS",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(false);
  });

  it("rejects a config carrying an unrecognized key (the schema is .strict())", () => {
    const result = aroundTheClockValidator.validateConfig({
      config: { direction: "HIGH_TO_LOW" },
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(false);
  });
});

describe("aroundTheClockValidator.validateBatch", () => {
  it("accepts turns carrying dart rows with non-negative scores", () => {
    const result = aroundTheClockValidator.validateBatch({
      config: validConfig,
      batch: batchWithTurns([[hitDart]]),
      existingTurnCounts: {},
    });
    expect(result.valid).toBe(true);
  });

  it("accepts a 1-dart turn (a visit that closed early on a BULL hit)", () => {
    const result = aroundTheClockValidator.validateBatch({
      config: validConfig,
      batch: batchWithTurns([
        [
          {
            ...hitDart,
            hitTargetNumber: 25,
            hitZoneKey: "OUTER_BULL",
            score: 25,
          },
        ],
      ]),
      existingTurnCounts: {},
    });
    expect(result.valid).toBe(true);
  });

  it("rejects a turn with no dart rows under DETAILED_DARTS capture", () => {
    const result = aroundTheClockValidator.validateBatch({
      config: validConfig,
      batch: batchWithTurns([[]]),
      existingTurnCounts: {},
    });
    expect(result.valid).toBe(false);
  });

  it("rejects a dart with a negative score", () => {
    const result = aroundTheClockValidator.validateBatch({
      config: validConfig,
      batch: batchWithTurns([[{ ...hitDart, score: -1 }]]),
      existingTurnCounts: {},
    });
    expect(result.valid).toBe(false);
  });
});

describe("aroundTheClockValidator.validateConfig — visual board", () => {
  it("accepts ANALYTICS + VISUAL_BOARD with the empty config", () => {
    const result = aroundTheClockValidator.validateConfig({
      config: validConfig,
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    });
    expect(result.valid).toBe(true);
  });
});

describe("aroundTheClockValidator.validateBatch — visual board", () => {
  it("validates a visual-board batch through the coordinate validator", () => {
    const batch = {
      stages: [
        {
          clientKey: "block-1",
          stageTypeKey: "EXERCISE_BLOCK",
          parentClientKey: null,
          sequence: 1,
          turns: [
            {
              clientKey: "turn-1",
              participantRef: "p1",
              sequence: 1,
              totalScore: 25,
              kept: false,
              completedAt: "2026-08-15T12:00:00.000Z",
              darts: [
                {
                  sequence: 1,
                  intendedTargetNumber: null,
                  intendedZoneKey: null,
                  hitTargetNumber: 25,
                  hitZoneKey: "OUTER_BULL",
                  score: 25,
                  locationX: 0,
                  locationY: -12,
                },
              ],
            },
          ],
        },
      ],
    };

    const result = aroundTheClockValidator.validateBatch({
      config: validConfig,
      batch: batch as never,
      existingTurnCounts: {},
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    });

    expect(result.valid).toBe(true);
  });

  it("rejects a dartless turn under VISUAL_BOARD capture", () => {
    const result = aroundTheClockValidator.validateBatch({
      config: validConfig,
      batch: batchWithTurns([[]]),
      existingTurnCounts: {},
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    });
    expect(result.valid).toBe(false);
  });

  it("rejects a dart whose claimed zone disagrees with its location", () => {
    const batch = {
      stages: [
        {
          clientKey: "block-1",
          stageTypeKey: "EXERCISE_BLOCK",
          parentClientKey: null,
          sequence: 1,
          turns: [
            {
              clientKey: "turn-1",
              participantRef: "p1",
              sequence: 1,
              totalScore: 20,
              kept: false,
              completedAt: "2026-08-15T12:00:00.000Z",
              darts: [
                {
                  sequence: 1,
                  intendedTargetNumber: null,
                  intendedZoneKey: null,
                  hitTargetNumber: 20,
                  hitZoneKey: "SINGLE",
                  score: 20,
                  locationX: 0,
                  locationY: -102,
                },
              ],
            },
          ],
        },
      ],
    };

    const result = aroundTheClockValidator.validateBatch({
      config: validConfig,
      batch: batch as never,
      existingTurnCounts: {},
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    });

    expect(result.valid).toBe(false);
  });
});

describe("aroundTheClockV2Validator.validateConfig", () => {
  const v2Config = {
    path_direction: "HIGH_TO_LOW",
    odds_first: true,
    segment_rule: "ANY",
    difficulty: "HARD",
    duration_type: "MINUTES",
    duration_value: 10,
  };
  const outerSingle = { ...v2Config, segment_rule: "OUTER_SINGLE" };

  it("accepts a V2 config under RECREATIONAL + DETAILED_DARTS", () => {
    const result = aroundTheClockV2Validator.validateConfig({
      config: v2Config,
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(true);
  });

  it("rejects outer single only under RECREATIONAL + DETAILED_DARTS", () => {
    const result = aroundTheClockV2Validator.validateConfig({
      config: outerSingle,
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result).toEqual({
      valid: false,
      issues: [
        "Around the Clock outer single only requires ANALYTICS + VISUAL_BOARD capture",
      ],
    });
  });

  it("accepts outer single only under ANALYTICS + VISUAL_BOARD", () => {
    const result = aroundTheClockV2Validator.validateConfig({
      config: outerSingle,
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    });
    expect(result.valid).toBe(true);
  });

  it("rejects V1's empty config", () => {
    const result = aroundTheClockV2Validator.validateConfig({
      config: {},
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(false);
  });
});

describe("aroundTheClockV3Validator", () => {
  const v3Config = {
    path_direction: "LOW_TO_HIGH",
    odds_first: false,
    segment_rule: "ANY",
    difficulty: "EASY",
    duration_type: "UNTIMED",
    duration_value: null,
    lives: 3,
  };

  it("accepts any segment on keypad capture", () => {
    const result = aroundTheClockV3Validator.validateConfig({
      config: v3Config,
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(true);
  });

  it("refuses outer single outside VISUAL_BOARD capture", () => {
    const result = aroundTheClockV3Validator.validateConfig({
      config: { ...v3Config, segment_rule: "OUTER_SINGLE" },
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(false);
  });

  it("refuses a config without lives", () => {
    const { lives: _lives, ...rest } = v3Config;
    const result = aroundTheClockV3Validator.validateConfig({
      config: rest,
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(false);
  });
});

describe("aroundTheClockV5Validator", () => {
  const v5Config = {
    variant: "CLOCK",
    path_direction: "LOW_TO_HIGH",
    odds_first: false,
    segment_rule: "ANY",
    difficulty: "EASY",
    on_fail: "STEP_BACK",
    lives: null,
    duration_type: "UNTIMED",
    duration_value: null,
    bed_rule: null,
    course: null,
  };
  const onKeypad = (over: Record<string, unknown>) =>
    aroundTheClockV5Validator.validateConfig({
      config: { ...v5Config, ...over },
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    }).valid;

  it.each([
    [{}, true],
    [{ segment_rule: "DOUBLES" }, true],
    [{ segment_rule: "TREBLES" }, true],
    [{ variant: "CHASE_THE_DRAGON" }, true],
    [{ variant: "THREE_IN_A_BED", bed_rule: "STRICT" }, true],
    [{ segment_rule: "OUTER_SINGLE" }, false],
    [{ variant: "CAR_RALLY" }, false],
  ])("on keypad capture %j is valid: %s", (over, valid) => {
    expect(onKeypad(over)).toBe(valid);
  });
});
