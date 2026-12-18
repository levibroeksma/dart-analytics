import { describe, it, expect, vi } from "vitest";

vi.mock("@client/api/sessions", () => ({
  appendBatch: vi.fn(),
  completeSession: vi.fn(),
  fetchActiveSessions: vi.fn(),
  createSession: vi.fn(),
}));

import { shootOutPlay } from "@lib/game/shoot-out-play.data";
import { ShootOutEngine } from "@modules/game/shoot-out.engine.module";
import type {
  Seated,
  ShootOutPlayContext,
  ShootOutResultsSnapshot,
  ShootOutSnapshot,
} from "@lib/types";
import type { DartObservation, DartZoneKey } from "@modules/types";

const SEATS = ["You", "Sam", "Jo"].map((displayName, index) => ({
  participantRef: `p${index + 1}`,
  displayName,
  sideKey: "ABC"[index]!,
  participantTypeKey: index === 0 ? ("PLAYER" as const) : ("GUEST" as const),
}));

const SNAPSHOT = { seats: SEATS } as unknown as Seated<ShootOutSnapshot>;

const dart = (
  hitTargetNumber: number | null,
  hitZoneKey: DartZoneKey,
): DartObservation => ({
  hitTargetNumber,
  hitZoneKey,
  locationX: null,
  locationY: null,
});
const s = (n: number) => dart(n, "OUTER_SINGLE");
const miss = dart(null, "MISS");

function contextAfter(
  darts: DartObservation[],
  resultsSnapshot: ShootOutResultsSnapshot | null = null,
) {
  const engine = new ShootOutEngine(SNAPSHOT);
  for (const observation of darts) engine.record(observation);
  const facts = engine.facts();
  return {
    ...shootOutPlay(),
    resultsSnapshot,
    $store: {
      game: {
        configSnapshot: SNAPSHOT,
        stages: facts.stages,
        turns: facts.turns,
        seats: SEATS,
      },
    },
  } as unknown as ShootOutPlayContext;
}

describe("shootOutPlay readouts", () => {
  it("shows the open count, the visit multiplier and the open numbers", () => {
    const ctx = contextAfter([s(20), s(19), miss, s(1)]);
    expect(ctx.subtitle()).toBe("17 open");
    expect(ctx.openCountLabel()).toBe("17");
    expect(ctx.multiplierCaption()).toBe("Each hit ×18");
    expect(ctx.isOpen(20)).toBe(false);
    expect(ctx.isOpen(2)).toBe(true);
  });

  it("reads the active seat's total, open visit points and numbers closed", () => {
    const ctx = contextAfter([s(20), s(19), miss, s(1)]);
    expect(ctx.totalLabel()).toBe("0");
    expect(ctx.visitLabel()).toBe("18");
    expect(ctx.closedLabel()).toBe("1");
    expect(ctx.totalLabelFor("p1")).toBe("40");
    expect(ctx.closedLabelFor("p1")).toBe("2");
  });

  it("previews the open visit's darts as hits or misses", () => {
    const ctx = contextAfter([s(20), miss, miss, s(20), s(19)]);
    (ctx as unknown as { hiddenTurnKey: string | null }).hiddenTurnKey = null;
    expect(ctx.previewSegments().map((segment) => segment.status)).toEqual([
      "miss",
      "hit",
      "empty",
    ]);
  });

  it("is blank before the config loads", () => {
    const ctx = contextAfter([]);
    ctx.$store.game.configSnapshot = null;
    expect(ctx.subtitle()).toBe("");
    expect(ctx.openCountLabel()).toBe("");
    expect(ctx.isOpen(5)).toBe(true);
  });

  it("lists standings highest first, tied totals sharing a place and no winner", () => {
    const row = (participantRef: string, total: number) => ({
      participantRef,
      sideKey: participantRef,
      total,
      closed: 1,
      visits: 2,
      best: total,
    });
    const ctx = contextAfter([], {
      status: "COMPLETE",
      winningSideKey: null,
      seats: [row("p1", 50), row("p2", 80), row("p3", 80)],
    } as unknown as ShootOutResultsSnapshot);
    expect(
      ctx.standings().map((s) => [s.place, s.name, s.total, s.winner]),
    ).toEqual([
      ["1st", "Sam", 80, false],
      ["1st", "Jo", 80, false],
      ["3rd", "You", 50, false],
    ]);
  });

  it("titles a tie without a winner", () => {
    const ctx = contextAfter([], {
      status: "TIE",
      winningSideKey: null,
      seats: [],
    } as unknown as ShootOutResultsSnapshot);
    expect(ctx.resultsTitle()).toBe("It's a tie");
  });

  it("has no standings before results", () => {
    expect(contextAfter([]).standings()).toEqual([]);
  });
});
