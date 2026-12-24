import { describe, expect, it } from "vitest";
import { scoreTrainingV2Validator } from "@services/rulesets/score-training/score-training.validator";
import type { DartFactInput } from "@routes/types";
import { zoneCentroid } from "@lib/game/board/board-geometry.module";

const DEFAULTS = {
  duration_type: "ROUNDS",
  duration_value: 10,
  max_darts_per_turn: 3,
  max_visit_score: 180,
  variant: "STANDARD",
  target_score: null,
};

const QUICK = { captureModeKey: "RECREATIONAL", inputModeKey: "QUICK_SCORE" };
const BOARD = { captureModeKey: "ANALYTICS", inputModeKey: "VISUAL_BOARD" };

const BOARD_ONLY = ["BIG_BULL", "MULTIPLE_COUNT_UP", "EAGLES_EYE"];

function treble20(sequence: number, overrides: Partial<DartFactInput> = {}) {
  const point = zoneCentroid(20, "TREBLE")!;
  return {
    sequence,
    intendedTargetNumber: null,
    intendedZoneKey: null,
    hitTargetNumber: 20,
    hitZoneKey: "TREBLE",
    score: 60,
    locationX: point.x,
    locationY: point.y,
    ...overrides,
  } as DartFactInput;
}

function batchOf(totalScore: number, darts: DartFactInput[]) {
  return {
    stages: [
      {
        clientKey: "s1",
        stageTypeKey: "EXERCISE_BLOCK",
        parentClientKey: null,
        sequence: 1,
        turns: [
          {
            clientKey: "t1",
            participantRef: "p1",
            sequence: 1,
            totalScore,
            kept: false,
            completedAt: null,
            darts,
          },
        ],
      },
    ],
  };
}

const validateBatch = (
  variant: string,
  batch: ReturnType<typeof batchOf>,
  modes = BOARD,
) =>
  scoreTrainingV2Validator.validateBatch({
    config: { ...DEFAULTS, variant },
    batch,
    existingTurnCounts: {},
    ...modes,
  });

describe("scoreTrainingV2Validator.validateConfig", () => {
  it.each(["STANDARD", "STREAK", "UP_DOWN"])(
    "accepts %s under both mode pairs",
    (variant) => {
      const config = { ...DEFAULTS, variant, duration_value: 20 };
      for (const modes of [QUICK, BOARD])
        expect(
          scoreTrainingV2Validator.validateConfig({ config, ...modes }).valid,
        ).toBe(true);
    },
  );

  it.each(BOARD_ONLY)("accepts %s on the visual board only", (variant) => {
    const config = { ...DEFAULTS, variant };
    expect(
      scoreTrainingV2Validator.validateConfig({ config, ...BOARD }).valid,
    ).toBe(true);
    const refused = scoreTrainingV2Validator.validateConfig({
      config,
      ...QUICK,
    });
    expect(refused.valid).toBe(false);
    expect(refused.valid ? "" : String(refused.issues)).toContain(
      `${variant} only supports ANALYTICS + VISUAL_BOARD`,
    );
  });

  it("refuses a V1 config and a mode pair the ruleset does not support", () => {
    const v1Config: Record<string, unknown> = { ...DEFAULTS };
    delete v1Config.variant;
    delete v1Config.target_score;
    expect(
      scoreTrainingV2Validator.validateConfig({ config: v1Config, ...QUICK })
        .valid,
    ).toBe(false);
    const modes = scoreTrainingV2Validator.validateConfig({
      config: DEFAULTS,
      captureModeKey: "ANALYTICS",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(modes.valid ? "" : String(modes.issues)).toContain("only supports");
  });
});

describe("scoreTrainingV2Validator.validateBatch", () => {
  it.each(BOARD_ONLY)("refuses a dartless %s visit", (variant) => {
    const result = validateBatch(variant, batchOf(60, []));
    expect(result.valid).toBe(false);
    expect(result.valid ? "" : String(result.issues)).toContain(
      "turn t1 must carry dart rows",
    );
  });

  it.each(BOARD_ONLY)("accepts a %s visit of darts", (variant) => {
    const darts = [treble20(1), treble20(2), treble20(3)];
    expect(validateBatch(variant, batchOf(180, darts)).valid).toBe(true);
  });

  it("refuses game points stored as a visit total", () => {
    const darts = [treble20(1), treble20(2), treble20(3)];
    expect(validateBatch("MULTIPLE_COUNT_UP", batchOf(360, darts)).valid).toBe(
      false,
    );
  });

  it("refuses an unbanded single in Big Bull", () => {
    const single = treble20(1, { hitZoneKey: "SINGLE", score: 20 });
    expect(validateBatch("BIG_BULL", batchOf(20, [single])).valid).toBe(false);
  });

  it("keeps a dartless visit for the other variants on both paths", () => {
    for (const modes of [QUICK, BOARD])
      expect(validateBatch("UP_DOWN", batchOf(60, []), modes).valid).toBe(true);
  });
});
