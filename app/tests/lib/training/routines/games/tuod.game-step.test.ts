// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import step from "@lib/training/routines/games/tuod.game-step";
import hook from "@services/routines/games/tuod.game-step";
import type { TuodSeatResult } from "@lib/types";
import { summaryOf } from "./support/summary-of";

describe("Ten Up One Down step", () => {
  it("names itself and pins the same ruleset on both sides", () => {
    expect(step).toMatchObject({
      key: "GAME:TUOD_V1",
      headerLabel: "finishing",
      title: "Ten Up One Down",
    });
    expect(hook.rulesetVersionKey).toBe("TUOD_V1");
  });

  it("reports the target reached and TUOD's own checkout percentage", () => {
    const seat: TuodSeatResult = {
      participantRef: "pt1",
      sideKey: "A",
      target: 47,
      checkoutPercentage: "31.25%",
    };

    expect(summaryOf(step, seat)!).toEqual({
      stepKey: "GAME:TUOD_V1",
      label: "Finishing",
      rows: [
        { label: "Target reached", value: "47" },
        { label: "Checkout %", value: "31.25%" },
      ],
    });
  });

  it("falls back to an em dash when the session recorded no checkout percentage", () => {
    const seat: TuodSeatResult = {
      participantRef: "pt1",
      sideKey: "A",
      target: 41,
      checkoutPercentage: null,
    };

    expect(summaryOf(step, seat)!.rows[1]).toEqual({
      label: "Checkout %",
      value: "—",
    });
  });
});
