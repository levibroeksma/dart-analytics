import { describe, expect, it, vi } from "vitest";
import { StatisticsApiError } from "@client/api/statistics";
import { seatNameIn, turnHeading } from "@lib/stats/replay-headings";
import { replayHeatStamps } from "@lib/stats/replay-heat-stamps";
import { loadErrorMessage, loadErrorOf } from "@lib/stats/replay-load-error";
import { replayReadouts } from "@lib/stats/replay-readouts";
import { seatFiguresOf } from "@lib/stats/replay-seat-figures";
import { averageBarPercentOf, turnBarsOf } from "@lib/stats/replay-turn-bars";
import { replayTurnReadouts } from "@lib/stats/replay-turn-readouts";
import {
  presenterCells,
  presenterSessionLine,
  selectedTurnView,
  storedTurnView,
} from "@lib/stats/replay-turn-view";
import type {
  LoadedReplayHeader,
  LoadedReplayStage,
  LoadedReplayTurn,
  ReplayFold,
  ReplayPresenter,
  ReplayTurnView,
} from "@lib/types";

const turn = (participantId: string, turnTotalScore: number, darts = []) =>
  ({
    participantId,
    turnTotalScore,
    stageId: "s1",
    darts,
  }) as unknown as LoadedReplayTurn;

const stage = (
  stageId: string,
  stageTypeKey: string,
  sequence: number,
  parentStageId: string | null = null,
) => ({ stageId, stageTypeKey, sequence, parentStageId }) as LoadedReplayStage;

const fold = {
  ok: true,
  steps: [{}, {}],
  snapshot: {},
} as unknown as ReplayFold;

describe("turnHeading", () => {
  it("joins a stage to its parents", () => {
    const stages = [stage("s1", "SET", 1), stage("l2", "LEG", 2, "s1")];
    expect(turnHeading(stages, "l2")).toBe("Set 1 · Leg 2");
    expect(turnHeading(stages, "gone")).toBeNull();
  });

  it("names no stage for a session's lone exercise block", () => {
    expect(turnHeading([stage("b", "EXERCISE_BLOCK", 1)], "b")).toBeNull();
  });

  it("ends on a parent loop", () => {
    const loop = [stage("a", "SET", 1, "b"), stage("b", "LEG", 2, "a")];
    expect(turnHeading(loop, "a")).toBe("Leg 2 · Set 1");
  });
});

describe("seatNameIn", () => {
  it("is empty for a seat the session does not hold", () => {
    const header = {
      participants: [{ participantId: "p1", displayName: "Levi" }],
    } as LoadedReplayHeader;
    expect(seatNameIn(header, "p1")).toBe("Levi");
    expect(seatNameIn(header, "p2")).toBe("");
    expect(seatNameIn(null, "p1")).toBe("");
  });
});

describe("load errors", () => {
  it("tells a missing session from any other failure", () => {
    const missing = Object.assign(
      Object.create(StatisticsApiError.prototype) as StatisticsApiError,
      { code: "NOT_FOUND" },
    );
    expect(loadErrorOf(missing)).toBe("NOT_FOUND");
    expect(loadErrorOf(new Error("offline"))).toBe("FAILED");
    expect(loadErrorMessage(null)).toBe("");
    expect(loadErrorMessage("NOT_FOUND")).toContain("could not be found");
  });
});

describe("figures and bars", () => {
  const turns = [turn("p2", 60), turn("p1", 180), turn("p2", 100)];

  it("reads each seat in first-turn order, a dartless turn as three darts", () => {
    expect(seatFiguresOf(turns)).toEqual([
      { participantId: "p2", average: "80.0", total: 160, tons: 1, best: 100 },
      { participantId: "p1", average: "180.0", total: 180, tons: 1, best: 180 },
    ]);
  });

  it("draws a bar per turn against a 180 visit", () => {
    expect(turnBarsOf(turns, 0).map(({ tone }) => tone)).toEqual([
      "selected",
      "ton",
      "ton",
    ]);
    expect(turnBarsOf([turn("p1", 90)], null)[0].heightPercent).toBe(50);
    expect(turnBarsOf([turn("p1", -20)], null)[0].heightPercent).toBe(0);
    expect(averageBarPercentOf([])).toBe(0);
    expect(averageBarPercentOf([turn("p1", 0), turn("p1", 180)])).toBe(50);
  });

  it("stamps no heat for a turn without located darts", () => {
    expect(replayHeatStamps(turns)).toEqual([]);
  });
});

describe("the turn view", () => {
  it("shows the stored total whatever the fold made of it", () => {
    expect(storedTurnView(turn("p1", 26))).toEqual({ darts: [], total: 26 });
  });

  it("leaves a turn its presenter throws on without cells", () => {
    const presenter = {
      turn: vi.fn(() => {
        throw new Error("no such seat");
      }),
    } as unknown as ReplayPresenter;
    expect(presenterCells(fold, presenter, 0)).toEqual([]);
    expect(presenter.turn).toHaveBeenCalledOnce();
    expect(presenterCells(fold, presenter, 9)).toEqual([]);
    expect(presenterCells(fold, null, 0)).toEqual([]);
    expect(presenterSessionLine(null, presenter)).toBeNull();
  });

  it("names the thrower only when several seats played", () => {
    const view = { index: 1, seat: "Levi" } as ReplayTurnView;
    expect(selectedTurnView(view, "Leg 1", 9, true).label).toBe(
      "Leg 1 · Turn 2 / 9 · Levi",
    );
    expect(selectedTurnView(view, null, 9, false).label).toBe("Turn 2 / 9");
  });
});

describe("the store's readouts", () => {
  it("share no name, so neither overrides the other", () => {
    const names = [replayReadouts, replayTurnReadouts].flatMap((part) =>
      Object.keys(part),
    );
    expect(new Set(names).size).toBe(names.length);
  });

  it("are blank before a session loads", () => {
    const store = { header: null, turns: [], selectedIndex: null };
    expect(replayReadouts.caption.call(store as never, "UTC")).toBe("");
    expect(() => replayTurnReadouts.turnView.call(store as never, 0)).toThrow(
      RangeError,
    );
  });
});
