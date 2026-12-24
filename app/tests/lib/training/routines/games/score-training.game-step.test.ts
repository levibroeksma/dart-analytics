// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import step from "@lib/training/routines/games/score-training.game-step";
import hook from "@services/routines/games/score-training.game-step";
import type { ScoreTrainingSeatResult } from "@lib/types";
import { summaryOf } from "./support/summary-of";

describe("Score Training step", () => {
  it("names itself and pins the same ruleset on both sides", () => {
    expect(step).toMatchObject({
      key: "GAME:SCORE_TRAINING_V1",
      headerLabel: "scoring",
      title: "Score Training",
    });
    expect(hook.rulesetVersionKey).toBe("SCORE_TRAINING_V1");
  });

  it("reports points and the three-dart average from Score Training's own results seat", () => {
    const seat: ScoreTrainingSeatResult = {
      participantRef: "pt1",
      sideKey: "A",
      total: 312,
      threeDartAverage: "52.00",
      firstNineAverage: "48.00",
      highestScore: 60,
      hundredPlus: 0,
      oneTwentyPlus: 0,
      oneFortyPlus: 0,
      oneEighties: 0,
    };

    expect(summaryOf(step, seat)!).toEqual({
      stepKey: "GAME:SCORE_TRAINING_V1",
      label: "Scoring",
      rows: [
        { label: "Points", value: "312" },
        { label: "Average", value: "52.00" },
      ],
    });
  });
});
