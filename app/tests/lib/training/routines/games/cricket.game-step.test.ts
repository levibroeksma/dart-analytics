// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import step from "@lib/training/routines/games/cricket.game-step";
import hook from "@services/routines/games/cricket.game-step";
import { MarksTimedConfig } from "@lib/types";
import type { CricketSeatResult } from "@lib/types";
import { summaryOf } from "./support/summary-of";

describe("Cricket step", () => {
  it("names itself and pins the same ruleset on both sides", () => {
    expect(step).toMatchObject({
      key: "GAME:CRICKET_V3",
      headerLabel: "cricket",
      title: "Cricket",
    });
    expect(hook.rulesetVersionKey).toBe("CRICKET_V3");
  });

  const SEAT: CricketSeatResult = {
    participantRef: "pt1",
    sideKey: "A",
    darts: 47,
    marksPerRound: "3.00",
    trebles: 10,
    points: 0,
    dartsToClose: [1, 5, 9, 10, 14, 16, 19],
    runs: 2,
    bestRun: 19,
  };

  it("reports the runs, the best of them and the totals", () => {
    expect(summaryOf(step, SEAT)!).toEqual({
      stepKey: "GAME:CRICKET_V3",
      label: "Cricket",
      rows: [
        { label: "Runs completed", value: "2" },
        { label: "Best run", value: "19 darts" },
        { label: "Marks / round", value: "3.00" },
        { label: "Darts", value: "47" },
      ],
    });
  });

  it("dashes the best run when none was closed out", () => {
    const open = { ...SEAT, runs: 0, bestRun: null };
    expect(summaryOf(step, open)!.rows.slice(0, 2)).toEqual([
      { label: "Runs completed", value: "0" },
      { label: "Best run", value: "—" },
    ]);
  });

  it("takes the step's minutes into a config its schema accepts", () => {
    const config: Record<string, unknown> = {
      duration_type: "MINUTES",
      duration_value: 10,
    };
    hook.applyStepDuration(config, 8);
    expect(MarksTimedConfig.safeParse(config).success).toBe(true);
    expect(config.duration_value).toBe(8);
  });
});
