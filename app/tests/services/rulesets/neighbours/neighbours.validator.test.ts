import { describe, it, expect } from "vitest";
import { neighboursValidator } from "@services/rulesets/neighbours/neighbours.validator";
import type { DartFactInput } from "@routes/types";

const doubled: DartFactInput = {
  sequence: 1,
  intendedTargetNumber: null,
  intendedZoneKey: null,
  hitTargetNumber: 20,
  hitZoneKey: "DOUBLE",
  score: 40,
  locationX: 0,
  locationY: -166,
  picks: [5],
};

function validateTurn(darts: DartFactInput[]) {
  return neighboursValidator.validateBatch({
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

describe("neighboursValidator", () => {
  it.each([
    ["RECREATIONAL", "DETAILED_DARTS", true],
    ["ANALYTICS", "VISUAL_BOARD", true],
    ["RECREATIONAL", "QUICK_SCORE", false],
  ])("%s + %s valid: %s", (captureModeKey, inputModeKey, valid) => {
    expect(
      neighboursValidator.validateConfig({
        config: {},
        captureModeKey,
        inputModeKey,
      }).valid,
    ).toBe(valid);
  });

  it("takes an empty config and nothing else", () => {
    const valid = (config: unknown) =>
      neighboursValidator.validateConfig({
        config,
        captureModeKey: "ANALYTICS",
        inputModeKey: "VISUAL_BOARD",
      }).valid;
    expect(valid({})).toBe(true);
    expect(valid({ target: 21 })).toBe(false);
  });

  it("takes a visit of one dart up to a bull-extended run, never none", () => {
    const darts = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ ...doubled, sequence: i + 1 }));
    expect(validateTurn(darts(1)).valid).toBe(true);
    expect(validateTurn(darts(9)).valid).toBe(true);
    expect(validateTurn([]).valid).toBe(false);
    expect(validateTurn(darts(61)).valid).toBe(false);
  });
});
