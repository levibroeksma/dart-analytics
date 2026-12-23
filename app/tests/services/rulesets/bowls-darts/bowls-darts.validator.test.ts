import { describe, it, expect } from "vitest";
import { bowlsDartsValidator } from "@services/rulesets/bowls-darts/bowls-darts.validator";
import type { DartFactInput } from "@routes/types";

const s14: DartFactInput = {
  sequence: 1,
  intendedTargetNumber: null,
  intendedZoneKey: null,
  hitTargetNumber: 14,
  hitZoneKey: "SINGLE",
  score: 14,
  locationX: null,
  locationY: null,
};

function validateTurn(darts: DartFactInput[]) {
  return bowlsDartsValidator.validateBatch({
    config: { target: 21 },
    existingTurnCounts: {},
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
              totalScore: darts.reduce((sum, dart) => sum + dart.score, 0),
              kept: false,
              completedAt: null,
              darts,
            },
          ],
        },
      ],
    },
  });
}

describe("bowlsDartsValidator", () => {
  it.each([
    ["RECREATIONAL", "DETAILED_DARTS", true],
    ["ANALYTICS", "VISUAL_BOARD", true],
    ["RECREATIONAL", "QUICK_SCORE", false],
  ])("%s + %s valid: %s", (captureModeKey, inputModeKey, valid) => {
    expect(
      bowlsDartsValidator.validateConfig({
        config: { target: 21 },
        captureModeKey,
        inputModeKey,
      }).valid,
    ).toBe(valid);
  });

  it("needs a target score from 1 to 99 and nothing else", () => {
    const valid = (config: unknown) =>
      bowlsDartsValidator.validateConfig({
        config,
        captureModeKey: "ANALYTICS",
        inputModeKey: "VISUAL_BOARD",
      }).valid;
    expect(valid({ target: 1 })).toBe(true);
    expect(valid({ target: 99 })).toBe(true);
    expect(valid({})).toBe(false);
    expect(valid({ target: 100 })).toBe(false);
    expect(valid({ target: 21, ends: 10 })).toBe(false);
  });

  it("takes one to three darts a visit (a jack dart is a turn of one), never none or four", () => {
    const darts = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ ...s14, sequence: i + 1 }));
    expect(validateTurn(darts(1)).valid).toBe(true);
    expect(validateTurn(darts(3)).valid).toBe(true);
    expect(validateTurn([]).valid).toBe(false);
    expect(validateTurn(darts(4)).valid).toBe(false);
  });
});
