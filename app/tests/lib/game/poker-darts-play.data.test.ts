import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@client/api/sessions", () => ({
  appendBatch: vi.fn(),
  completeSession: vi.fn(),
  fetchActiveSessions: vi.fn(),
  createSession: vi.fn(),
}));

import {
  appendBatch,
  completeSession,
  fetchActiveSessions,
} from "@client/api/sessions";
import {
  registerEngineFactory,
  resetEngineRegistry,
} from "@modules/game/engine.registry";
import { pokerDartsEngineFactory } from "@modules/game/poker-darts.engine.module";
import { pokerDartsPlay } from "@lib/game/poker-darts-play.data";
import { pokerDartsSeatResult } from "@lib/game/poker-darts-seats";
import type {
  PokerDartsPlayContext,
  PokerDartsSnapshot,
  Seated,
} from "@lib/types";
import type { DartObservation, DartZoneKey, TurnFact } from "@modules/types";
import { shapeOf, sharedStateKeys } from "../../support/factory-shape";
import { singleSlotRecords } from "../../support/single-slot-records";

const SEATS = [
  {
    participantRef: "p1",
    displayName: "You",
    sideKey: "A",
    participantTypeKey: "PLAYER" as const,
  },
  {
    participantRef: "p2",
    displayName: "Guest",
    sideKey: "B",
    participantTypeKey: "GUEST" as const,
  },
];

const SNAPSHOT: Seated<PokerDartsSnapshot> = { rounds: 1, seats: SEATS };

type GameStub = PokerDartsPlayContext["$store"]["game"];

function makeContext(overrides: Partial<GameStub> = {}) {
  const game = {
    ...singleSlotRecords(),
    get seats() {
      return this.configSnapshot?.seats ?? [];
    },
    rulesetVersionKey: "POKER_DARTS_V1",
    sessionId: "s1",
    templateRef: "tpl-1",
    configSnapshot: SNAPSHOT,
    captureModeKey: "RECREATIONAL",
    inputModeKey: "DETAILED_DARTS",
    stages: [],
    turns: [] as TurnFact[],
    idempotencyKey: null,
    loading: false,
    setSessionModes: vi.fn(),
    recordFacts: vi.fn(function (this: GameStub, facts) {
      this.stages = [...facts.stages];
      this.turns = [...facts.turns];
    }),
    reset: vi.fn(),
    ...overrides,
  } as GameStub;
  return {
    ...pokerDartsPlay(),
    $store: {
      game,
      settings: {
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
      },
    },
  } as PokerDartsPlayContext;
}

async function started(overrides: Partial<GameStub> = {}) {
  const ctx = makeContext(overrides);
  await ctx.init.call(ctx);
  return ctx;
}

const dart = (n: number | null, zone: DartZoneKey): DartObservation => ({
  hitTargetNumber: n,
  hitZoneKey: zone,
  locationX: null,
  locationY: null,
});
const miss = dart(null, "MISS");

async function throwAll(ctx: PokerDartsPlayContext, darts: DartObservation[]) {
  for (const observation of darts) await ctx.recordDart(observation);
}

beforeEach(() => {
  vi.clearAllMocks();
  resetEngineRegistry();
  registerEngineFactory(pokerDartsEngineFactory);
  vi.mocked(fetchActiveSessions).mockResolvedValue([
    {
      sessionId: "s1",
      gameTypeKey: "POKER_DARTS",
      gameTypeName: "Poker Darts",
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
      rulesetVersionKey: "POKER_DARTS_V1",
      isRoutineStep: false,
      progress: null,
      startedAt: "now",
    },
  ]);
  vi.mocked(appendBatch).mockResolvedValue({
    created: { stages: 1, turns: 1, darts: 1 },
  });
  vi.mocked(completeSession).mockResolvedValue({
    sessionId: "s1",
    statusKey: "COMPLETED",
    completedAt: "now",
  });
});

const s1 = (n: number) => dart(n, "OUTER_SINGLE");
const t1 = (n: number) => dart(n, "TREBLE");

const bull = dart(25, "OUTER_BULL");

describe("pokerDartsPlay", () => {
  it("subtitles the round; blank before config loads", async () => {
    const ctx = await started({ configSnapshot: { ...SNAPSHOT, rounds: 5 } });
    expect(ctx.subtitle()).toBe("Round 1 of 5");
    expect(makeContext({ configSnapshot: null }).subtitle()).toBe("");
    expect(makeContext({ configSnapshot: null }).state()).toBeNull();
  });

  it("reads each seat's points, hand so far and best winning hand", async () => {
    const ctx = await started();
    expect(ctx.handLabelFor("p1")).toBe("—");
    await throwAll(ctx, [t1(7)]);
    expect(ctx.handLabelFor("p1")).toBe("Three of a kind · 7");
    await throwAll(ctx, [s1(7), miss]);
    expect(ctx.handLabelFor("p1")).toBe("Four of a kind · 7");
    expect(ctx.pointsLabelFor("p1")).toBe("0");
    expect(ctx.bestLabelFor("p1")).toBe("—");
    expect(ctx.pointsLabelFor("nobody")).toBe("");
  });

  it("previews a dart on 1–20 as a live card, a bull or miss as dead", async () => {
    const ctx = await started();
    await throwAll(ctx, [s1(20), miss, bull]);
    expect(ctx.previewSegments().map((seg) => seg.status)).toEqual([
      "hit",
      "miss",
      "miss",
    ]);
  });

  it("ends after the last round and stores each seat's result", async () => {
    const ctx = await started();
    await throwAll(ctx, [t1(7), s1(1), s1(2)]);
    await throwAll(ctx, [s1(20), miss, s1(1)]);
    expect(ctx.finished).toBe(true);
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
    expect(ctx.resultsSnapshot).toEqual({
      status: "COMPLETE",
      winningSideKey: "A",
      seats: ctx.state()!.seats.map(pokerDartsSeatResult),
    });
    expect(ctx.resultsTitle()).toBe("You wins!");
    expect(
      ctx
        .standings()
        .map((row) => [row.place, row.name, row.points, row.bestWin]),
    ).toEqual([
      ["1st", "You", 1, "Three of a kind · 7"],
      ["2nd", "Guest", 0, "—"],
    ]);
  });

  it("plays sudden death when the leaders tie", async () => {
    const ctx = await started();
    await throwAll(ctx, [s1(19), miss, miss]);
    await throwAll(ctx, [s1(19), miss, miss]);
    expect(ctx.finished).toBe(false);
    expect(ctx.subtitle()).toBe("Sudden death");
  });

  it("keeps its keys, in order, with no shared per-instance state", () => {
    expect(shapeOf(pokerDartsPlay())).toMatchSnapshot();
    expect(sharedStateKeys(pokerDartsPlay(), pokerDartsPlay())).toEqual([]);
  });
});
