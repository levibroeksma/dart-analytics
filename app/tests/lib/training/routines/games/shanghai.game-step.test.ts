// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import step from "@lib/training/routines/games/shanghai.game-step";
import hook from "@services/routines/games/shanghai.game-step";
import { ShanghaiV4Config } from "@lib/types";
import type { ShanghaiSeatResult } from "@lib/types";
import { summaryOf } from "./support/summary-of";

describe("Shanghai step", () => {
  it("names itself and pins the same ruleset on both sides", () => {
    expect(step).toMatchObject({
      key: "GAME:SHANGHAI_V4",
      headerLabel: "shanghai",
      title: "Shanghai",
    });
    expect(hook.rulesetVersionKey).toBe("SHANGHAI_V4");
  });

  const SEAT: ShanghaiSeatResult = {
    participantRef: "pt1",
    sideKey: "A",
    score: 12,
    round: 2,
    accuracy: "41.67%",
    trebles: 1,
    doubles: 2,
    singles: 9,
    runs: 2,
    bestRun: "229",
    targetAtEnd: "2",
  };

  it("reports the finished runs, the best of them and accuracy", () => {
    expect(summaryOf(step, SEAT)!).toEqual({
      stepKey: "GAME:SHANGHAI_V4",
      label: "Shanghai",
      rows: [
        { label: "Runs", value: "2" },
        { label: "Best run", value: "229" },
        { label: "Accuracy", value: "41.67%" },
      ],
    });
  });

  it("falls back to no runs and an em dash when the game was not timed", () => {
    const untimed = { ...SEAT, runs: undefined, bestRun: undefined };
    expect(summaryOf(step, untimed)!.rows.slice(0, 2)).toEqual([
      { label: "Runs", value: "0" },
      { label: "Best run", value: "—" },
    ]);
  });

  it("takes the step's minutes into a config its schema accepts", () => {
    const config: Record<string, unknown> = {
      difficulty: "NORMAL",
      range_start: 1,
      range_end: 10,
      instant_win: false,
      duration_type: "MINUTES",
      duration_value: 10,
    };
    hook.applyStepDuration(config, 8);
    expect(ShanghaiV4Config.safeParse(config).success).toBe(true);
    expect(config).toMatchObject({
      duration_type: "MINUTES",
      duration_value: 8,
    });
  });
});
