import { describe, it, expect, vi } from "vitest";

vi.mock("@client/api/sessions", () => ({
  appendBatch: vi.fn(),
  completeSession: vi.fn(),
  fetchActiveSessions: vi.fn(),
  createSession: vi.fn(),
}));

import { steeplechasePlay } from "@lib/game/steeplechase-play.data";
import { SteeplechaseEngine } from "@modules/game/steeplechase.engine.module";
import type {
  Seated,
  SteeplechasePlayContext,
  SteeplechaseResultsSnapshot,
  SteeplechaseSnapshot,
} from "@lib/types";
import type { DartObservation, DartZoneKey } from "@modules/types";

const SEATS = ["You", "Sam", "Jo"].map((displayName, index) => ({
  participantRef: `p${index + 1}`,
  displayName,
  sideKey: "ABC"[index]!,
  participantTypeKey: index === 0 ? ("PLAYER" as const) : ("GUEST" as const),
}));

const SNAPSHOT = { seats: SEATS } as unknown as Seated<SteeplechaseSnapshot>;

const dart = (
  hitTargetNumber: number | null,
  hitZoneKey: DartZoneKey,
): DartObservation => ({
  hitTargetNumber,
  hitZoneKey,
  locationX: null,
  locationY: null,
});
const inner = (n: number) => dart(n, "INNER_SINGLE");
const miss = dart(null, "MISS");

function contextAfter(
  darts: DartObservation[],
  resultsSnapshot: SteeplechaseResultsSnapshot | null = null,
) {
  const engine = new SteeplechaseEngine(SNAPSHOT);
  for (const observation of darts) engine.record(observation);
  const facts = engine.facts();
  return {
    ...steeplechasePlay(),
    resultsSnapshot,
    $store: {
      game: {
        configSnapshot: SNAPSHOT,
        stages: facts.stages,
        turns: facts.turns,
        seats: SEATS,
      },
    },
  } as unknown as SteeplechasePlayContext;
}

describe("steeplechasePlay readouts", () => {
  it("shows the thrower's segment, what clears it and the course", () => {
    const ctx = contextAfter([inner(20), miss, miss, miss]);
    expect(ctx.subtitle()).toBe("3 running");
    expect(ctx.targetLabel()).toBe("20");
    expect(ctx.targetCaption()).toBe("Inner single clears");
    expect(ctx.courseCell(0)).toBe("current");
    expect(ctx.courseCell(1)).toBe("ahead");
    expect(contextAfter([inner(20)]).targetLabelFor("p1")).toBe("1");
    expect(contextAfter([inner(20)]).courseCell(0)).toBe("current");
  });

  it("captions a fence and the bull", () => {
    const toFence = [20, 1, 18, 4].flatMap((n) => [
      inner(n),
      miss,
      miss,
      miss,
      miss,
      miss,
      miss,
    ]);
    const ctx = contextAfter(toFence);
    expect(ctx.targetLabel()).toBe("13");
    expect(ctx.targetCaption()).toBe("Fence · treble clears");
  });

  it("reads each seat's strikes and segments cleared", () => {
    const ctx = contextAfter([miss, miss, miss, inner(20)]);
    expect(ctx.strikesLabelFor("p1")).toBe("1/3");
    expect(ctx.clearedLabelFor("p2")).toBe("1/21");
    expect(ctx.strikesLabel()).toBe("0/3");
  });

  it("previews a clearing dart as a hit", () => {
    const ctx = contextAfter([miss, inner(20)]);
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
    expect(ctx.targetCaption()).toBe("");
    expect(ctx.courseCell(0)).toBe("loading");
  });

  it("lists standings furthest first with the winner on top", () => {
    const row = (participantRef: string, cleared: number, status: string) => ({
      participantRef,
      sideKey: participantRef,
      reached: String(cleared),
      cleared,
      status,
      outOrder: status === "OUT" ? 1 : null,
      visits: 4,
    });
    const ctx = contextAfter([], {
      status: "COMPLETE",
      winningSideKey: "B",
      seats: [
        row("p1", 3, "OUT"),
        row("p2", 21, "FINISHED"),
        row("p3", 6, "IN_PROGRESS"),
      ],
    } as unknown as SteeplechaseResultsSnapshot);
    expect(
      ctx.standings().map((s) => [s.place, s.name, s.state, s.winner]),
    ).toEqual([
      ["1st", "Sam", "Won", true],
      ["2nd", "Jo", "In", false],
      ["3rd", "You", "Out", false],
    ]);
    expect(ctx.resultsTitle()).toBe("Sam wins!");
  });
});
