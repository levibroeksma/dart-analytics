import { describe, expect, it } from "vitest";
import { REPLAY_PRESENTERS } from "@lib/stats/replay-presenters";
import * as boardGames from "@lib/stats/replay-presenters/board-games";
import * as closingGames from "@lib/stats/replay-presenters/closing-games";
import * as doublesTraining from "@lib/stats/replay-presenters/doubles-training";
import {
  BINGO_DARTS,
  marksPresenter,
  MULLIGAN,
} from "@lib/stats/replay-presenters/marks";
import * as scoring from "@lib/stats/replay-presenters/scoring";
import {
  EMPTY_LINE,
  finalLine,
  hitsCell,
  progressLabel,
  seatIn,
  seatPresenter,
} from "@lib/stats/replay-presenters/shared";
import * as sports from "@lib/stats/replay-presenters/sports";
import * as survival from "@lib/stats/replay-presenters/survival";
import * as targetRuns from "@lib/stats/replay-presenters/target-runs";
import * as totalRaces from "@lib/stats/replay-presenters/total-races";
import * as turnOrder from "@lib/stats/replay-presenters/turn-order";
import type { ReplayStep } from "@lib/types";
import type { SeatState } from "@modules/types";

type ScoredSeat = SeatState & { total: number };

const state = (...totals: number[]) => ({
  seats: totals.map((total, at) => ({ participantRef: `p${at + 1}`, total })),
});

const step = (before: unknown, after: unknown) =>
  ({ turn: { participantRef: "p1" }, before, after }) as unknown as ReplayStep;

describe("the presenter files", () => {
  it.each([
    ["board-games", boardGames],
    ["closing-games", closingGames],
    ["doubles-training", doublesTraining],
    ["marks", { BINGO_DARTS, MULLIGAN }],
    ["scoring", scoring],
    ["sports", sports],
    ["survival", survival],
    ["target-runs", targetRuns],
    ["total-races", totalRaces],
    ["turn-order", turnOrder],
  ])("%s holds presenters the registry serves", (_file, presenters) => {
    const served = new Set(Object.values(REPLAY_PRESENTERS));
    const orphans = Object.entries(presenters).filter(
      ([, presenter]) => !served.has(presenter),
    );
    expect(orphans).toEqual([]);
  });

  it("draws no session line for a session without a turn", () => {
    expect(marksPresenter(7).session([], {} as never).entries).toEqual([]);
  });
});

describe("shared", () => {
  it("finds the named seat, and refuses a stranger", () => {
    expect(seatIn<ScoredSeat>(state(10, 20), "p2").total).toBe(20);
    expect(() => seatIn(state(10), "p9")).toThrow("No seat for participant p9");
  });

  it("reads an open seat as its target and a finished one as its status", () => {
    expect(progressLabel("IN_PROGRESS", "D20")).toBe("D20");
    expect(progressLabel("COMPLETE", "D20")).toBe("Complete");
    expect(hitsCell([true, false])).toMatchObject({ marks: ["hit", "miss"] });
  });

  it("reads each seat off the last step", () => {
    const steps = [
      step(state(0, 0), state(5, 0)),
      step(state(5, 0), state(5, 9)),
    ];
    const line = finalLine<ScoredSeat>(steps, "Total", (seat) => seat.total);
    expect(line.entries.map(({ value }) => value)).toEqual(["5", "9"]);
    expect(finalLine<ScoredSeat>([], "Total", () => 0)).toBe(EMPTY_LINE);
  });

  it("hands a presenter the thrower's seat before and after the visit", () => {
    const presenter = seatPresenter<ScoredSeat>(
      (prior, seat) => [["Points", seat.total - prior.total]],
      "Total",
      (seat) => seat.total,
    );
    expect(presenter.turn(step(state(40), state(100)), {} as never)).toEqual([
      { kind: "value", label: "Points", value: "60" },
    ]);
  });
});
