import { describe, it, expect } from "vitest";
import { battleshipDartsValidator } from "@services/rulesets/battleship-darts/battleship-darts.validator";
import type { DartFactInput } from "@routes/types";

const called: DartFactInput = {
  sequence: 1,
  intendedTargetNumber: null,
  intendedZoneKey: null,
  hitTargetNumber: 20,
  hitZoneKey: "TREBLE",
  score: 60,
  locationX: 0,
  locationY: -103,
  declaredResultKey: "HIT_CRUISER",
};

function validateTurn(darts: DartFactInput[]) {
  return battleshipDartsValidator.validateBatch({
    config: {},
    existingTurnCounts: {},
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

describe("battleshipDartsValidator", () => {
  it.each([
    ["RECREATIONAL", "DETAILED_DARTS", false],
    ["ANALYTICS", "VISUAL_BOARD", true],
    ["RECREATIONAL", "QUICK_SCORE", false],
  ])("%s + %s valid: %s", (captureModeKey, inputModeKey, valid) => {
    expect(
      battleshipDartsValidator.validateConfig({
        config: {},
        captureModeKey,
        inputModeKey,
      }).valid,
    ).toBe(valid);
  });

  it("takes an empty config and nothing else", () => {
    const valid = (config: unknown) =>
      battleshipDartsValidator.validateConfig({
        config,
        captureModeKey: "ANALYTICS",
        inputModeKey: "VISUAL_BOARD",
      }).valid;
    expect(valid({})).toBe(true);
    expect(valid({ target: 21 })).toBe(false);
  });

  it("takes a visit of one to three declared darts, never none or four", () => {
    const darts = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ ...called, sequence: i + 1 }));
    expect(validateTurn(darts(1)).valid).toBe(true);
    expect(validateTurn(darts(3)).valid).toBe(true);
    expect(validateTurn([]).valid).toBe(false);
    expect(validateTurn(darts(4)).valid).toBe(false);
  });

  it("refuses an unbanded single: the fleet needs the band", () => {
    expect(
      validateTurn([{ ...called, hitZoneKey: "SINGLE", score: 20 }]).valid,
    ).toBe(false);
  });
});
