import { describe, it, expect, vi } from "vitest";

vi.mock("@client/api/sessions", () => ({
  appendBatch: vi.fn(),
  completeSession: vi.fn(),
  fetchActiveSessions: vi.fn(),
  createSession: vi.fn(),
}));

import { noughtsAndCrossesPlay } from "@lib/game/noughts-and-crosses-play.data";
import {
  NOUGHTS_AND_CROSSES_GRIDS,
  NoughtsAndCrossesEngine,
} from "@modules/game/noughts-and-crosses.engine.module";
import type {
  NoughtsAndCrossesPlayContext,
  NoughtsAndCrossesResultsSnapshot,
  NoughtsAndCrossesSnapshot,
  Seated,
} from "@lib/types";
import type { DartObservation, DartZoneKey } from "@modules/types";

const SEATS = ["You", "Sam"].map((displayName, index) => ({
  participantRef: `p${index + 1}`,
  displayName,
  sideKey: "AB"[index]!,
  participantTypeKey: index === 0 ? ("PLAYER" as const) : ("GUEST" as const),
}));

const SNAPSHOT = {
  seats: SEATS,
} as unknown as Seated<NoughtsAndCrossesSnapshot>;
const dart = (
  hitTargetNumber: number | null,
  hitZoneKey: DartZoneKey,
): DartObservation => ({
  hitTargetNumber,
  hitZoneKey,
  locationX: null,
  locationY: null,
});
const miss = dart(null, "MISS");
/** The dart that claims grid square `index`. */
const sq = (index: number) => {
  const square = NOUGHTS_AND_CROSSES_GRIDS.MIXED[index];
  return dart(square.number, square.zone);
};

function contextAfter(
  darts: DartObservation[],
  resultsSnapshot: NoughtsAndCrossesResultsSnapshot | null = null,
) {
  const engine = new NoughtsAndCrossesEngine(SNAPSHOT);
  for (const observation of darts) engine.record(observation);
  const facts = engine.facts();
  return {
    ...noughtsAndCrossesPlay(),
    resultsSnapshot,
    hiddenTurnKey: null,
    $store: {
      game: {
        configSnapshot: SNAPSHOT,
        stages: facts.stages,
        turns: facts.turns,
        seats: SEATS,
      },
    },
  } as unknown as NoughtsAndCrossesPlayContext;
}

describe("noughtsAndCrossesPlay readouts", () => {
  it("shows the grid with each claimed square's mark once the visit passes", () => {
    const ctx = contextAfter([sq(0), sq(4), miss]);
    expect(ctx.subtitle()).toBe("7 open · Sam throws ◯");
    expect(ctx.grid().map((cell) => cell.label)).toEqual([
      "T9",
      "Small 14",
      "D2",
      "T5",
      "Bull",
      "Small 17",
      "Large 6",
      "T7",
      "D1",
    ]);
    expect(ctx.grid()[0]).toEqual({ label: "T9", mark: "X", state: "claimed" });
    expect(ctx.grid()[1]).toEqual({
      label: "Small 14",
      mark: "",
      state: "open",
    });
  });

  it("reads each seat's squares, mark and darts", () => {
    const ctx = contextAfter([sq(0), sq(4), miss, sq(8)]);
    expect(ctx.claimedLabelFor("p1")).toBe("2");
    expect(ctx.markLabelFor("p1")).toBe("X");
    expect(ctx.dartsLabelFor("p1")).toBe("3");
    expect(ctx.claimedLabelFor("p2")).toBe("1");
    expect(ctx.markLabelFor("p2")).toBe("◯");
  });

  it("previews a dart in a square's exact bed as a hit and lights the winning line", () => {
    const ctx = contextAfter([sq(0), dart(9, "DOUBLE"), miss]);
    expect(ctx.previewSegments().map((segment) => segment.status)).toEqual([
      "hit",
      "miss",
      "miss",
    ]);
    const won = contextAfter([sq(0), sq(1), sq(2)]);
    expect(
      won
        .grid()
        .slice(0, 4)
        .map((cell) => cell.state),
    ).toEqual(["line", "line", "line", "open"]);
    expect(won.subtitle()).toBe("Three in a row");
    const full = contextAfter([
      sq(0),
      sq(2),
      sq(3),
      sq(1),
      sq(4),
      sq(5),
      sq(7),
      sq(8),
      miss,
      sq(6),
    ]);
    expect(full.subtitle()).toBe("Draw");
  });

  it("is blank, with loading squares, before the config loads", () => {
    const ctx = contextAfter([]);
    ctx.$store.game.configSnapshot = null;
    expect(ctx.subtitle()).toBe("");
    expect(ctx.grid()).toHaveLength(9);
    expect(ctx.grid()[0].state).toBe("loading");
  });

  it("lists standings with the line's maker on top, and a draw with no winner", () => {
    const row = (participantRef: string, mark: string, won: boolean) => ({
      participantRef,
      sideKey: participantRef,
      mark,
      won,
      claimed: 4,
      darts: 12,
    });
    const ctx = contextAfter([], {
      status: "COMPLETE",
      winningSideKey: "p2",
      seats: [row("p1", "X", false), row("p2", "O", true)],
    } as unknown as NoughtsAndCrossesResultsSnapshot);
    expect(
      ctx.standings().map((s) => [s.place, s.name, s.mark, s.winner]),
    ).toEqual([
      ["1st", "Sam", "◯", true],
      ["2nd", "You", "X", false],
    ]);
    const draw = contextAfter([], {
      status: "COMPLETE",
      winningSideKey: null,
      seats: [row("p1", "X", false), row("p2", "O", false)],
    } as unknown as NoughtsAndCrossesResultsSnapshot);
    expect(draw.standings().map((s) => [s.place, s.winner])).toEqual([
      ["1st", false],
      ["1st", false],
    ]);
    expect(draw.resultsTitle()).toBe("Draw");
  });
});
