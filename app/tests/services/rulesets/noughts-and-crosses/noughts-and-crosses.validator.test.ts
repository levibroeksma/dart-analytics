import { describe, it, expect } from "vitest";
import { noughtsAndCrossesValidator } from "@services/rulesets/noughts-and-crosses/noughts-and-crosses.validator";
import type { DartFactInput } from "@routes/types";

const t9: DartFactInput = {
  sequence: 1,
  intendedTargetNumber: null,
  intendedZoneKey: null,
  hitTargetNumber: 9,
  hitZoneKey: "TREBLE",
  score: 27,
  locationX: 0.1,
  locationY: 0.2,
};

function validateTurn(darts: DartFactInput[]) {
  return noughtsAndCrossesValidator.validateBatch({
    config: {},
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

describe("noughtsAndCrossesValidator", () => {
  it.each([
    ["RECREATIONAL", "DETAILED_DARTS", false],
    ["ANALYTICS", "VISUAL_BOARD", true],
    ["RECREATIONAL", "QUICK_SCORE", false],
  ])("%s + %s valid: %s", (captureModeKey, inputModeKey, valid) => {
    expect(
      noughtsAndCrossesValidator.validateConfig({
        config: {},
        captureModeKey,
        inputModeKey,
      }).valid,
    ).toBe(valid);
  });

  it("rejects any config key: the grid is locked", () => {
    expect(
      noughtsAndCrossesValidator.validateConfig({
        config: { grid: [] },
        captureModeKey: "ANALYTICS",
        inputModeKey: "VISUAL_BOARD",
      }).valid,
    ).toBe(false);
  });

  it("takes one to three darts a visit, never none or four", () => {
    const darts = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ ...t9, sequence: i + 1 }));
    expect(validateTurn(darts(1)).valid).toBe(true);
    expect(validateTurn(darts(3)).valid).toBe(true);
    expect(validateTurn([]).valid).toBe(false);
    expect(validateTurn(darts(4)).valid).toBe(false);
  });

  it("refuses the keypad's unbanded single: Small and Large need the band", () => {
    expect(
      validateTurn([{ ...t9, hitTargetNumber: 14, hitZoneKey: "SINGLE" }])
        .valid,
    ).toBe(false);
  });
});
