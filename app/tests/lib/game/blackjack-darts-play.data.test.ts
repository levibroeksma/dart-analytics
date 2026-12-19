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
import { blackjackDartsEngineFactory } from "@modules/game/blackjack-darts.engine.module";
import { blackjackDartsPlay } from "@lib/game/blackjack-darts-play.data";
import { blackjackDartsSeatResult } from "@lib/game/blackjack-darts-seats";
import type {
  BlackjackDartsPlayContext,
  BlackjackDartsSnapshot,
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

const SNAPSHOT: Seated<BlackjackDartsSnapshot> = { seats: SEATS };

type GameStub = BlackjackDartsPlayContext["$store"]["game"];

function makeContext(overrides: Partial<GameStub> = {}) {
  const game = {
    ...singleSlotRecords(),
    get seats() {
      return this.configSnapshot?.seats ?? [];
    },
    rulesetVersionKey: "BLACKJACK_DARTS_V1",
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
    ...blackjackDartsPlay(),
    $store: {
      game,
      settings: {
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
      },
    },
  } as BlackjackDartsPlayContext;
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

async function throwAll(
  ctx: BlackjackDartsPlayContext,
  darts: DartObservation[],
) {
  for (const observation of darts) await ctx.recordDart(observation);
}

beforeEach(() => {
  vi.clearAllMocks();
  resetEngineRegistry();
  registerEngineFactory(blackjackDartsEngineFactory);
  vi.mocked(fetchActiveSessions).mockResolvedValue([
    {
      sessionId: "s1",
      gameTypeKey: "BLACKJACK_DARTS",
      gameTypeName: "Blackjack Darts",
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
      rulesetVersionKey: "BLACKJACK_DARTS_V1",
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

describe("blackjackDartsPlay", () => {
  it("subtitles the target and the round; blank before config loads", async () => {
    const ctx = await started();
    expect(ctx.subtitle()).toBe("21 · one visit each");
    expect(makeContext({ configSnapshot: null }).subtitle()).toBe("");
    expect(makeContext({ configSnapshot: null }).state()).toBeNull();
  });

  it("reads each seat's total, darts and hand", async () => {
    const ctx = await started();
    expect(ctx.handLabelFor("p1")).toBe("—");
    await throwAll(ctx, [s1(12)]);
    expect(ctx.totalLabelFor("p1")).toBe("12");
    expect(ctx.dartsLabelFor("p1")).toBe("1/3");
    expect(ctx.handLabelFor("p1")).toBe("Throwing");
    await throwAll(ctx, [t1(4)]);
    expect(ctx.handLabelFor("p1")).toBe("Bust");
    expect(ctx.totalLabelFor("nobody")).toBe("");
  });

  it("previews darts that keep the total at 21 or under as hits", async () => {
    const ctx = await started();
    await throwAll(ctx, [s1(20), s1(5)]);
    expect(ctx.previewSegments().map((seg) => seg.status)).toEqual([
      "hit",
      "miss",
      "empty",
    ]);
  });

  it("opens Stick once the visit holds a dart, and sticks the visit", async () => {
    const ctx = await started();
    expect(ctx.canStop()).toBe(false);
    await ctx.stop();
    expect(ctx.state()!.seats[0].done).toBe(false);
    await ctx.recordDart(s1(18));
    expect(ctx.canStop()).toBe(true);
    await ctx.stop();
    expect(ctx.state()!.seats[0]).toMatchObject({ done: true, rank: "TOTAL" });
    expect(ctx.state()!.activeParticipantRef).toBe("p2");
  });

  it("ends once every seat has thrown and stores each seat's result", async () => {
    const ctx = await started();
    await throwAll(ctx, [t1(7)]);
    await ctx.stop();
    await throwAll(ctx, [s1(20), miss, s1(1)]);
    expect(ctx.finished).toBe(true);
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
    expect(ctx.resultsSnapshot).toEqual({
      status: "COMPLETE",
      winningSideKey: "A",
      seats: ctx.state()!.seats.map(blackjackDartsSeatResult),
    });
    expect(ctx.resultsTitle()).toBe("You wins!");
    expect(
      ctx.standings().map((row) => [row.place, row.name, row.rankLabel]),
    ).toEqual([
      ["1st", "You", "Blackjack"],
      ["2nd", "Guest", "21"],
    ]);
  });

  it("titles a shared best hand a draw", async () => {
    const ctx = await started();
    await throwAll(ctx, [s1(19)]);
    await ctx.stop();
    await throwAll(ctx, [s1(19)]);
    await ctx.stop();
    expect(ctx.finished).toBe(true);
    expect(ctx.resultsSnapshot?.winningSideKey).toBeNull();
    expect(ctx.resultsTitle()).toBe("Draw");
  });

  it("keeps its keys, in order, with no shared per-instance state", () => {
    expect(shapeOf(blackjackDartsPlay())).toMatchSnapshot();
    expect(sharedStateKeys(blackjackDartsPlay(), blackjackDartsPlay())).toEqual(
      [],
    );
  });
});
