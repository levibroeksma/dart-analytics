import { describe, it, expect } from "vitest";
import {
  oneTwentyOneValidator,
  oneTwentyOneV2Validator,
  oneTwentyOneV3Validator,
} from "@services/rulesets/one-twenty-one/one-twenty-one.validator";
import type { DartFactInput } from "@routes/types";

function batchWithTurns(totalScores: number[]) {
  return {
    stages: [
      {
        clientKey: "round-1",
        stageTypeKey: "ROUND",
        parentClientKey: null,
        sequence: 1,
        turns: totalScores.map((totalScore, i) => ({
          clientKey: `t${i + 1}`,
          participantRef: "p1",
          sequence: i + 1,
          totalScore,
          kept: false,
          completedAt: "2026-08-14T10:00:00.000Z",
          darts: [] as DartFactInput[],
        })),
      },
    ],
  };
}

describe("oneTwentyOneValidator.validateConfig", () => {
  it("accepts RECREATIONAL + QUICK_SCORE with the empty config", () => {
    const result = oneTwentyOneValidator.validateConfig({
      config: {},
      captureModeKey: "RECREATIONAL",
      inputModeKey: "QUICK_SCORE",
    });
    expect(result.valid).toBe(true);
  });

  it("rejects a capture/input mode combination the ruleset does not support", () => {
    const result = oneTwentyOneValidator.validateConfig({
      config: {},
      captureModeKey: "ANALYTICS",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(false);
  });

  it("rejects a config carrying a key the schema does not model", () => {
    const result = oneTwentyOneValidator.validateConfig({
      config: { starting_target: 121 },
      captureModeKey: "RECREATIONAL",
      inputModeKey: "QUICK_SCORE",
    });
    expect(result.valid).toBe(false);
  });
});

describe("oneTwentyOneValidator.validateBatch", () => {
  it("accepts a failed visit scored 0 and a checkout scored at its target", () => {
    const result = oneTwentyOneValidator.validateBatch({
      config: {},
      batch: batchWithTurns([0, 0, 121]),
      existingTurnCounts: {},
      captureModeKey: "RECREATIONAL",
      inputModeKey: "QUICK_SCORE",
    });
    expect(result.valid).toBe(true);
  });

  it("accepts the highest possible 3-dart visit (180)", () => {
    const result = oneTwentyOneValidator.validateBatch({
      config: {},
      batch: batchWithTurns([180]),
      existingTurnCounts: {},
      captureModeKey: "RECREATIONAL",
      inputModeKey: "QUICK_SCORE",
    });
    expect(result.valid).toBe(true);
  });

  it("rejects a total above 180", () => {
    const result = oneTwentyOneValidator.validateBatch({
      config: {},
      batch: batchWithTurns([181]),
      existingTurnCounts: {},
    });
    expect(result.valid).toBe(false);
  });

  it("rejects a negative turn total", () => {
    const result = oneTwentyOneValidator.validateBatch({
      config: {},
      batch: batchWithTurns([-1]),
      existingTurnCounts: {},
    });
    expect(result.valid).toBe(false);
  });

  it("rejects dart rows under QUICK_SCORE capture", () => {
    const batch = batchWithTurns([60]);
    batch.stages[0].turns[0].darts = [
      {
        sequence: 1,
        intendedTargetNumber: null,
        intendedZoneKey: null,
        hitTargetNumber: 20,
        hitZoneKey: "SINGLE",
        score: 20,
        locationX: null,
        locationY: null,
      },
    ];
    const result = oneTwentyOneValidator.validateBatch({
      config: {},
      batch,
      existingTurnCounts: {},
    });
    expect(result.valid).toBe(false);
  });
});

describe("oneTwentyOneValidator.validateConfig — visual board", () => {
  it("accepts ANALYTICS + VISUAL_BOARD with the empty config", () => {
    const result = oneTwentyOneValidator.validateConfig({
      config: {},
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    });
    expect(result.valid).toBe(true);
  });
});

describe("oneTwentyOneValidator.validateBatch — visual board", () => {
  it("validates a visual-board batch through the coordinate validator", () => {
    const batch = {
      stages: [
        {
          clientKey: "round-1",
          stageTypeKey: "ROUND",
          parentClientKey: null,
          sequence: 1,
          turns: [
            {
              clientKey: "turn-1",
              participantRef: "p1",
              sequence: 1,
              totalScore: 60,
              kept: false,
              completedAt: "2026-08-15T12:00:00.000Z",
              darts: [
                {
                  sequence: 1,
                  intendedTargetNumber: null,
                  intendedZoneKey: null,
                  hitTargetNumber: 20,
                  hitZoneKey: "TREBLE",
                  score: 60,
                  locationX: 0,
                  locationY: -102,
                },
              ],
            },
          ],
        },
      ],
    };

    const result = oneTwentyOneValidator.validateBatch({
      config: {},
      batch: batch as never,
      existingTurnCounts: {},
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    });

    expect(result.valid).toBe(true);
  });

  it("still rejects dart rows in a quick-score batch", () => {
    const batch = batchWithTurns([60]);
    batch.stages[0].turns[0].darts = [
      {
        sequence: 1,
        intendedTargetNumber: null,
        intendedZoneKey: null,
        hitTargetNumber: 20,
        hitZoneKey: "TREBLE",
        score: 60,
        locationX: null,
        locationY: null,
      },
    ];

    const result = oneTwentyOneValidator.validateBatch({
      config: {},
      batch,
      existingTurnCounts: {},
      captureModeKey: "RECREATIONAL",
      inputModeKey: "QUICK_SCORE",
    });

    expect(result.valid).toBe(false);
  });
});

describe("oneTwentyOneV2Validator.validateConfig", () => {
  it("accepts TARGET with no duration_value", () => {
    const result = oneTwentyOneV2Validator.validateConfig({
      config: { duration_type: "TARGET" },
      captureModeKey: "RECREATIONAL",
      inputModeKey: "QUICK_SCORE",
    });
    expect(result.valid).toBe(true);
  });

  it("accepts ROUNDS with a duration_value in range", () => {
    const result = oneTwentyOneV2Validator.validateConfig({
      config: { duration_type: "ROUNDS", duration_value: 10 },
      captureModeKey: "RECREATIONAL",
      inputModeKey: "QUICK_SCORE",
    });
    expect(result.valid).toBe(true);
  });

  it("rejects ROUNDS with duration_value out of range", () => {
    const result = oneTwentyOneV2Validator.validateConfig({
      config: { duration_type: "ROUNDS", duration_value: 51 },
      captureModeKey: "RECREATIONAL",
      inputModeKey: "QUICK_SCORE",
    });
    expect(result.valid).toBe(false);
  });

  it("rejects a capture/input mode combination the ruleset does not support", () => {
    const result = oneTwentyOneV2Validator.validateConfig({
      config: { duration_type: "TARGET" },
      captureModeKey: "ANALYTICS",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(false);
  });
});

describe("oneTwentyOneV2Validator.validateBatch", () => {
  it("accepts the same batch shapes as oneTwentyOneValidator (shared implementation)", () => {
    const result = oneTwentyOneV2Validator.validateBatch({
      config: { duration_type: "ROUNDS", duration_value: 10 },
      batch: batchWithTurns([0, 0, 121]),
      existingTurnCounts: {},
      captureModeKey: "RECREATIONAL",
      inputModeKey: "QUICK_SCORE",
    });
    expect(result.valid).toBe(true);
  });
});

describe("createOneTwentyOneValidator builder", () => {
  it("gives oneTwentyOneValidator and oneTwentyOneV2Validator independent validateConfig closures", () => {
    expect(
      oneTwentyOneValidator.validateConfig({
        config: { duration_type: "TARGET" },
        captureModeKey: "RECREATIONAL",
        inputModeKey: "QUICK_SCORE",
      }).valid,
    ).toBe(false);
    expect(
      oneTwentyOneV2Validator.validateConfig({
        config: { duration_type: "TARGET" },
        captureModeKey: "RECREATIONAL",
        inputModeKey: "QUICK_SCORE",
      }).valid,
    ).toBe(true);
  });
});

describe("oneTwentyOneV3Validator", () => {
  const config = {
    duration_type: "TARGET",
    dart_budget: 3,
    fail_rule: "EXTREME",
    safehouse: true,
  };
  const quickScore = {
    captureModeKey: "RECREATIONAL",
    inputModeKey: "QUICK_SCORE",
  };

  it("accepts a full config and refuses one without its fail rule", () => {
    const { fail_rule: _failRule, ...withoutFailRule } = config;
    expect(
      oneTwentyOneV3Validator.validateConfig({ config, ...quickScore }).valid,
    ).toBe(true);
    expect(
      oneTwentyOneV3Validator.validateConfig({
        config: withoutFailRule,
        ...quickScore,
      }).valid,
    ).toBe(false);
  });
});
