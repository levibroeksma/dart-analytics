import { describe, it, expect, vi } from "vitest";

vi.mock("@client/api/sessions", () => ({
  appendBatch: vi.fn(),
  completeSession: vi.fn(),
  fetchActiveSessions: vi.fn(),
  createSession: vi.fn(),
}));

import { lawnDartsPlay } from "@lib/game/lawn-darts-play.data";
import { LawnDartsEngine } from "@modules/game/lawn-darts.engine.module";
import type {
  LawnDartsPlayContext,
  LawnDartsResultsSnapshot,
  LawnDartsSnapshot,
  Seated,
} from "@lib/types";
import type { DartObservation, DartZoneKey } from "@modules/types";

const SEATS = ["You", "Sam"].map((displayName, index) => ({
  participantRef: `p${index + 1}`,
  displayName,
  sideKey: "AB"[index]!,
  participantTypeKey: index === 0 ? ("PLAYER" as const) : ("GUEST" as const),
}));

const SNAPSHOT = { seats: SEATS } as unknown as Seated<LawnDartsSnapshot>;
const dart = (
  hitTargetNumber: number | null,
  hitZoneKey: DartZoneKey,
): DartObservation => ({
  hitTargetNumber,
  hitZoneKey,
  locationX: null,
  locationY: null,
});
const ringer = dart(25, "INNER_BULL");
const outer = dart(25, "OUTER_BULL");
const miss = dart(null, "MISS");
function contextAfter(
  darts: DartObservation[],
  resultsSnapshot: LawnDartsResultsSnapshot | null = null,
) {
  const engine = new LawnDartsEngine(SNAPSHOT);
  for (const observation of darts) engine.record(observation);
  const facts = engine.facts();
  return {
    ...lawnDartsPlay(),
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
  } as unknown as LawnDartsPlayContext;
}

describe("lawnDartsPlay readouts", () => {
  it("is blank before the state folds", () => {
    const ctx = {
      ...lawnDartsPlay(),
      resultsSnapshot: null,
      hiddenTurnKey: null,
      $store: { game: { configSnapshot: null, turns: [], seats: SEATS } },
    } as unknown as LawnDartsPlayContext;
    expect(ctx.subtitle()).toBe("");
    expect(ctx.scoreLabelFor("p1")).toBe("");
  });

  it("names the round and the exact target", () => {
    expect(contextAfter([]).subtitle()).toBe("Round 1 · Exactly 21");
    expect(contextAfter([ringer, miss, outer, miss]).subtitle()).toBe(
      "Round 2 · Exactly 21",
    );
  });

  it("shows a seat's ringers this round, then its total once the round settles", () => {
    const open = contextAfter([ringer, ringer, ringer]);
    expect(open.roundLabelFor("p1")).toBe("2");
    expect(open.roundLabelFor("p2")).toBe("1");
    expect(open.scoreLabelFor("p1")).toBe("0");
    const settled = contextAfter([ringer, ringer, ringer, miss]);
    expect(settled.scoreLabelFor("p1")).toBe("3");
    expect(settled.ringersLabelFor("p1")).toBe("2");
    expect(settled.ringersLabelFor("p2")).toBe("1");
    expect(settled.roundLabelFor("p1")).toBe("0");
  });

  it("previews two darts, a ringer as a hit and any other dart as a miss", () => {
    const ctx = contextAfter([ringer, outer]);
    expect(ctx.previewSegments().map((each) => each.status)).toEqual([
      "hit",
      "miss",
    ]);
  });

  it("lists standings with the winner on top", () => {
    const row = (participantRef: string, score: number, won: boolean) => ({
      participantRef,
      sideKey: participantRef,
      won,
      score,
      ringers: 9,
      busts: 1,
    });
    const ctx = contextAfter([], {
      status: "COMPLETE",
      winningSideKey: "p2",
      seats: [row("p1", 15, false), row("p2", 21, true)],
    } as unknown as LawnDartsResultsSnapshot);
    expect(
      ctx.standings().map((s) => [s.place, s.name, s.score, s.winner]),
    ).toEqual([
      ["1st", "Sam", 21, true],
      ["2nd", "You", 15, false],
    ]);
  });
});
