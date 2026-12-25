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
import { warfareEngineFactory } from "@modules/game/warfare.engine.module";
import { warfarePlay } from "@lib/game/warfare-play.data";
import { warfareSeatResult } from "@lib/game/warfare-seats";
import type { WarfarePlayContext, WarfareSnapshot, Seated } from "@lib/types";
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

const SNAPSHOT: Seated<WarfareSnapshot> = {
  soldiers: 10,
  playerArmy: "TOP",
  seats: SEATS,
};

type GameStub = WarfarePlayContext["$store"]["game"];

function makeContext(overrides: Partial<GameStub> = {}) {
  const game = {
    ...singleSlotRecords(),
    get seats() {
      return this.configSnapshot?.seats ?? [];
    },
    rulesetVersionKey: "WARFARE_V1",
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
    ...warfarePlay(),
    $store: {
      game,
      settings: {
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
      },
    },
  } as WarfarePlayContext;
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

async function throwAll(ctx: WarfarePlayContext, darts: DartObservation[]) {
  for (const observation of darts) await ctx.recordDart(observation);
}

beforeEach(() => {
  vi.clearAllMocks();
  resetEngineRegistry();
  registerEngineFactory(warfareEngineFactory);
  vi.mocked(fetchActiveSessions).mockResolvedValue([
    {
      sessionId: "s1",
      gameTypeKey: "WARFARE",
      gameTypeName: "Warfare",
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
      rulesetVersionKey: "WARFARE_V1",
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
const BOTTOM = [11, 14, 9, 12, 5, 3, 19, 7, 16, 8];

describe("warfarePlay", () => {
  it("subtitles each army's soldiers left; blank before config loads", async () => {
    const ctx = await started();
    expect(ctx.subtitle()).toBe("TOP 10 · BOTTOM 10");
    await throwAll(ctx, [s1(11), s1(20), miss]);
    expect(ctx.subtitle()).toBe("TOP 9 · BOTTOM 9");
    expect(makeContext({ configSnapshot: null }).subtitle()).toBe("");
    expect(makeContext({ configSnapshot: null }).state()).toBeNull();
  });

  it("reads soldiers, army, the enemy's soldiers and own losses", async () => {
    const ctx = await started();
    await throwAll(ctx, [s1(11), s1(20)]);
    expect(ctx.soldiersLabelFor("p1")).toBe("9");
    expect(ctx.armyLabelFor("p1")).toBe("Top");
    expect(ctx.armyLabelFor("p2")).toBe("Bottom");
    expect(ctx.enemyLabelFor("p1")).toBe("9");
    expect(ctx.lostLabelFor("p1")).toBe("1");
    expect(ctx.soldiersLabel()).toBe("9");
    expect(ctx.soldiersLabelFor("nobody")).toBe("");
  });

  it("marks darts in the enemy army as hits", async () => {
    const ctx = await started();
    await throwAll(ctx, [s1(11), s1(20)]);
    expect(ctx.previewSegments().map((seg) => seg.status)).toEqual([
      "hit",
      "miss",
      "empty",
    ]);
  });

  it("ends on the enemy's last soldier and stores each seat's result", async () => {
    const ctx = await started();
    await throwAll(ctx, [
      ...BOTTOM.slice(0, 3).map(s1),
      ...pass,
      ...BOTTOM.slice(3, 6).map(s1),
      ...pass,
      ...BOTTOM.slice(6, 9).map(s1),
      ...pass,
      s1(8),
    ]);
    expect(ctx.finished).toBe(true);
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
    expect(ctx.resultsSnapshot).toEqual({
      status: "COMPLETE",
      winningSideKey: "A",
      seats: ctx.state()!.seats.map(warfareSeatResult),
    });
    expect(ctx.resultsTitle()).toBe("You wins!");
    expect(makeContext().resultsTitle()).toBe("Session complete");
  });

  it("replays with the guest seated first", async () => {
    vi.mocked(createSession).mockResolvedValue({
      sessionId: "s2",
      participants: [SEATS[1], SEATS[0]],
    } as never);
    const ctx = await started();
    ctx.playAgainStarter = 1;
    await ctx.playAgain();
    const call = vi.mocked(createSession).mock.calls[0][0] as never as {
      rulesetVersionKey: string;
      participants: { participantTypeKey: string }[];
    };
    expect(call.rulesetVersionKey).toBe("WARFARE_V1");
    expect(call.participants.map((p) => p.participantTypeKey)).toEqual([
      "GUEST",
      "PLAYER",
    ]);
  });

  it("replays with the army the player chose", async () => {
    vi.mocked(createSession).mockResolvedValue({
      sessionId: "s2",
      participants: SEATS.map((seat) => ({
        ...seat,
        ref: seat.participantRef,
      })),
    } as never);
    const ctx = await started({
      configSnapshot: { ...SNAPSHOT, playerArmy: "BOTTOM" },
    });
    await ctx.playAgain();
    const { config } = vi.mocked(createSession).mock.calls[0][0] as never as {
      config: { overrides?: { player_army?: string } };
    };
    expect(config.overrides?.player_army).toBe("BOTTOM");
    expect(ctx.armyLabelFor("p1")).toBe("Bottom");
  });

  it("keeps its keys, in order, with no shared per-instance state", () => {
    expect(shapeOf(warfarePlay())).toMatchSnapshot();
    expect(sharedStateKeys(warfarePlay(), warfarePlay())).toEqual([]);
  });
});
