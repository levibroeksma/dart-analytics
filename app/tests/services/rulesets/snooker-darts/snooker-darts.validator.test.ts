import { describe, it, expect } from "vitest";
import { snookerDartsValidator } from "@services/rulesets/snooker-darts/snooker-darts.validator";
import type { DartFactInput } from "@routes/types";

const called: DartFactInput = {
  sequence: 1,
  intendedTargetNumber: 20,
  intendedZoneKey: null,
  hitTargetNumber: 20,
  hitZoneKey: "TREBLE",
  score: 60,
  locationX: null,
  locationY: null,
};

function validateTurn(darts: DartFactInput[]) {
  return snookerDartsValidator.validateBatch({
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

describe("snookerDartsValidator", () => {
  it.each([
    ["RECREATIONAL", "DETAILED_DARTS", true],
    ["ANALYTICS", "VISUAL_BOARD", true],
    ["RECREATIONAL", "QUICK_SCORE", false],
  ])("%s + %s valid: %s", (captureModeKey, inputModeKey, valid) => {
    expect(
      snookerDartsValidator.validateConfig({
        config: {},
        captureModeKey,
        inputModeKey,
      }).valid,
    ).toBe(valid);
  });

  it("takes an empty config and nothing else", () => {
    const valid = (config: unknown) =>
      snookerDartsValidator.validateConfig({
        config,
        captureModeKey: "ANALYTICS",
        inputModeKey: "VISUAL_BOARD",
      }).valid;
    expect(valid({})).toBe(true);
    expect(valid({ target: 21 })).toBe(false);
  });

  it("takes a break of one to 36 darts, never none or 37", () => {
    const darts = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ ...called, sequence: i + 1 }));
    expect(validateTurn(darts(1)).valid).toBe(true);
    expect(validateTurn(darts(36)).valid).toBe(true);
    expect(validateTurn([]).valid).toBe(false);
    expect(validateTurn(darts(37)).valid).toBe(false);
  });
});
