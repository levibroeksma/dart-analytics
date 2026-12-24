// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import step from "@lib/training/routines/games/bull-500.game-step";
import hook from "@services/routines/games/bull-500.game-step";
import { Bull500V2Config } from "@lib/types";
import { summaryOf } from "./support/summary-of";

describe("Bull 500 step", () => {
  const seat = {
    participantRef: "pt1",
    sideKey: "A",
    total: 120,
    visits: 9,
    darts: 27,
    bestVisit: 120,
    usefulUnlockRate: "44%",
    runs: 0,
    bestRun: "340 of 500",
  };

  it("names itself and pins the same ruleset on both sides", () => {
    expect(step).toMatchObject({
      key: "GAME:BULL_500_V2",
      headerLabel: "bull 500",
      title: "Bull 500",
    });
    expect(hook.rulesetVersionKey).toBe("BULL_500_V2");
  });

  it("reports the runs, the best run and the useful unlocks", () => {
    expect(summaryOf(step, seat)).toEqual({
      stepKey: "GAME:BULL_500_V2",
      label: "Bull 500",
      rows: [
        { label: "Runs completed", value: "0" },
        { label: "Best run", value: "340 of 500" },
        { label: "Useful unlocks", value: "44%" },
      ],
    });
  });

  it("falls back to an em dash when the session was not timed", () => {
    const rows = summaryOf(step, { ...seat, runs: null, bestRun: null })!.rows;
    expect(rows.slice(0, 2).map((row) => row.value)).toEqual(["—", "—"]);
  });

  it("takes the step's minutes into a config its schema accepts", () => {
    const config: Record<string, unknown> = {
      target: 500,
      live_number: 20,
      duration_type: "UNTIMED",
      duration_value: null,
    };
    hook.applyStepDuration(config, 8);
    expect(Bull500V2Config.safeParse(config).success).toBe(true);
    expect(config).toMatchObject({
      duration_type: "MINUTES",
      duration_value: 8,
    });
  });
});
