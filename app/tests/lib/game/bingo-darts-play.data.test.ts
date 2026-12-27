import { describe, it, expect, vi } from "vitest";

vi.mock("@client/api/sessions", () => ({
  appendBatch: vi.fn(),
  completeSession: vi.fn(),
  fetchActiveSessions: vi.fn(),
  createSession: vi.fn(),
}));

import { bingoDartsPlay } from "@lib/game/bingo-darts-play.data";
import { BingoDartsEngine } from "@modules/game/bingo-darts.engine.module";
import type {
  BingoDartsPlayContext,
  BingoDartsResultsSnapshot,
  BingoDartsSnapshot,
  Seated,
} from "@lib/types";
import type { DartObservation, DartZoneKey } from "@modules/types";

const SEATS = ["You", "Sam", "Jo"].map((displayName, index) => ({
  participantRef: `p${index + 1}`,
  displayName,
  sideKey: "ABC"[index]!,
  participantTypeKey: index === 0 ? ("PLAYER" as const) : ("GUEST" as const),
}));

const SNAPSHOT = {
  cards: [
    [3, 9, 11, 14, 17],
    [1, 2, 4, 5, 6],
    [7, 8, 10, 12, 13],
  ],
  seats: SEATS,
} as unknown as Seated<BingoDartsSnapshot>;

const dart = (
  hitTargetNumber: number | null,
  hitZoneKey: DartZoneKey,
): DartObservation => ({
  hitTargetNumber,
  hitZoneKey,
  locationX: null,
  locationY: null,
});
const treble = (n: number) => dart(n, "TREBLE");
const miss = dart(null, "MISS");

function contextAfter(
  darts: DartObservation[],
  resultsSnapshot: BingoDartsResultsSnapshot | null = null,
) {
  const engine = new BingoDartsEngine(SNAPSHOT);
  for (const observation of darts) engine.record(observation);
  const facts = engine.facts();
  return {
    ...bingoDartsPlay(),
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
  } as unknown as BingoDartsPlayContext;
}

describe("bingoDartsPlay readouts", () => {
  it("shows the thrower's card: closed, marked and untouched numbers", () => {
    const ctx = contextAfter([treble(3), dart(9, "DOUBLE"), miss]);
    expect(ctx.subtitle()).toBe("5 numbers · any order");
    expect(ctx.cardLabel()).toBe("0/5");
    expect(ctx.cardCaption()).toBe("Sam's card · 5 to close");
    expect(ctx.card().map((cell) => cell.label)).toEqual([
      "1",
      "2",
      "4",
      "5",
      "6",
    ]);
  });

  it("counts down the thrower's numbers left on the caption", () => {
    const ctx = contextAfter([
      treble(3),
      miss,
      miss,
      ...Array.from({ length: 6 }, () => miss),
    ]);
    expect(ctx.cardCaption()).toBe("You's card · 4 to close");
  });

  it("reads each seat's numbers closed, marks and darts", () => {
    const ctx = contextAfter([treble(3), dart(9, "DOUBLE"), miss]);
    expect(ctx.closedLabelFor("p1")).toBe("1/5");
    expect(ctx.marksLabelFor("p1")).toBe("5/15");
    expect(ctx.dartsLabelFor("p1")).toBe("3");
    expect(ctx.closedLabel()).toBe("0/5");
  });

  it("previews marks as hits and lights the thrower's cells", () => {
    const ctx = contextAfter([treble(3), dart(9, "DOUBLE")]);
    expect(ctx.previewSegments().map((segment) => segment.status)).toEqual([
      "hit",
      "hit",
      "empty",
    ]);
    expect(ctx.card().slice(0, 3)).toEqual([
      { label: "3", state: "closed", marks: 3 },
      { label: "9", state: "current", marks: 2 },
      { label: "11", state: "ahead", marks: 0 },
    ]);
  });

  it("is blank, with loading card cells, before the config loads", () => {
    const ctx = contextAfter([]);
    ctx.$store.game.configSnapshot = null;
    expect(ctx.subtitle()).toBe("");
    expect(ctx.cardLabel()).toBe("");
    expect(ctx.cardCaption()).toBe("");
    expect(ctx.card()).toHaveLength(5);
    expect(ctx.card()[0].state).toBe("loading");
    expect(ctx.previewSegments().map((segment) => segment.status)).toEqual([
      "empty",
      "empty",
      "empty",
    ]);
  });

  it("lists standings with the card winner on top", () => {
    const row = (
      participantRef: string,
      closed: number,
      marks: number,
      status: string,
    ) => ({
      participantRef,
      sideKey: participantRef,
      closed,
      marks,
      status,
      darts: 30,
      size: 5,
    });
    const ctx = contextAfter([], {
      status: "COMPLETE",
      winningSideKey: "p2",
      seats: [
        row("p1", 3, 11, "IN_PROGRESS"),
        row("p2", 5, 15, "COMPLETE"),
        row("p3", 4, 13, "IN_PROGRESS"),
      ],
    } as unknown as BingoDartsResultsSnapshot);
    expect(
      ctx.standings().map((s) => [s.place, s.name, s.closedLabel, s.winner]),
    ).toEqual([
      ["1st", "Sam", "5/5", true],
      ["2nd", "Jo", "4/5", false],
      ["3rd", "You", "3/5", false],
    ]);
  });

  it("titles the result with the seat that cleared its card", () => {
    const ctx = contextAfter([], {
      status: "COMPLETE",
      winningSideKey: "B",
      seats: [],
    } as unknown as BingoDartsResultsSnapshot);
    expect(ctx.resultsTitle()).toBe("Sam wins!");
  });
});
