import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@client/api/sessions", () => ({
  appendBatch: vi.fn(),
  completeSession: vi.fn(),
  fetchActiveSessions: vi.fn(),
  createSession: vi.fn(),
}));
vi.mock("@lib/game/play-lifecycle", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@lib/game/play-lifecycle")>()),
  playCommitDart: vi.fn(),
}));

import { playCommitDart } from "@lib/game/play-lifecycle";
import { neighboursPlay } from "@lib/game/neighbours-play.data";
import { NeighboursEngine } from "@modules/game/neighbours.engine.module";
import type {
  NeighboursPlayContext,
  NeighboursResultsSnapshot,
  NeighboursSnapshot,
  Seated,
} from "@lib/types";
import type { DartObservation, DartZoneKey } from "@modules/types";

const SEATS = ["You", "Sam"].map((displayName, index) => ({
  participantRef: `p${index + 1}`,
  displayName,
  sideKey: "AB"[index]!,
  participantTypeKey: index === 0 ? ("PLAYER" as const) : ("GUEST" as const),
}));

const SNAPSHOT = { seats: SEATS } as unknown as Seated<NeighboursSnapshot>;
const dart = (
  hitTargetNumber: number | null,
  hitZoneKey: DartZoneKey = "INNER_SINGLE",
  picks?: number[],
): DartObservation => ({
  hitTargetNumber,
  hitZoneKey,
  locationX: null,
  locationY: null,
  ...(picks && { picks }),
});
const miss = dart(null, "MISS");
const sentPicks = () =>
  vi
    .mocked(playCommitDart)
    .mock.calls.map(([, sent]) => (sent as DartObservation).picks);

function contextAfter(
  darts: DartObservation[],
  resultsSnapshot: NeighboursResultsSnapshot | null = null,
) {
  const engine = new NeighboursEngine(SNAPSHOT);
  for (const observation of darts) engine.record(observation);
  const facts = engine.facts();
  return {
    ...neighboursPlay(),
    engine,
    finished: false,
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
  } as unknown as NeighboursPlayContext;
}

beforeEach(() => {
  vi.mocked(playCommitDart).mockClear();
});

describe("neighboursPlay readouts", () => {
  it("is blank before the state folds", () => {
    const ctx = {
      ...neighboursPlay(),
      resultsSnapshot: null,
      hiddenTurnKey: null,
      $store: { game: { configSnapshot: null, turns: [], seats: SEATS } },
    } as unknown as NeighboursPlayContext;
    expect(ctx.subtitle()).toBe("");
    expect(ctx.cardLabel()).toBe("");
    expect(ctx.cardCaption()).toBe("");
    expect(ctx.cardCells()).toEqual([]);
  });

  it("opens with all 23 targets open and three throws", () => {
    const ctx = contextAfter([]);
    expect(ctx.subtitle()).toBe("23 targets · any order");
    expect(ctx.cardLabel()).toBe("23 targets open");
    expect(ctx.cardCaption()).toBe("3 throws left");
    expect(
      ctx
        .cardCells()
        .map((cell) => cell.label)
        .slice(18),
    ).toEqual(["19", "20", "RB", "GB", "T20"]);
  });

  it("marks the thrower's cells and counts the throws left", () => {
    const ctx = contextAfter([dart(6, "TREBLE")]);
    expect(ctx.cardLabel()).toBe("20 targets open");
    expect(
      ctx
        .cardCells()
        .filter((cell) => cell.state === "marked")
        .map((cell) => cell.target),
    ).toEqual([6, 10, 13]);
    expect(ctx.cardCaption()).toBe("2 throws left");
  });

  it("records a dart that offers no choice at once, with any forced picks", async () => {
    const ctx = contextAfter([dart(13)]);
    await ctx.commitDart(dart(4));
    await ctx.commitDart(dart(6, "DOUBLE"));
    expect(sentPicks()).toEqual([undefined, [10]]);
    expect(ctx.pending).toBeNull();
  });

  it("holds a Double until the player picks a neighbour", async () => {
    const ctx = contextAfter([]);
    await ctx.commitDart(dart(6, "DOUBLE"));
    expect(playCommitDart).not.toHaveBeenCalled();
    expect(ctx.cardCaption()).toBe("Double · pick a neighbour");
    expect(
      ctx
        .cardCells()
        .filter((cell) => cell.state === "option")
        .map((cell) => cell.target),
    ).toEqual([10, 13]);
    await ctx.commitDart(dart(1));
    await ctx.tapCell(20);
    expect(playCommitDart).not.toHaveBeenCalled();
    await ctx.tapCell(13);
    expect(sentPicks()).toEqual([[13]]);
    expect(ctx.pending).toBeNull();
  });

  it("takes a Red Bull's two picks, and a second tap takes one back", async () => {
    const ctx = contextAfter([]);
    await ctx.commitDart(dart(25, "INNER_BULL"));
    expect(ctx.cardCaption()).toBe("Red Bull · pick 2 numbers");
    await ctx.tapCell(3);
    expect(ctx.cardCells()[2].state).toBe("picked");
    expect(ctx.cardCaption()).toBe("Red Bull · pick 1 number");
    await ctx.tapCell(3);
    await ctx.tapCell(5);
    await ctx.tapCell(17);
    expect(sentPicks()).toEqual([[5, 17]]);
  });

  it("reads each seat's targets marked and darts thrown", () => {
    const ctx = contextAfter([dart(6, "TREBLE"), dart(25, "OUTER_BULL", [1])]);
    expect(ctx.targetsLabelFor("p1")).toBe("5");
    expect(ctx.dartsLabelFor("p1")).toBe("2");
    expect(ctx.targetsLabelFor("p2")).toBe("0");
  });

  it("previews a dart that marked a target as a hit", () => {
    expect(
      contextAfter([dart(6), dart(6), miss])
        .previewSegments()
        .map((each) => each.status),
    ).toEqual(["hit", "miss", "miss"]);
  });

  it("lists standings with the winner on top", () => {
    const row = (participantRef: string, targets: number, won: boolean) => ({
      participantRef,
      sideKey: participantRef,
      won,
      targets,
      darts: 30,
    });
    const ctx = contextAfter([], {
      status: "COMPLETE",
      winningSideKey: "p2",
      seats: [row("p1", 17, false), row("p2", 23, true)],
    } as unknown as NeighboursResultsSnapshot);
    expect(
      ctx.standings().map((s) => [s.place, s.name, s.targets, s.winner]),
    ).toEqual([
      ["1st", "Sam", 23, true],
      ["2nd", "You", 17, false],
    ]);
  });
});
