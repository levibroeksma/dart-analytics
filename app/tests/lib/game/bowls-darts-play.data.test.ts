import { describe, it, expect, vi } from "vitest";

vi.mock("@client/api/sessions", () => ({
  appendBatch: vi.fn(),
  completeSession: vi.fn(),
  fetchActiveSessions: vi.fn(),
  createSession: vi.fn(),
}));

import { bowlsDartsPlay } from "@lib/game/bowls-darts-play.data";
import { BowlsDartsEngine } from "@modules/game/bowls-darts.engine.module";
import type {
  BowlsDartsPlayContext,
  BowlsDartsResultsSnapshot,
  BowlsDartsSnapshot,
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
  target: 21,
  seats: SEATS,
} as unknown as Seated<BowlsDartsSnapshot>;
const dart = (
  hitTargetNumber: number | null,
  hitZoneKey: DartZoneKey = "INNER_SINGLE",
): DartObservation => ({
  hitTargetNumber,
  hitZoneKey,
  locationX: null,
  locationY: null,
});
const miss = dart(null, "MISS");
function contextAfter(
  darts: DartObservation[],
  resultsSnapshot: BowlsDartsResultsSnapshot | null = null,
) {
  const engine = new BowlsDartsEngine(SNAPSHOT);
  for (const observation of darts) engine.record(observation);
  const facts = engine.facts();
  return {
    ...bowlsDartsPlay(),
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
  } as unknown as BowlsDartsPlayContext;
}

describe("bowlsDartsPlay readouts", () => {
  it("shows skeleton rows before the state folds", () => {
    const ctx = {
      ...bowlsDartsPlay(),
      resultsSnapshot: null,
      hiddenTurnKey: null,
      $store: { game: { configSnapshot: null, turns: [], seats: SEATS } },
    } as unknown as BowlsDartsPlayContext;
    expect(ctx.subtitle()).toBe("");
    expect(ctx.jackLabel()).toBe("");
    expect(ctx.endCaption()).toBe("");
    expect(ctx.endRows()).toHaveLength(2);
  });

  it("asks the jack thrower for the jack with every chip open", () => {
    const ctx = contextAfter([]);
    expect(ctx.subtitle()).toBe("End 1 · First to 21");
    expect(ctx.jackLabel()).toBe("Jack");
    expect(ctx.endCaption()).toBe("You to throw");
    expect(
      ctx
        .endRows()
        .map((row) => [row.name, row.initial, row.chips.map((c) => c.state)]),
    ).toEqual([
      ["You", "Y", ["open", "open", "open"]],
      ["Sam", "S", ["open", "open", "open"]],
    ]);
  });

  it("shows each seat's darts this end, dead ones as a dash, and who holds the end", () => {
    const ctx = contextAfter([dart(14, "TREBLE"), dart(11), miss, dart(17)]);
    expect(ctx.jackLabel()).toBe("Jack 14");
    expect(ctx.endRows()[1].chips).toEqual([
      { label: "11", state: "live" },
      { label: "–", state: "dead" },
      { label: "17", state: "live" },
    ]);
    expect(ctx.endCaption()).toBe("Holding · Sam +2");
    const level = contextAfter([dart(14), dart(13), miss, miss, dart(15)]);
    expect(level.endCaption()).toBe("Level");
  });

  it("reads each seat's score and ends won after an end", () => {
    const ctx = contextAfter([14, 11, 17, 20, 14, 15, 18].map((n) => dart(n)));
    expect(ctx.subtitle()).toBe("End 2 · First to 21");
    expect(ctx.scoreLabelFor("p1")).toBe("2");
    expect(ctx.endsLabelFor("p1")).toBe("1");
    expect(ctx.scoreLabelFor("p2")).toBe("0");
    expect(ctx.endCaption()).toBe("Sam to throw");
  });

  it("previews a dart in a segment as a hit, a bull or a miss as dead", () => {
    const ctx = contextAfter([dart(14), dart(11), dart(25, "OUTER_BULL")]);
    expect(
      ctx
        .previewSegments()
        .slice(0, 2)
        .map((each) => each.status),
    ).toEqual(["hit", "miss"]);
  });

  it("lists standings with the winner on top", () => {
    const row = (participantRef: string, score: number, won: boolean) => ({
      participantRef,
      sideKey: participantRef,
      won,
      score,
      endsWon: 6,
      bestEnd: 3,
    });
    const ctx = contextAfter([], {
      status: "COMPLETE",
      winningSideKey: "p2",
      seats: [row("p1", 15, false), row("p2", 21, true)],
    } as unknown as BowlsDartsResultsSnapshot);
    expect(
      ctx.standings().map((s) => [s.place, s.name, s.score, s.winner]),
    ).toEqual([
      ["1st", "Sam", 21, true],
      ["2nd", "You", 15, false],
    ]);
  });
});
