import { describe, it, expect, vi } from "vitest";

vi.mock("@client/api/sessions", () => ({
  appendBatch: vi.fn(),
  completeSession: vi.fn(),
  fetchActiveSessions: vi.fn(),
  createSession: vi.fn(),
}));

import { shoveHapennyPlay } from "@lib/game/shove-hapenny-play.data";
import { ShoveHapennyEngine } from "@modules/game/shove-hapenny.engine.module";
import type {
  ShoveHapennyPlayContext,
  ShoveHapennyResultsSnapshot,
  ShoveHapennySnapshot,
  Seated,
} from "@lib/types";
import type { DartObservation, DartZoneKey } from "@modules/types";

const SEATS = ["You", "Sam"].map((displayName, index) => ({
  participantRef: `p${index + 1}`,
  displayName,
  sideKey: "AB"[index]!,
  participantTypeKey: index === 0 ? ("PLAYER" as const) : ("GUEST" as const),
}));

const SNAPSHOT = { seats: SEATS } as unknown as Seated<ShoveHapennySnapshot>;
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
  resultsSnapshot: ShoveHapennyResultsSnapshot | null = null,
) {
  const engine = new ShoveHapennyEngine(SNAPSHOT);
  for (const observation of darts) engine.record(observation);
  const facts = engine.facts();
  return {
    ...shoveHapennyPlay(),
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
  } as unknown as ShoveHapennyPlayContext;
}

describe("shoveHapennyPlay readouts", () => {
  it("shows the thrower's nine beds once the visit passes", () => {
    const ctx = contextAfter([treble(3), dart(9, "DOUBLE"), miss]);
    expect(ctx.subtitle()).toBe("Beds 1–9 · surplus gifted");
    expect(ctx.targetLabel()).toBe("0/9");
    expect(ctx.targetCaption()).toBe("Sam's beds · 9 to close");
    expect(ctx.ladder().map((cell) => cell.label)).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
    ]);
  });

  it("reads each seat's beds closed, marks and gifts", () => {
    const ctx = contextAfter([treble(3), treble(3), miss]);
    expect(ctx.closedLabelFor("p1")).toBe("1/9");
    expect(ctx.marksLabelFor("p1")).toBe("3/27");
    expect(ctx.giftedLabelFor("p1")).toBe("3");
    expect(ctx.marksLabelFor("p2")).toBe("3/27");
    expect(ctx.closedLabel()).toBe("1/9");
  });

  it("previews bed darts as hits and lights the thrower's beds", () => {
    const ctx = contextAfter([treble(3), dart(9, "DOUBLE"), treble(20)]);
    expect(ctx.previewSegments().map((segment) => segment.status)).toEqual([
      "hit",
      "hit",
      "miss",
    ]);
    const before = contextAfter([treble(3), dart(9, "DOUBLE")]);
    expect(before.ladder()[2]).toEqual({
      label: "3",
      state: "closed",
      marks: 3,
    });
    expect(before.ladder()[8]).toEqual({
      label: "9",
      state: "current",
      marks: 2,
    });
    expect(before.ladder()[0]).toEqual({
      label: "1",
      state: "ahead",
      marks: 0,
    });
  });

  it("is blank, with loading bed cells, before the config loads", () => {
    const ctx = contextAfter([]);
    ctx.$store.game.configSnapshot = null;
    expect(ctx.subtitle()).toBe("");
    expect(ctx.targetLabel()).toBe("");
    expect(ctx.targetCaption()).toBe("");
    expect(ctx.ladder()).toHaveLength(9);
    expect(ctx.ladder()[0].state).toBe("loading");
  });

  it("lists standings with the seat that closed all nine on top", () => {
    const row = (participantRef: string, closed: number, marks: number) => ({
      participantRef,
      sideKey: participantRef,
      closed,
      marks,
      gifted: 2,
      lost: 0,
      darts: 30,
      beds: 9,
    });
    const ctx = contextAfter([], {
      status: "COMPLETE",
      winningSideKey: "p2",
      seats: [row("p1", 7, 24), row("p2", 9, 27)],
    } as unknown as ShoveHapennyResultsSnapshot);
    expect(
      ctx.standings().map((s) => [s.place, s.name, s.closedLabel, s.winner]),
    ).toEqual([
      ["1st", "Sam", "9/9", true],
      ["2nd", "You", "7/9", false],
    ]);
  });
});
