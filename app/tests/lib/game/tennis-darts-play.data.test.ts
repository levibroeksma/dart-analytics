import { describe, it, expect, vi } from "vitest";

vi.mock("@client/api/sessions", () => ({
  appendBatch: vi.fn(),
  completeSession: vi.fn(),
  fetchActiveSessions: vi.fn(),
  createSession: vi.fn(),
}));

import { tennisDartsPlay } from "@lib/game/tennis-darts-play.data";
import { TennisDartsEngine } from "@modules/game/tennis-darts.engine.module";
import type {
  TennisDartsPlayContext,
  TennisDartsResultsSnapshot,
  TennisDartsSnapshot,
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
  sets: 3,
  seats: SEATS,
} as unknown as Seated<TennisDartsSnapshot>;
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
const ace = dart(20, "DOUBLE");
/** Three server misses and a receiver visit worth 6 in either half: the receiver's point. */
const lost = [miss, miss, miss, dart(5, "SINGLE"), dart(1, "SINGLE"), miss];

function contextAfter(
  darts: DartObservation[],
  resultsSnapshot: TennisDartsResultsSnapshot | null = null,
) {
  const engine = new TennisDartsEngine(SNAPSHOT);
  for (const observation of darts) engine.record(observation);
  const facts = engine.facts();
  return {
    ...tennisDartsPlay(),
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
  } as unknown as TennisDartsPlayContext;
}

describe("tennisDartsPlay readouts", () => {
  it("shows the set, the half and who serves before a dart", () => {
    const ctx = contextAfter([]);
    expect(ctx.subtitle()).toBe("Set 1 of 3 · Games 0–0");
    expect(ctx.halfLabel()).toBe("Left half");
    expect(ctx.halfNumbers()).toEqual([5, 12, 9, 14, 11, 8, 16, 7, 19]);
    expect(ctx.pointCaption()).toBe("Serving");
    expect(ctx.pointLabelFor("p1")).toBe("Love");
    expect(ctx.visitLabelFor("p1")).toBe("–");
  });

  it("names the total the receiver has to beat, and each seat's call", () => {
    const ctx = contextAfter([
      ace,
      dart(1, "TREBLE"),
      dart(18, "SINGLE"),
      miss,
    ]);
    expect(ctx.halfLabel()).toBe("Right half");
    expect(ctx.halfNumbers()).toContain(18);
    expect(ctx.pointCaption()).toBe("To beat 21");
    expect(ctx.pointLabelFor("p1")).toBe("15");
    expect(ctx.pointLabelFor("p2")).toBe("Love");
    expect(ctx.visitLabelFor("p1")).toBe("21");
  });

  it("calls deuce and advantage, then counts games and sets", () => {
    const deuce = contextAfter([ace, ace, ace, ...lost, ...lost, ...lost]);
    expect(deuce.pointCaption()).toBe("Deuce");
    expect(deuce.pointLabelFor("p1")).toBe("40");
    const advantage = contextAfter([
      ace,
      ace,
      ace,
      ...lost,
      ...lost,
      ...lost,
      ace,
    ]);
    expect(advantage.pointCaption()).toBe("Ad You");
    expect(advantage.pointLabelFor("p1")).toBe("Ad");
    expect(advantage.pointLabelFor("p2")).toBe("40");
    const game = contextAfter([ace, ace, ace, ace]);
    expect(game.gamesLabelFor("p1")).toBe("1");
    expect(game.setsLabelFor("p1")).toBe("0");
    expect(game.subtitle()).toBe("Set 1 of 3 · Games 1–0");
    expect(game.pointCaption()).toBe("Serving");
  });

  it("counts tiebreak points as plain numbers", () => {
    const tiebreak = contextAfter([...Array(24).fill(ace), ace]);
    expect(tiebreak.subtitle()).toBe("Set 1 of 3 · Tiebreak");
    expect(tiebreak.pointLabelFor("p1")).toBe("1");
    expect(tiebreak.pointLabelFor("p2")).toBe("0");
  });

  it("marks darts in the half and the server's Ace as hits", () => {
    const ctx = contextAfter([dart(5, "SINGLE"), dart(1, "SINGLE")]);
    expect(ctx.previewSegments().map((segment) => segment.status)).toEqual([
      "hit",
      "miss",
      "empty",
    ]);
    const aced = contextAfter([ace]);
    expect(aced.previewSegments()[0].status).toBe("hit");
  });

  it("is blank before the config loads", () => {
    const ctx = contextAfter([]);
    ctx.$store.game.configSnapshot = null;
    expect(ctx.subtitle()).toBe("");
    expect(ctx.halfLabel()).toBe("");
    expect(ctx.pointCaption()).toBe("");
    expect(ctx.halfNumbers()).toHaveLength(9);
  });

  it("names the match score once a seat takes the deciding set", () => {
    const twoGames = [ace, ace, ace, ace, ...lost, ...lost, ...lost, ...lost];
    const won = contextAfter(Array(4).fill(twoGames).flat());
    expect(won.state()?.status).toBe("COMPLETE");
    expect(won.subtitle()).toBe("Match · Sets 2–0");
    expect(won.pointCaption()).toBe("");
  });

  it("lists standings with the match winner on top", () => {
    const row = (participantRef: string, won: boolean, sets: number) => ({
      participantRef,
      sideKey: participantRef,
      won,
      sets,
      setGames: [sets ? 4 : 2],
      gamesWon: 6,
      pointsWon: 30,
      aces: 2,
    });
    const ctx = contextAfter([], {
      status: "COMPLETE",
      winningSideKey: "B",
      seats: [row("p1", false, 0), row("p2", true, 2)],
    } as unknown as TennisDartsResultsSnapshot);
    expect(
      ctx.standings().map((s) => [s.place, s.name, s.sets, s.winner]),
    ).toEqual([
      ["1st", "Sam", 2, true],
      ["2nd", "You", 0, false],
    ]);
    expect(ctx.resultsTitle()).toBe("Sam wins!");
  });
});
