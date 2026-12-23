import { describe, it, expect } from "vitest";
import { lawnDartsValidator } from "@services/rulesets/lawn-darts/lawn-darts.validator";
import type { DartFactInput } from "@routes/types";

const ringer: DartFactInput = {
  sequence: 1,
  intendedTargetNumber: null,
  intendedZoneKey: null,
  hitTargetNumber: 25,
  hitZoneKey: "INNER_BULL",
  score: 50,
  locationX: null,
  locationY: null,
};

function validateTurn(darts: DartFactInput[]) {
  return lawnDartsValidator.validateBatch({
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

describe("lawnDartsValidator", () => {
  it.each([
    ["RECREATIONAL", "DETAILED_DARTS", true],
    ["ANALYTICS", "VISUAL_BOARD", true],
    ["RECREATIONAL", "QUICK_SCORE", false],
  ])("%s + %s valid: %s", (captureModeKey, inputModeKey, valid) => {
    expect(
      lawnDartsValidator.validateConfig({
        config: {},
        captureModeKey,
        inputModeKey,
      }).valid,
    ).toBe(valid);
  });

  it("takes an empty config and nothing else", () => {
    const valid = (config: unknown) =>
      lawnDartsValidator.validateConfig({
        config,
        captureModeKey: "ANALYTICS",
        inputModeKey: "VISUAL_BOARD",
      }).valid;
    expect(valid({})).toBe(true);
    expect(valid({ target: 21 })).toBe(false);
  });

  it("takes one or two darts a visit, never none or three", () => {
    const darts = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ ...ringer, sequence: i + 1 }));
    expect(validateTurn(darts(1)).valid).toBe(true);
    expect(validateTurn(darts(2)).valid).toBe(true);
    expect(validateTurn([]).valid).toBe(false);
    expect(validateTurn(darts(3)).valid).toBe(false);
  });
});
