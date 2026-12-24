// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import step from "@lib/training/routines/games/one-twenty-one.game-step";
import hook from "@services/routines/games/one-twenty-one.game-step";
import type { OneTwentyOneSeatResult } from "@lib/types";
import { summaryOf } from "./support/summary-of";

describe("121 step", () => {
  it("names itself and pins the same ruleset on both sides", () => {
    expect(step).toMatchObject({
      key: "GAME:121_V2",
      headerLabel: "121",
      title: "121",
    });
    expect(hook.rulesetVersionKey).toBe("121_V2");
  });

  it("reports the target reached and 121's own checkout percentage", () => {
    const seat: OneTwentyOneSeatResult = {
      participantRef: "pt1",
      sideKey: "A",
      target: 105,
      visits: 6,
      average: 17.5,
      checkoutPercentage: "20.00%",
    };

    expect(summaryOf(step, seat)!).toEqual({
      stepKey: "GAME:121_V2",
      label: "121",
      rows: [
        { label: "Target reached", value: "105" },
        { label: "Checkout %", value: "20.00%" },
      ],
    });
  });

  it("falls back to an em dash when the session recorded no checkout percentage", () => {
    const seat: OneTwentyOneSeatResult = {
      participantRef: "pt1",
      sideKey: "A",
      target: 105,
      visits: 6,
      average: 17.5,
      checkoutPercentage: null,
    };

    expect(summaryOf(step, seat)!.rows[1]).toEqual({
      label: "Checkout %",
      value: "—",
    });
  });
});
