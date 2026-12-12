import { describe, it, expect } from "vitest";
import { hareAndHoundsValidator } from "@services/rulesets/hare-and-hounds/hare-and-hounds.validator";
import type { DartFactInput } from "@routes/types";

const t20: DartFactInput = {
  sequence: 1,
  intendedTargetNumber: null,
  intendedZoneKey: null,
  hitTargetNumber: 20,
  hitZoneKey: "TREBLE",
  score: 60,
  locationX: null,
  locationY: null,
};

const CONFIG = { hare_start: 20, hound_start: 5 };

function validateTurn(darts: DartFactInput[]) {
  return hareAndHoundsValidator.validateBatch({
    config: CONFIG,
    existingTurnCounts: {},
    batch: {
      stages: [
        {
          clientKey: "block-1",
          stageTypeKey: "EXERCISE_BLOCK",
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

describe("hareAndHoundsValidator", () => {
  it.each([
    ["RECREATIONAL", "DETAILED_DARTS", true],
    ["ANALYTICS", "VISUAL_BOARD", true],
    ["RECREATIONAL", "QUICK_SCORE", false],
  ])("%s + %s valid: %s", (captureModeKey, inputModeKey, valid) => {
    expect(
      hareAndHoundsValidator.validateConfig({
        config: CONFIG,
        captureModeKey,
        inputModeKey,
      }).valid,
    ).toBe(valid);
  });

  it("rejects an unlocked threshold", () => {
    expect(
      hareAndHoundsValidator.validateConfig({
        config: { hare_start: 20, hound_start: 9 },
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
      }).valid,
    ).toBe(false);
  });

  it("takes one to three darts a visit, never none or four", () => {
    const darts = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ ...t20, sequence: i + 1 }));
    expect(validateTurn(darts(1)).valid).toBe(true);
    expect(validateTurn(darts(3)).valid).toBe(true);
    expect(validateTurn([]).valid).toBe(false);
    expect(validateTurn(darts(4)).valid).toBe(false);
  });
});
