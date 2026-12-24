// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import step from "@lib/training/routines/games/baseball.game-step";
import hook from "@services/routines/games/baseball.game-step";
import { BaseballV2Config } from "@lib/types";
import type { BaseballSeatResult } from "@lib/types";
import { summaryOf } from "./support/summary-of";

describe("Baseball Darts step", () => {
  it("names itself and pins the same ruleset on both sides", () => {
    expect(step).toMatchObject({
      key: "GAME:BASEBALL_V2",
      headerLabel: "baseball",
      title: "Baseball Darts",
    });
    expect(hook.rulesetVersionKey).toBe("BASEBALL_V2");
  });

  const SEAT: BaseballSeatResult = {
    participantRef: "pt1",
    sideKey: "A",
    runs: 4,
    accuracy: "40.00%",
    bestInning: 1,
    runsPerInning: [9, 3, 3, 2, 2, 2, 1, 1, 1],
    gamesCompleted: 1,
    bestGame: 20,
    totalRuns: 24,
    totalDarts: 30,
  };

  it("reports the finished games, the best of them, every run and accuracy", () => {
    expect(summaryOf(step, SEAT)!).toEqual({
      stepKey: "GAME:BASEBALL_V2",
      label: "Baseball Darts",
      rows: [
        { label: "Games completed", value: "1" },
        { label: "Best game", value: "20" },
        { label: "Total runs", value: "24" },
        { label: "Accuracy", value: "40.00%" },
      ],
    });
  });

  it("shows a dash for the best game before one is finished", () => {
    const unfinished = { ...SEAT, gamesCompleted: 0, bestGame: null };
    expect(summaryOf(step, unfinished)!.rows.slice(0, 2)).toEqual([
      { label: "Games completed", value: "0" },
      { label: "Best game", value: "—" },
    ]);
  });

  it("takes the step's minutes into a config its schema accepts", () => {
    const config: Record<string, unknown> = {};
    hook.applyStepDuration(config, 8);
    expect(BaseballV2Config.safeParse(config).success).toBe(true);
    expect(config).toEqual({ duration_type: "MINUTES", duration_value: 8 });
  });
});
