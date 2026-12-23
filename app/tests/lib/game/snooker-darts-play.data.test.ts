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
import { snookerDartsPlay } from "@lib/game/snooker-darts-play.data";
import { SnookerDartsEngine } from "@modules/game/snooker-darts.engine.module";
import type {
  SnookerDartsPlayContext,
  SnookerDartsResultsSnapshot,
  SnookerDartsSnapshot,
  Seated,
} from "@lib/types";
import type { DartObservation, DartZoneKey } from "@modules/types";

const SEATS = ["You", "Sam"].map((displayName, index) => ({
  participantRef: `p${index + 1}`,
  displayName,
  sideKey: "AB"[index]!,
  participantTypeKey: index === 0 ? ("PLAYER" as const) : ("GUEST" as const),
}));

const SNAPSHOT = { seats: SEATS } as unknown as Seated<SnookerDartsSnapshot>;
const dart = (
  hitTargetNumber: number | null,
  hitZoneKey: DartZoneKey = "INNER_SINGLE",
  call?: number,
): DartObservation => ({
  hitTargetNumber,
  hitZoneKey,
  locationX: null,
  locationY: null,
  ...(call !== undefined && {
    intent: { intendedTargetNumber: call, intendedZoneKey: null },
  }),
});
const miss = dart(null, "MISS");

function contextAfter(
  darts: DartObservation[],
  resultsSnapshot: SnookerDartsResultsSnapshot | null = null,
) {
  const engine = new SnookerDartsEngine(SNAPSHOT);
  for (const observation of darts) engine.record(observation);
  const facts = engine.facts();
  return {
    ...snookerDartsPlay(),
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
  } as unknown as SnookerDartsPlayContext;
}

/** Every red with a black, then `extra` darts. */
const allReds = (): DartObservation[] =>
  Array.from({ length: 15 }, (_, index) => [
    dart(index + 1),
    dart(25, "OUTER_BULL", 25),
  ]).flat();

beforeEach(() => {
  vi.mocked(playCommitDart).mockClear();
});

describe("snookerDartsPlay readouts", () => {
  it("is blank before the state folds", () => {
    const ctx = {
      ...snookerDartsPlay(),
      resultsSnapshot: null,
      hiddenTurnKey: null,
      $store: { game: { configSnapshot: null, turns: [], seats: SEATS } },
    } as unknown as SnookerDartsPlayContext;
    expect(ctx.subtitle()).toBe("");
    expect(ctx.tableLabel()).toBe("");
    expect(ctx.tableCaption()).toBe("");
    expect(ctx.colourChips().map((chip) => chip.state)).toEqual(
      Array(6).fill("idle"),
    );
  });

  it("asks for a red with the colours idle", () => {
    const ctx = contextAfter([]);
    expect(ctx.subtitle()).toBe("Frame 1 of 1");
    expect(ctx.tableLabel()).toBe("15 reds left");
    expect(ctx.tableCaption()).toBe("Red on · break 0");
    expect(ctx.colourChips().map((chip) => chip.label)).toEqual([
      "16",
      "17",
      "18",
      "19",
      "20",
      "B",
    ]);
    ctx.callColour(20);
    expect(ctx.call).toBeNull();
  });

  it("reads the last red in the singular", () => {
    const reds = Array.from({ length: 14 }, (_, i) => [
      dart(i + 1),
      dart(20, "TREBLE", 20),
    ]).flat();
    expect(contextAfter(reds).tableLabel()).toBe("1 red left");
  });

  it("opens the colours for a call after a red, and lights the call", () => {
    const ctx = contextAfter([dart(4)]);
    expect(ctx.tableLabel()).toBe("14 reds left");
    expect(ctx.tableCaption()).toBe("Call a colour");
    expect(ctx.colourChips().every((chip) => chip.state === "on")).toBe(true);
    ctx.callColour(20);
    expect(ctx.colourChips()[4].state).toBe("called");
    expect(ctx.tableCaption()).toBe("Pink called · 6");
  });

  it("holds a colour dart until a call, then sends the call with it", async () => {
    const ctx = contextAfter([dart(4)]);
    await ctx.commitDart(dart(19));
    expect(playCommitDart).not.toHaveBeenCalled();
    ctx.callColour(19);
    await ctx.commitDart(dart(19));
    expect(vi.mocked(playCommitDart).mock.calls[0][1]).toMatchObject({
      hitTargetNumber: 19,
      intent: { intendedTargetNumber: 19, intendedZoneKey: null },
    });
    expect(ctx.call).toBeNull();
  });

  it("strikes off the final colours as they go", () => {
    const ctx = contextAfter([...allReds(), dart(16)]);
    expect(ctx.tableLabel()).toBe("Final colours");
    expect(ctx.tableCaption()).toBe("Green on · 3");
    expect(ctx.colourChips().map((chip) => chip.state)).toEqual([
      "potted",
      "on",
      "idle",
      "idle",
      "idle",
      "idle",
    ]);
  });

  it("reads each seat's total and best break", () => {
    const ctx = contextAfter([dart(4), dart(20, "DOUBLE", 20), miss]);
    expect(ctx.scoreLabelFor("p1")).toBe("7");
    expect(ctx.bestLabelFor("p1")).toBe("7");
    expect(ctx.scoreLabelFor("p2")).toBe("4");
  });

  it("previews a break as pots, and the miss that ended it", () => {
    expect(
      contextAfter([dart(4), dart(20, "DOUBLE", 20)])
        .previewSegments()
        .map((each) => each.status),
    ).toEqual(["hit", "hit", "empty"]);
    expect(
      contextAfter([dart(4), miss])
        .previewSegments()
        .map((each) => each.status),
    ).toEqual(["hit", "miss", "empty"]);
  });

  it("lists standings with the winner on top", () => {
    const row = (participantRef: string, score: number, won: boolean) => ({
      participantRef,
      sideKey: participantRef,
      won,
      score,
      reds: 7,
      colours: 5,
      fouls: 2,
      bestBreak: 18,
    });
    const ctx = contextAfter([], {
      status: "COMPLETE",
      winningSideKey: "p2",
      seats: [row("p1", 40, false), row("p2", 64, true)],
    } as unknown as SnookerDartsResultsSnapshot);
    expect(
      ctx.standings().map((s) => [s.place, s.name, s.score, s.winner]),
    ).toEqual([
      ["1st", "Sam", 64, true],
      ["2nd", "You", 40, false],
    ]);
  });
});
