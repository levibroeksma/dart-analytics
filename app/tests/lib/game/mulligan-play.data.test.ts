import { describe, it, expect, vi } from "vitest";

vi.mock("@client/api/sessions", () => ({
  appendBatch: vi.fn(),
  completeSession: vi.fn(),
  fetchActiveSessions: vi.fn(),
  createSession: vi.fn(),
}));

import { mulliganPlay } from "@lib/game/mulligan-play.data";
import { MulliganEngine } from "@modules/game/mulligan.engine.module";
import type {
  MulliganPlayContext,
  MulliganResultsSnapshot,
  MulliganSnapshot,
  Seated,
} from "@lib/types";
import type { DartObservation, DartZoneKey } from "@modules/types";

const SEATS = ["You", "Sam", "Jo"].map((displayName, index) => ({
  participantRef: `p${index + 1}`,
  displayName,
  sideKey: "ABC"[index]!,
  participantTypeKey: index === 0 ? ("PLAYER" as const) : ("GUEST" as const),
}));

const NUMBERS = [17, 14, 20, 9, 11, 3];
const SNAPSHOT = {
  numbers: NUMBERS,
  seats: SEATS,
} as unknown as Seated<MulliganSnapshot>;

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
  resultsSnapshot: MulliganResultsSnapshot | null = null,
) {
  const engine = new MulliganEngine(SNAPSHOT);
  for (const observation of darts) engine.record(observation);
  const facts = engine.facts();
  return {
    ...mulliganPlay(),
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
  } as unknown as MulliganPlayContext;
}

describe("mulliganPlay readouts", () => {
  it("shows the list, the thrower's target, what marks it and the ladder", () => {
    const ctx = contextAfter([treble(17), treble(17), miss]);
    expect(ctx.subtitle()).toBe("17 · 14 · 20 · 9 · 11 · 3");
    expect(ctx.targetLabel()).toBe("17");
    expect(ctx.targetCaption()).toBe("Treble 17 marks");
    expect(ctx.ladder().map((cell) => cell.state)).toEqual([
      "current",
      "ahead",
      "ahead",
      "ahead",
      "ahead",
      "ahead",
      "ahead",
    ]);
    expect(ctx.ladder()[6].label).toBe("B");
  });

  it("reads each seat's marks and numbers closed", () => {
    const ctx = contextAfter([treble(17), treble(17), treble(17)]);
    expect(ctx.targetLabelFor("p1")).toBe("14");
    expect(ctx.marksLabelFor("p1")).toBe("0/3");
    expect(ctx.closedLabelFor("p1")).toBe("1/6");
    expect(ctx.marksLabel()).toBe("0/3");
  });

  it("previews marks as hits, across a close mid-visit", () => {
    const ctx = contextAfter([
      treble(17),
      treble(17),
      miss,
      miss,
      miss,
      miss,
      miss,
      miss,
      miss,
      treble(17),
      treble(17),
    ]);
    expect(ctx.previewSegments().map((segment) => segment.status)).toEqual([
      "hit",
      "miss",
      "empty",
    ]);
    expect(ctx.ladder()[0]).toEqual({
      label: "17",
      state: "closed",
      marks: 3,
    });
    expect(ctx.ladder()[1].state).toBe("current");
  });

  it("is blank, with loading ladder cells, before the config loads", () => {
    const ctx = contextAfter([]);
    ctx.$store.game.configSnapshot = null;
    expect(ctx.subtitle()).toBe("");
    expect(ctx.targetCaption()).toBe("");
    expect(ctx.ladder()).toHaveLength(7);
    expect(ctx.ladder()[0].state).toBe("loading");
    expect(ctx.previewSegments().map((segment) => segment.status)).toEqual([
      "empty",
      "empty",
      "empty",
    ]);
  });

  it("lists standings with the winner on top", () => {
    const row = (
      participantRef: string,
      closed: number,
      marks: number,
      status: string,
    ) => ({
      participantRef,
      sideKey: participantRef,
      reached: "9",
      closed,
      marks,
      status,
      darts: 30,
      hits: 9,
    });
    const ctx = contextAfter([], {
      status: "COMPLETE",
      winningSideKey: "B",
      seats: [
        row("p1", 3, 1, "IN_PROGRESS"),
        row("p2", 6, 0, "FINISHED"),
        row("p3", 4, 0, "IN_PROGRESS"),
      ],
    } as unknown as MulliganResultsSnapshot);
    expect(
      ctx.standings().map((s) => [s.place, s.name, s.closedLabel, s.winner]),
    ).toEqual([
      ["1st", "Sam", "6/6", true],
      ["2nd", "Jo", "4/6", false],
      ["3rd", "You", "3/6", false],
    ]);
    expect(ctx.resultsTitle()).toBe("Sam wins!");
  });
});
