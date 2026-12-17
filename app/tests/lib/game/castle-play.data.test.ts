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
import { castleEngineFactory } from "@modules/game/castle.engine.module";
import { castlePlay } from "@lib/game/castle-play.data";
import { castleSeatResult } from "@lib/game/castle-seats";
import type { CastlePlayContext, CastleSnapshot, Seated } from "@lib/types";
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

const SNAPSHOT: Seated<CastleSnapshot> = {
  bricks: 15,
  seatNumbers: [20, 19],
  seats: SEATS,
};

type GameStub = CastlePlayContext["$store"]["game"];

function makeContext(overrides: Partial<GameStub> = {}) {
  const game = {
    ...singleSlotRecords(),
    get seats() {
      return this.configSnapshot?.seats ?? [];
    },
    rulesetVersionKey: "CASTLE_V1",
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
    ...castlePlay(),
    $store: {
      game,
      settings: {
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
      },
    },
  } as CastlePlayContext;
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
const t = (n: number) => dart(n, "TREBLE");
const miss = dart(null, "MISS");
const pass = [miss, miss, miss];

async function throwAll(ctx: CastlePlayContext, darts: DartObservation[]) {
  for (const observation of darts) await ctx.recordDart(observation);
}

beforeEach(() => {
  vi.clearAllMocks();
  resetEngineRegistry();
  registerEngineFactory(castleEngineFactory);
  vi.mocked(fetchActiveSessions).mockResolvedValue([
    {
      sessionId: "s1",
      gameTypeKey: "CASTLE",
      gameTypeName: "Castle",
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
      rulesetVersionKey: "CASTLE_V1",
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

describe("castlePlay", () => {
  it("subtitles each seat's number; blank before config loads", () => {
    expect(makeContext().subtitle()).toBe("YOU: 20 · GUEST: 19");
    expect(makeContext({ configSnapshot: null }).subtitle()).toBe("");
  });

  it("reads bricks, number and bricks still to build per seat", async () => {
    const ctx = await started();
    await throwAll(ctx, [t(20), t(20), t(19)]);
    expect(ctx.bricksLabelFor("p1")).toBe("6");
    expect(ctx.toWinLabelFor("p1")).toBe("9");
    expect(ctx.numberLabelFor("p2")).toBe("19");
    expect(ctx.bricksLabel()).toBe("0");
    expect(ctx.numberLabel()).toBe("19");
    expect(ctx.bricksLabelFor("nobody")).toBe("");
  });

  it("marks darts on a seat's number as hits in the preview", async () => {
    const ctx = await started();
    await throwAll(ctx, [t(19), t(5)]);
    expect(ctx.previewSegments().map((segment) => segment.status)).toEqual([
      "hit",
      "miss",
      "empty",
    ]);
  });

  it("ends on the 15th brick and stores each seat's result", async () => {
    const ctx = await started();
    await throwAll(ctx, [t(20), t(20), t(20), ...pass, t(20), t(20)]);
    expect(ctx.finished).toBe(true);
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
    expect(ctx.resultsSnapshot).toEqual({
      status: "COMPLETE",
      winningSideKey: "A",
      seats: ctx.state()!.seats.map(castleSeatResult),
    });
    expect(ctx.resultsSnapshot?.seats[0]).toMatchObject({
      number: 20,
      bricks: 15,
      built: 15,
      removed: 0,
      visits: 2,
    });
    expect(ctx.resultsTitle()).toBe("You wins!");
    expect(makeContext().resultsTitle()).toBe("Session complete");
  });

  it("replays with the guest first and the guest's number first", async () => {
    vi.mocked(createSession).mockResolvedValue({
      sessionId: "s2",
      participants: [SEATS[1], SEATS[0]],
    } as never);
    const ctx = await started();
    ctx.playAgainStarter = 1;
    await ctx.playAgain();
    const call = vi.mocked(createSession).mock.calls[0][0] as never as {
      rulesetVersionKey: string;
      config: { overrides: { seat_numbers: number[] } };
    };
    expect(call.rulesetVersionKey).toBe("CASTLE_V1");
    expect(call.config.overrides.seat_numbers).toEqual([19, 20]);
  });

  it("keeps its keys, in order, with no shared per-instance state", () => {
    expect(shapeOf(castlePlay())).toMatchSnapshot();
    expect(sharedStateKeys(castlePlay(), castlePlay())).toEqual([]);
  });
});
