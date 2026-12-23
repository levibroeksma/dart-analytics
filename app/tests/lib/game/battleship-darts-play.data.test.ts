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
import { battleshipDartsPlay } from "@lib/game/battleship-darts-play.data";
import { BattleshipDartsEngine } from "@modules/game/battleship-darts.engine.module";
import type {
  BattleshipDartsPlayContext,
  BattleshipDartsResultsSnapshot,
  BattleshipDartsSnapshot,
  Seated,
} from "@lib/types";
import type {
  DartDeclarationKey,
  DartObservation,
  DartZoneKey,
} from "@modules/types";

const SEATS = ["You", "Sam"].map((displayName, index) => ({
  participantRef: `p${index + 1}`,
  displayName,
  sideKey: "AB"[index]!,
  participantTypeKey: index === 0 ? ("PLAYER" as const) : ("GUEST" as const),
}));

const SNAPSHOT = { seats: SEATS } as unknown as Seated<BattleshipDartsSnapshot>;
const dart = (
  declaredResultKey: DartDeclarationKey | null = null,
  hitZoneKey: DartZoneKey = "TREBLE",
): DartObservation => ({
  hitTargetNumber: hitZoneKey === "MISS" ? null : 20,
  hitZoneKey,
  locationX: null,
  locationY: null,
  ...(declaredResultKey && { declaredResultKey }),
});
const miss = dart("MISS");

function contextAfter(
  darts: DartObservation[],
  resultsSnapshot: BattleshipDartsResultsSnapshot | null = null,
) {
  const engine = new BattleshipDartsEngine(SNAPSHOT);
  for (const observation of darts) engine.record(observation);
  const facts = engine.facts();
  return {
    ...battleshipDartsPlay(),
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
  } as unknown as BattleshipDartsPlayContext;
}

beforeEach(() => {
  vi.mocked(playCommitDart).mockClear();
});

describe("battleshipDartsPlay readouts", () => {
  it("is blank before the state folds", () => {
    const ctx = {
      ...battleshipDartsPlay(),
      resultsSnapshot: null,
      hiddenTurnKey: null,
      $store: { game: { configSnapshot: null, turns: [], seats: SEATS } },
    } as unknown as BattleshipDartsPlayContext;
    expect(ctx.subtitle()).toBe("");
    expect(ctx.fleetLabel()).toBe("");
    expect(ctx.fleetCaption()).toBe("");
    expect(ctx.shipChips()).toEqual([]);
  });

  it("opens with the full fleet afloat and every ship open to call", () => {
    const ctx = contextAfter([]);
    expect(ctx.subtitle()).toBe("First to sink 8");
    expect(ctx.fleetLabel()).toBe("8 ships afloat");
    expect(ctx.fleetCaption()).toBe("Miss · tap a ship for a hit");
    expect(ctx.shipChips().map((chip) => [chip.label, chip.afloat])).toEqual([
      ["Carrier", 1],
      ["Frigate", 1],
      ["Cruiser", 1],
      ["Destroyer", 2],
      ["Submarine", 3],
    ]);
  });

  it("steps a ship from hit to sunk to cleared", () => {
    const ctx = contextAfter([]);
    ctx.tapShip("CRUISER");
    expect(ctx.shipChips()[2].state).toBe("hit");
    expect(ctx.fleetCaption()).toBe("Hit · Cruiser");
    ctx.tapShip("CRUISER");
    expect(ctx.shipChips()[2].state).toBe("sunk");
    expect(ctx.fleetCaption()).toBe("Hit and sunk · Cruiser");
    ctx.tapShip("CRUISER");
    expect(ctx.call).toBeNull();
    ctx.tapShip("CRUISER");
    ctx.tapShip("FRIGATE");
    expect(ctx.call).toEqual({ ship: "FRIGATE", sunk: false });
  });

  it("sends the call with the dart, a miss with none, and a bull as a miss", async () => {
    const ctx = contextAfter([]);
    ctx.tapShip("SUBMARINE");
    ctx.tapShip("SUBMARINE");
    await ctx.commitDart(dart());
    await ctx.commitDart(dart());
    ctx.tapShip("FRIGATE");
    await ctx.commitDart(dart(null, "INNER_BULL"));
    expect(
      vi
        .mocked(playCommitDart)
        .mock.calls.map(
          ([, sent]) => (sent as DartObservation).declaredResultKey,
        ),
    ).toEqual(["SUNK_SUBMARINE", "MISS", "MISS"]);
    expect(ctx.call).toBeNull();
  });

  it("marks a ship type gone once every one is sunk", () => {
    const ctx = contextAfter([dart("SUNK_FRIGATE")]);
    expect(ctx.fleetLabel()).toBe("7 ships afloat");
    expect(ctx.shipChips()[1].state).toBe("gone");
    ctx.tapShip("FRIGATE");
    expect(ctx.call).toBeNull();
  });

  it("reads each seat's ships sunk and hit rate", () => {
    const ctx = contextAfter([
      dart("SUNK_SUBMARINE"),
      dart("HIT_CRUISER"),
      miss,
    ]);
    expect(ctx.sunkLabelFor("p1")).toBe("1");
    expect(ctx.rateLabelFor("p1")).toBe("67%");
    expect(ctx.rateLabelFor("p2")).toBe("–");
  });

  it("previews a declared hit or sink as a hit, anything else as a miss", () => {
    expect(
      contextAfter([dart("HIT_CRUISER"), miss])
        .previewSegments()
        .map((each) => each.status),
    ).toEqual(["hit", "miss", "empty"]);
  });

  it("lists standings with the winner on top", () => {
    const row = (participantRef: string, sunk: number, won: boolean) => ({
      participantRef,
      sideKey: participantRef,
      won,
      sunk,
      hits: 12,
      darts: 30,
    });
    const ctx = contextAfter([], {
      status: "COMPLETE",
      winningSideKey: "p2",
      seats: [row("p1", 5, false), row("p2", 8, true)],
    } as unknown as BattleshipDartsResultsSnapshot);
    expect(
      ctx.standings().map((s) => [s.place, s.name, s.sunk, s.winner]),
    ).toEqual([
      ["1st", "Sam", 8, true],
      ["2nd", "You", 5, false],
    ]);
  });
});
