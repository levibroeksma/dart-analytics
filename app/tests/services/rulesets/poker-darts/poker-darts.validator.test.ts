import { describe, it, expect } from "vitest";
import { pokerDartsValidator } from "@services/rulesets/poker-darts/poker-darts.validator";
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

function batchWithTurns(darts: DartFactInput[][]) {
  return {
    stages: [
      {
        clientKey: "block-1",
        stageTypeKey: "LEG",
        parentClientKey: null,
        sequence: 1,
        turns: darts.map((turnDarts, i) => ({
          clientKey: `t${i + 1}`,
          participantRef: "p1",
          sequence: i + 1,
          totalScore: turnDarts.reduce((total, d) => total + d.score, 0),
          completedAt: null,
          kept: false,
          darts: turnDarts,
        })),
      },
    ],
  };
}

const validate = (darts: DartFactInput[][]) =>
  pokerDartsValidator.validateBatch({
    config: { rounds: 5 },
    batch: batchWithTurns(darts),
    existingTurnCounts: {},
  });

describe("pokerDartsValidator.validateConfig", () => {
  it.each([
    ["RECREATIONAL", "DETAILED_DARTS"],
    ["ANALYTICS", "VISUAL_BOARD"],
  ])("accepts %s + %s with a round count", (captureModeKey, inputModeKey) => {
    expect(
      pokerDartsValidator.validateConfig({
        config: { rounds: 5 },
        captureModeKey,
        inputModeKey,
      }).valid,
    ).toBe(true);
  });

  it("rejects RECREATIONAL + QUICK_SCORE", () => {
    expect(
      pokerDartsValidator.validateConfig({
        config: { rounds: 5 },
        captureModeKey: "RECREATIONAL",
        inputModeKey: "QUICK_SCORE",
      }).valid,
    ).toBe(false);
  });

  it.each([[{ rounds: 0 }], [{ rounds: 21 }], [{ rounds: 5, chips: 20 }]])(
    "rejects %j",
    (config) => {
      expect(
        pokerDartsValidator.validateConfig({
          config,
          captureModeKey: "RECREATIONAL",
          inputModeKey: "DETAILED_DARTS",
        }).valid,
      ).toBe(false);
    },
  );

  it("rejects a config without rounds", () => {
    expect(
      pokerDartsValidator.validateConfig({
        config: {},
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
      }).valid,
    ).toBe(false);
  });
});

describe("pokerDartsValidator.validateBatch", () => {
  it("accepts a full visit followed by a one-dart visit", () => {
    expect(
      validate([[t20, { ...t20, sequence: 2 }, { ...t20, sequence: 3 }], [t20]])
        .valid,
    ).toBe(true);
  });

  it("accepts an off-board dart as a MISS dart with score 0", () => {
    const off: DartFactInput = {
      ...t20,
      hitTargetNumber: null,
      hitZoneKey: "MISS",
      score: 0,
    };
    expect(validate([[off, { ...off, sequence: 2 }, t20]]).valid).toBe(true);
  });

  it("refuses a fourth dart in a visit", () => {
    expect(
      validate([
        [
          t20,
          { ...t20, sequence: 2 },
          { ...t20, sequence: 3 },
          { ...t20, sequence: 4 },
        ],
      ]).valid,
    ).toBe(false);
  });

  it("rejects a dartless visit", () => {
    expect(validate([[]])).toMatchObject({ valid: false });
  });
});
