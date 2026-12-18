import { describe, it, expect } from "vitest";
import { bingoDartsValidator } from "@services/rulesets/bingo-darts/bingo-darts.validator";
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
        stageTypeKey: "EXERCISE_BLOCK",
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

const CARDS = [
  [3, 9, 11, 14, 17],
  [1, 2, 4, 5, 6],
];

const validate = (darts: DartFactInput[][]) =>
  bingoDartsValidator.validateBatch({
    config: { cards: CARDS },
    batch: batchWithTurns(darts),
    existingTurnCounts: {},
  });

describe("bingoDartsValidator.validateConfig", () => {
  it.each([
    ["RECREATIONAL", "DETAILED_DARTS"],
    ["ANALYTICS", "VISUAL_BOARD"],
  ])("accepts %s + %s with a card per seat", (captureModeKey, inputModeKey) => {
    expect(
      bingoDartsValidator.validateConfig({
        config: { cards: CARDS },
        captureModeKey,
        inputModeKey,
      }).valid,
    ).toBe(true);
  });

  it("rejects RECREATIONAL + QUICK_SCORE", () => {
    expect(
      bingoDartsValidator.validateConfig({
        config: { cards: CARDS },
        captureModeKey: "RECREATIONAL",
        inputModeKey: "QUICK_SCORE",
      }).valid,
    ).toBe(false);
  });

  it("rejects a number dealt on two cards", () => {
    expect(
      bingoDartsValidator.validateConfig({
        config: { cards: [CARDS[0], [1, 2, 4, 5, 17]] },
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
      }).valid,
    ).toBe(false);
  });

  it("rejects an unknown config key", () => {
    expect(
      bingoDartsValidator.validateConfig({
        config: { cards: CARDS, variant: "CUT_THROAT" },
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
      }).valid,
    ).toBe(false);
  });
});

describe("bingoDartsValidator.validateBatch", () => {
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

  it("rejects a dartless visit", () => {
    expect(validate([[]])).toMatchObject({ valid: false });
  });
});
