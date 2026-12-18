import { describe, it, expect } from "vitest";
import { highAndLowValidator } from "@services/rulesets/high-and-low/high-and-low.validator";
import type { DartFactInput } from "@routes/types";

const config = { lives: 3 };

describe("highAndLowValidator.validateConfig", () => {
  it.each([
    ["RECREATIONAL", "QUICK_SCORE"],
    ["ANALYTICS", "VISUAL_BOARD"],
  ] as const)("accepts %s + %s with the locked config", (capture, input) => {
    expect(
      highAndLowValidator.validateConfig({
        config,
        captureModeKey: capture,
        inputModeKey: input,
      }).valid,
    ).toBe(true);
  });

  it("rejects a mode pair it does not support, naming both supported pairs", () => {
    const result = highAndLowValidator.validateConfig({
      config,
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(false);
    const issues = !result.valid ? String(result.issues) : "";
    expect(issues).toContain("RECREATIONAL + QUICK_SCORE");
    expect(issues).toContain("ANALYTICS + VISUAL_BOARD");
  });

  it("rejects any other life count", () => {
    expect(
      highAndLowValidator.validateConfig({
        config: { lives: 5 },
        captureModeKey: "RECREATIONAL",
        inputModeKey: "QUICK_SCORE",
      }).valid,
    ).toBe(false);
  });
});

describe("highAndLowValidator.validateBatch", () => {
  function batchWithTurns(totalScores: number[]) {
    return {
      stages: [
        {
          clientKey: "s1",
          stageTypeKey: "LEG",
          parentClientKey: null,
          sequence: 1,
          turns: totalScores.map((totalScore, i) => ({
            clientKey: `t${i + 1}`,
            participantRef: i % 2 === 0 ? "p1" : "p2",
            sequence: i + 1,
            totalScore,
            kept: false,
            completedAt: null,
            darts: [] as DartFactInput[],
          })),
        },
      ],
    };
  }

  function validate(totalScores: number[]) {
    return highAndLowValidator.validateBatch({
      config,
      batch: batchWithTurns(totalScores),
      existingTurnCounts: {},
      captureModeKey: "RECREATIONAL",
      inputModeKey: "QUICK_SCORE",
    });
  }

  it("accepts visit totals from 0 to 180 with no visit cap", () => {
    expect(validate([180, 0, 60, 45, 100, 26, 121]).valid).toBe(true);
  });

  it("rejects a visit total above 180", () => {
    expect(validate([181]).valid).toBe(false);
  });
});
