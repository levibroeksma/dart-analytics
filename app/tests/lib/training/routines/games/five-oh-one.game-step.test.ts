// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import step from "@lib/training/routines/games/five-oh-one.game-step";
import hook from "@services/routines/games/five-oh-one.game-step";
import type { FiveOhOneSeatResult } from "@lib/types";
import { summaryOf } from "./support/summary-of";

describe("Speed 501 step", () => {
  it("names itself and pins the same ruleset on both sides", () => {
    expect(step).toMatchObject({
      key: "GAME:501_V3",
      headerLabel: "501",
      title: "Speed 501",
    });
    expect(hook.rulesetVersionKey).toBe("501_V3");
  });

  it("shows dashes for a step whose clock ran out on the first leg", () => {
    const seat = {
      legsWon: 0,
      threeDartAverage: "45.00",
      bestLeg: "—",
      checkoutPercentage: null,
    } as FiveOhOneSeatResult;
    expect(summaryOf(step, seat)!.rows).toEqual([
      { label: "Legs", value: "0" },
      { label: "Average", value: "45.00" },
      { label: "Best leg", value: "—" },
      { label: "Checkout %", value: "—" },
    ]);
  });

  it("counts the best leg in darts", () => {
    const seat = {
      legsWon: 2,
      threeDartAverage: "61.20",
      bestLeg: "18",
      checkoutPercentage: null,
    } as FiveOhOneSeatResult;
    expect(summaryOf(step, seat)).toEqual({
      stepKey: "GAME:501_V3",
      label: "Speed 501",
      rows: [
        { label: "Legs", value: "2" },
        { label: "Average", value: "61.20" },
        { label: "Best leg", value: "18 darts" },
        { label: "Checkout %", value: "—" },
      ],
    });
  });
});
