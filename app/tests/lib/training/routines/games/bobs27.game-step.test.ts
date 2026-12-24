// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import step from "@lib/training/routines/games/bobs27.game-step";
import hook from "@services/routines/games/bobs27.game-step";
import type { Bobs27SeatResult } from "@lib/types";
import { summaryOf } from "./support/summary-of";

describe("Bob's 27 step", () => {
  it("names itself and pins the same ruleset on both sides", () => {
    expect(step).toMatchObject({
      key: "GAME:BOBS27_V3",
      headerLabel: "doubles",
      title: "Bob's 27",
    });
    expect(hook.rulesetVersionKey).toBe("BOBS27_V3");
  });

  it("reports the score, the double reached and the hit rate, below zero too", () => {
    const seat = {
      score: -5,
      highestNumberReached: "12",
      doubleHitRate: "8.33%",
    } as Bobs27SeatResult;
    expect(summaryOf(step, seat)!.rows).toEqual([
      { label: "Score", value: "-5" },
      { label: "Reached", value: "12" },
      { label: "Doubles hit", value: "8.33%" },
    ]);
  });
});
