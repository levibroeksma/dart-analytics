// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import step from "@lib/training/routines/games/doubles-training.game-step";
import hook from "@services/routines/games/doubles-training.game-step";
import { summaryOf } from "./support/summary-of";

describe("Doubles Training step", () => {
  const seat = { participantRef: "pt1", sideKey: "A" };

  it("names itself and pins the same ruleset on both sides", () => {
    expect(step).toMatchObject({
      key: "GAME:DOUBLES_TRAINING_V3",
      headerLabel: "doubles",
      title: "Doubles Training",
    });
    expect(hook.rulesetVersionKey).toBe("DOUBLES_TRAINING_V3");
  });

  it("reports the runs, the best run, the double reached and the hit rate", () => {
    const summary = summaryOf(step, {
      ...seat,
      hits: 29,
      on1st: 10,
      on2nd: 10,
      on3rd: 9,
      accuracy: "32.22%",
      misses: 12,
      runs: 1,
      bestRun: "64 darts",
      reached: "D9",
      dartsThrown: 90,
    });
    expect(summary).toEqual({
      stepKey: "GAME:DOUBLES_TRAINING_V3",
      label: "Doubles Training",
      rows: [
        { label: "Runs completed", value: "1" },
        { label: "Best run", value: "64 darts" },
        { label: "Reached", value: "D9" },
        { label: "Darts", value: "90" },
        { label: "Hit rate", value: "32.22%" },
      ],
    });
  });

  it("shows a dash while no run was completed and no dart was thrown", () => {
    const { rows } = summaryOf(step, {
      ...seat,
      hits: 0,
      runs: 0,
      bestRun: null,
      reached: "D1",
      dartsThrown: 0,
    })!;
    expect(rows.map((row) => row.value)).toEqual(["0", "—", "D1", "0", "—"]);
  });
});
