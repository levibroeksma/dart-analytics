// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import step from "@lib/training/routines/games/around-the-clock.game-step";
import hook from "@services/routines/games/around-the-clock.game-step";
import { AroundTheClockV2Config } from "@lib/types";
import type { AroundTheClockSeatResult } from "@lib/types";
import { summaryOf } from "./support/summary-of";

describe("Around the Clock step", () => {
  it("names itself and pins the same ruleset on both sides", () => {
    expect(step).toMatchObject({
      key: "GAME:AROUND_THE_CLOCK_V2",
      headerLabel: "around the clock",
      title: "Around the Clock",
    });
    expect(hook.rulesetVersionKey).toBe("AROUND_THE_CLOCK_V2");
  });

  it("reports laps, the target reached and accuracy", () => {
    const seat: AroundTheClockSeatResult = {
      participantRef: "pt1",
      sideKey: "A",
      turns: 12,
      accuracy: "41.67%",
      totalDarts: 36,
      laps: 1,
      targetAtEnd: "7",
    };

    expect(summaryOf(step, seat)!).toEqual({
      stepKey: "GAME:AROUND_THE_CLOCK_V2",
      label: "Around the Clock",
      rows: [
        { label: "Laps", value: "1" },
        { label: "Reached", value: "7" },
        { label: "Accuracy", value: "41.67%" },
      ],
    });
  });

  it("falls back to an em dash when the run was not timed", () => {
    const seat: AroundTheClockSeatResult = {
      participantRef: "pt1",
      sideKey: "A",
      turns: 7,
      accuracy: "100.00%",
      totalDarts: 21,
      laps: null,
      targetAtEnd: null,
    };

    expect(summaryOf(step, seat)!.rows.slice(0, 2)).toEqual([
      { label: "Laps", value: "—" },
      { label: "Reached", value: "—" },
    ]);
  });

  it("takes the step's minutes into a config its schema accepts", () => {
    const config: Record<string, unknown> = {
      path_direction: "LOW_TO_HIGH",
      odds_first: false,
      segment_rule: "ANY",
      difficulty: "EASY",
      duration_type: "UNTIMED",
      duration_value: null,
    };
    hook.applyStepDuration(config, 8);
    expect(AroundTheClockV2Config.safeParse(config).success).toBe(true);
    expect(config).toMatchObject({
      duration_type: "MINUTES",
      duration_value: 8,
    });
  });
});
