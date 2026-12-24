import { describe, it, expect } from "vitest";
import {
  singlesTrainingValidator,
  singlesTrainingV2Validator,
  singlesTrainingV3Validator,
  singlesTrainingV4Validator,
  singlesTrainingV5Validator,
} from "@services/rulesets/singles-training/singles-training.validator";
import type { DartFactInput } from "@routes/types";

const validConfig = {
  order_mode: "LOW_TO_HIGH",
  target_order: [
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25,
  ],
  difficulty: "EASY",
  points_single: 1,
  points_double: 2,
  points_treble: 3,
};

const validConfigV3 = {
  ...validConfig,
  scoring_mode: "STANDARD",
};

const hitDart: DartFactInput = {
  sequence: 1,
  intendedTargetNumber: 1,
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

describe("singlesTrainingValidator.validateConfig", () => {
  it("accepts RECREATIONAL + DETAILED_DARTS with a valid config", () => {
    const result = singlesTrainingValidator.validateConfig({
      config: validConfig,
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(true);
  });

  it("rejects a capture/input mode combination the ruleset does not support", () => {
    const result = singlesTrainingValidator.validateConfig({
      config: validConfig,
      captureModeKey: "ANALYTICS",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(false);
  });

  it("rejects an invalid config shape", () => {
    const result = singlesTrainingValidator.validateConfig({
      config: { ...validConfig, order_mode: "SIDEWAYS" },
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(false);
  });

  it("rejects HARD difficulty — V1 never widens in place", () => {
    const result = singlesTrainingValidator.validateConfig({
      config: { ...validConfig, difficulty: "HARD" },
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(false);
  });

  it("rejects a difficulty value outside EASY", () => {
    const result = singlesTrainingValidator.validateConfig({
      config: { ...validConfig, difficulty: "PROFESSIONAL" },
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(false);
  });
});

describe("singlesTrainingV2Validator.validateConfig", () => {
  it("accepts RECREATIONAL + DETAILED_DARTS with a valid EASY config", () => {
    const result = singlesTrainingV2Validator.validateConfig({
      config: validConfig,
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(true);
  });

  it("accepts HARD difficulty", () => {
    const result = singlesTrainingV2Validator.validateConfig({
      config: { ...validConfig, difficulty: "HARD" },
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(true);
  });

  it("accepts EXTREME difficulty", () => {
    const result = singlesTrainingV2Validator.validateConfig({
      config: { ...validConfig, difficulty: "EXTREME" },
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(true);
  });

  it("still rejects a difficulty value outside EASY/HARD/EXTREME", () => {
    const result = singlesTrainingV2Validator.validateConfig({
      config: { ...validConfig, difficulty: "PROFESSIONAL" },
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(false);
  });
});

describe("singlesTrainingValidator.validateBatch", () => {
  it("accepts turns carrying dart rows with non-negative scores", () => {
    const result = singlesTrainingValidator.validateBatch({
      config: validConfig,
      batch: batchWithTurns([[hitDart]]),
      existingTurnCounts: {},
    });
    expect(result.valid).toBe(true);
  });

  it("rejects a turn with no dart rows under DETAILED_DARTS capture", () => {
    const result = singlesTrainingValidator.validateBatch({
      config: validConfig,
      batch: batchWithTurns([[]]),
      existingTurnCounts: {},
    });
    expect(result.valid).toBe(false);
  });

  it("rejects a dart with a negative score", () => {
    const result = singlesTrainingValidator.validateBatch({
      config: validConfig,
      batch: batchWithTurns([[{ ...hitDart, score: -1 }]]),
      existingTurnCounts: {},
    });
    expect(result.valid).toBe(false);
  });
});

describe("singlesTrainingValidator.validateConfig — visual board", () => {
  it("accepts ANALYTICS + VISUAL_BOARD with a valid config", () => {
    const result = singlesTrainingValidator.validateConfig({
      config: validConfig,
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    });
    expect(result.valid).toBe(true);
  });
});

describe("singlesTrainingValidator.validateBatch — visual board", () => {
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

    const result = singlesTrainingValidator.validateBatch({
      config: validConfig,
      batch: batch as never,
      existingTurnCounts: {},
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    });

    expect(result.valid).toBe(true);
  });

  it("rejects a dartless turn under VISUAL_BOARD capture", () => {
    const result = singlesTrainingValidator.validateBatch({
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

    const result = singlesTrainingValidator.validateBatch({
      config: validConfig,
      batch: batch as never,
      existingTurnCounts: {},
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    });

    expect(result.valid).toBe(false);
  });
});

describe("singlesTrainingV3Validator.validateConfig", () => {
  it("accepts RECREATIONAL + DETAILED_DARTS with STANDARD scoring", () => {
    const result = singlesTrainingV3Validator.validateConfig({
      config: validConfigV3,
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(true);
  });

  it("accepts ANALYTICS + VISUAL_BOARD with STANDARD scoring", () => {
    const result = singlesTrainingV3Validator.validateConfig({
      config: validConfigV3,
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    });
    expect(result.valid).toBe(true);
  });

  it("accepts ANALYTICS + VISUAL_BOARD with ACCURACY scoring", () => {
    const result = singlesTrainingV3Validator.validateConfig({
      config: { ...validConfigV3, scoring_mode: "ACCURACY" },
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    });
    expect(result.valid).toBe(true);
  });

  it("rejects RECREATIONAL + DETAILED_DARTS with ACCURACY scoring — keypad cannot distinguish inner/outer single", () => {
    const result = singlesTrainingV3Validator.validateConfig({
      config: { ...validConfigV3, scoring_mode: "ACCURACY" },
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(false);
  });

  it("rejects a scoring_mode value outside STANDARD/ACCURACY", () => {
    const result = singlesTrainingV3Validator.validateConfig({
      config: { ...validConfigV3, scoring_mode: "PRECISE" },
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(false);
  });

  it("rejects a capture/input mode combination the ruleset does not support", () => {
    const result = singlesTrainingV3Validator.validateConfig({
      config: validConfigV3,
      captureModeKey: "ANALYTICS",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(false);
  });

  it("accepts HARD/EXTREME difficulty combined with ACCURACY scoring", () => {
    const result = singlesTrainingV3Validator.validateConfig({
      config: {
        ...validConfigV3,
        difficulty: "HARD",
        scoring_mode: "ACCURACY",
      },
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    });
    expect(result.valid).toBe(true);
  });
});

describe("singlesTrainingV4Validator.validateConfig", () => {
  const numbersOnly = {
    ...validConfigV3,
    target_set: "NUMBERS_ONLY",
    target_order: validConfig.target_order.slice(0, 20),
  };
  const KEYPAD = {
    captureModeKey: "RECREATIONAL",
    inputModeKey: "DETAILED_DARTS",
  } as const;
  const BOARD = {
    captureModeKey: "ANALYTICS",
    inputModeKey: "VISUAL_BOARD",
  } as const;

  it("accepts STANDARD and ONE_EIGHTY under both capture modes", () => {
    for (const scoring_mode of ["STANDARD", "ONE_EIGHTY"])
      for (const mode of [KEYPAD, BOARD])
        expect(
          singlesTrainingV4Validator.validateConfig({
            config: { ...numbersOnly, scoring_mode },
            ...mode,
          }).valid,
        ).toBe(true);
  });

  it("accepts ACCURACY on the board and refuses it on the keypad", () => {
    const config = { ...numbersOnly, scoring_mode: "ACCURACY" };
    expect(
      singlesTrainingV4Validator.validateConfig({ config, ...BOARD }).valid,
    ).toBe(true);
    expect(
      singlesTrainingV4Validator.validateConfig({ config, ...KEYPAD }).valid,
    ).toBe(false);
  });

  it("refuses ONE_EIGHTY with the bull in the target set", () => {
    expect(
      singlesTrainingV4Validator.validateConfig({
        config: {
          ...validConfigV3,
          target_set: "NUMBERS_AND_BULL",
          scoring_mode: "ONE_EIGHTY",
        },
        ...BOARD,
      }).valid,
    ).toBe(false);
  });
});

describe("singlesTrainingV5Validator", () => {
  const { points_single, points_double, points_treble } = validConfig;
  const validate = (over: Record<string, unknown>) =>
    singlesTrainingV5Validator.validateConfig({
      config: {
        points_single,
        points_double,
        points_treble,
        order_mode: "LOW_TO_HIGH",
        target_set: "NUMBERS_AND_BULL",
        target_order: validConfig.target_order,
        difficulty: "EASY",
        scoring_mode: "STANDARD",
        duration_type: "MINUTES",
        duration_value: 10,
        ...over,
      },
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    }).valid;

  it("accepts 3 to 30 minutes and nothing outside", () => {
    expect([2, 3, 30, 31].map((n) => validate({ duration_value: n }))).toEqual([
      false,
      true,
      true,
      false,
    ]);
  });

  it("rejects an untimed config, which stays V4", () => {
    expect(validate({ duration_type: "UNTIMED", duration_value: null })).toBe(
      false,
    );
  });
});
