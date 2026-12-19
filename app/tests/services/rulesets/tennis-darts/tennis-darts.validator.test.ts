import { describe, it, expect } from "vitest";
import { tennisDartsValidator } from "@services/rulesets/tennis-darts/tennis-darts.validator";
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
  return tennisDartsValidator.validateBatch({
    config: { sets: 1 },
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

describe("tennisDartsValidator", () => {
  it.each([
    ["RECREATIONAL", "DETAILED_DARTS", true],
    ["ANALYTICS", "VISUAL_BOARD", true],
    ["RECREATIONAL", "QUICK_SCORE", false],
  ])("%s + %s valid: %s", (captureModeKey, inputModeKey, valid) => {
    expect(
      tennisDartsValidator.validateConfig({
        config: { sets: 3 },
        captureModeKey,
        inputModeKey,
      }).valid,
    ).toBe(valid);
  });

  it("takes best of 1, 3 or 5 sets and nothing else", () => {
    const valid = (config: Record<string, unknown>) =>
      tennisDartsValidator.validateConfig({
        config,
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
      }).valid;
    expect(valid({ sets: 1 })).toBe(true);
    expect(valid({ sets: 5 })).toBe(true);
    expect(valid({ sets: 2 })).toBe(false);
    expect(valid({})).toBe(false);
    expect(valid({ sets: 1, games: 6 })).toBe(false);
  });

  it("takes one to three darts a visit, never none or four", () => {
    const darts = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ ...t9, sequence: i + 1 }));
    expect(validateTurn(darts(1)).valid).toBe(true);
    expect(validateTurn(darts(3)).valid).toBe(true);
    expect(validateTurn([]).valid).toBe(false);
    expect(validateTurn(darts(4)).valid).toBe(false);
  });
});
