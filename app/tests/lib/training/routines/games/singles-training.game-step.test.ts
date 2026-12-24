// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import step from "@lib/training/routines/games/singles-training.game-step";
import hook from "@services/routines/games/singles-training.game-step";
import { SinglesV5Config } from "@lib/types";
import type { SinglesTrainingSeatResult } from "@lib/types";
import { summaryOf } from "./support/summary-of";

describe("Singles Training step", () => {
  it("names itself and pins the same ruleset on both sides", () => {
    expect(step).toMatchObject({
      key: "GAME:SINGLES_V5",
      headerLabel: "singles",
      title: "Singles Training",
    });
    expect(hook.rulesetVersionKey).toBe("SINGLES_V5");
  });

  const seat = {
    accuracy: "50.00%",
    timed: { runsCompleted: 0, bestRun: 12, runNumber: 1, targetAtEnd: "5" },
  } as SinglesTrainingSeatResult;
  const valuesOf = (result: SinglesTrainingSeatResult) =>
    summaryOf(step, result)!.rows.map((row) => row.value);

  it("reports runs completed, the best run and accuracy", () => {
    expect(valuesOf(seat)).toEqual(["0", "12", "50.00%"]);
  });

  it("falls back to an em dash when the run was not timed", () => {
    expect(valuesOf({ ...seat, timed: null })).toEqual(["—", "—", "50.00%"]);
  });

  it("takes the step's minutes into a config its schema accepts", () => {
    const config: Record<string, unknown> = {
      order_mode: "LOW_TO_HIGH",
      target_set: "NUMBERS_ONLY",
      target_order: Array.from({ length: 20 }, (_, i) => i + 1),
      difficulty: "EASY",
      scoring_mode: "STANDARD",
    };
    hook.applyStepDuration(config, 8);
    expect(SinglesV5Config.safeParse(config).success).toBe(true);
    expect(config).toMatchObject({
      duration_type: "MINUTES",
      duration_value: 8,
    });
  });
});
