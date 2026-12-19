import { describe, it, expect } from "vitest";
import { blackjackDartsValidator } from "@services/rulesets/blackjack-darts/blackjack-darts.validator";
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
  blackjackDartsValidator.validateBatch({
    config: {},
    batch: batchWithTurns(darts),
    existingTurnCounts: {},
  });

describe("blackjackDartsValidator.validateConfig", () => {
  it.each([
    ["RECREATIONAL", "DETAILED_DARTS"],
    ["ANALYTICS", "VISUAL_BOARD"],
  ])("accepts %s + %s with no config", (captureModeKey, inputModeKey) => {
    expect(
      blackjackDartsValidator.validateConfig({
        config: {},
        captureModeKey,
        inputModeKey,
      }).valid,
    ).toBe(true);
  });

  it("rejects RECREATIONAL + QUICK_SCORE", () => {
    expect(
      blackjackDartsValidator.validateConfig({
        config: {},
        captureModeKey: "RECREATIONAL",
        inputModeKey: "QUICK_SCORE",
      }).valid,
    ).toBe(false);
  });

  it("rejects an unknown config key", () => {
    expect(
      blackjackDartsValidator.validateConfig({
        config: { target: 31 },
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
      }).valid,
    ).toBe(false);
  });
});

describe("blackjackDartsValidator.validateBatch", () => {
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

  it("accepts a stuck one-dart visit and refuses a fourth dart", () => {
    expect(validate([[t20], [t20, { ...t20, sequence: 2 }]]).valid).toBe(true);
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
