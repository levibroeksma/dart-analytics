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
  createSession,
  fetchActiveSessions,
} from "@client/api/sessions";
import {
  registerEngineFactory,
  resetEngineRegistry,
} from "@modules/game/engine.registry";
import { goldHuntEngineFactory } from "@modules/game/gold-hunt.engine.module";
import { goldHuntPlay } from "@lib/game/gold-hunt-play.data";
import { goldHuntSeatResult } from "@lib/game/gold-hunt-seats";
import type { GoldHuntPlayContext, GoldHuntSnapshot, Seated } from "@lib/types";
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

const SNAPSHOT: Seated<GoldHuntSnapshot> = {
  rounds: 5,
  target: 181,
  goldPerHit: 3,
  seats: SEATS,
};

type GameStub = GoldHuntPlayContext["$store"]["game"];

function makeContext(overrides: Partial<GameStub> = {}) {
  const game = {
    ...singleSlotRecords(),
    get seats() {
      return this.configSnapshot?.seats ?? [];
    },
    rulesetVersionKey: "GOLD_HUNT_V1",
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
    ...goldHuntPlay(),
    $store: {
      game,
      settings: {
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
      },
    },
  } as GoldHuntPlayContext;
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
const pass = [miss, miss, miss];

async function throwAll(ctx: GoldHuntPlayContext, darts: DartObservation[]) {
  for (const observation of darts) await ctx.recordDart(observation);
}

beforeEach(() => {
  vi.clearAllMocks();
  resetEngineRegistry();
  registerEngineFactory(goldHuntEngineFactory);
  vi.mocked(fetchActiveSessions).mockResolvedValue([
    {
      sessionId: "s1",
      gameTypeKey: "GOLD_HUNT",
      gameTypeName: "Gold Hunt",
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
      rulesetVersionKey: "GOLD_HUNT_V1",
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
const t20 = dart(20, "TREBLE");
const GOLD = [t20, t20, s1(1), ...pass, t20, s1(20), miss];

describe("goldHuntPlay", () => {
  it("subtitles the target and the round count; blank before config loads", async () => {
    const ctx = await started();
    expect(ctx.subtitle()).toBe("Exactly 181 · 5 rounds");
    expect(makeContext({ configSnapshot: null }).subtitle()).toBe("");
    expect(makeContext({ configSnapshot: null }).state()).toBeNull();
  });

  it("reads gold, the running score, wraps and the seat's round", async () => {
    const ctx = await started();
    await throwAll(ctx, GOLD);
    expect(ctx.goldLabelFor("p1")).toBe("3");
    expect(ctx.runningLabelFor("p1")).toBe("20");
    expect(ctx.wrapsLabelFor("p1")).toBe("0");
    expect(ctx.roundLabelFor("p1")).toBe("3/5");
    expect(ctx.roundLabelFor("p2")).toBe("2/5");
    expect(ctx.goldLabel()).toBe("0");
    expect(ctx.goldLabelFor("nobody")).toBe("");
  });

  it("marks darts that scored as hits", async () => {
    const ctx = await started();
    await throwAll(ctx, [t20, miss]);
    expect(ctx.previewSegments().map((seg) => seg.status)).toEqual([
      "hit",
      "miss",
      "empty",
    ]);
  });

  it("ends after the last round and stores each seat's result", async () => {
    const ctx = await started();
    await throwAll(ctx, [...GOLD, ...Array(21).fill(miss)]);
    expect(ctx.finished).toBe(true);
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
    expect(ctx.resultsSnapshot).toEqual({
      status: "COMPLETE",
      winningSideKey: "A",
      seats: ctx.state()!.seats.map(goldHuntSeatResult),
    });
    expect(ctx.resultsTitle()).toBe("You wins!");
    expect(makeContext().resultsTitle()).toBe("Session complete");
  });

  it("titles equal gold a draw", async () => {
    const ctx = await started();
    await throwAll(ctx, Array(30).fill(miss));
    expect(ctx.resultsSnapshot?.winningSideKey).toBeNull();
    expect(ctx.resultsTitle()).toBe("Draw");
  });

  it("replays the same round count (its wire override) with the guest seated first", async () => {
    vi.mocked(createSession).mockResolvedValue({
      sessionId: "s2",
      participants: [SEATS[1], SEATS[0]],
    } as never);
    const ctx = await started();
    ctx.playAgainStarter = 1;
    await ctx.playAgain();
    const call = vi.mocked(createSession).mock.calls[0][0] as never as {
      rulesetVersionKey: string;
      config: { overrides?: { rounds?: number } };
      participants: { participantTypeKey: string }[];
    };
    expect(call.rulesetVersionKey).toBe("GOLD_HUNT_V1");
    expect(JSON.stringify(call.config)).toContain('"rounds":5');
    expect(call.participants.map((p) => p.participantTypeKey)).toEqual([
      "GUEST",
      "PLAYER",
    ]);
  });

  it("keeps its keys, in order, with no shared per-instance state", () => {
    expect(shapeOf(goldHuntPlay())).toMatchSnapshot();
    expect(sharedStateKeys(goldHuntPlay(), goldHuntPlay())).toEqual([]);
  });
});
