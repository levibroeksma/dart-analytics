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
import { golfDartsEngineFactory } from "@modules/game/golf-darts.engine.module";
import { golfDartsPlay } from "@lib/game/golf-darts-play.data";
import { golfDartsSeatResult } from "@lib/game/golf-darts-seats";
import type {
  GolfDartsPlayContext,
  GolfDartsSnapshot,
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

const SNAPSHOT: Seated<GolfDartsSnapshot> = { holes: 9, seats: SEATS };

type GameStub = GolfDartsPlayContext["$store"]["game"];

function makeContext(overrides: Partial<GameStub> = {}) {
  const game = {
    ...singleSlotRecords(),
    get seats() {
      return this.configSnapshot?.seats ?? [];
    },
    rulesetVersionKey: "GOLF_DARTS_V1",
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
    ...golfDartsPlay(),
    $store: {
      game,
      settings: {
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
      },
    },
  } as unknown as GolfDartsPlayContext;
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

async function throwAll(ctx: GolfDartsPlayContext, darts: DartObservation[]) {
  for (const observation of darts) await ctx.recordDart(observation);
}

beforeEach(() => {
  vi.clearAllMocks();
  resetEngineRegistry();
  registerEngineFactory(golfDartsEngineFactory);
  vi.mocked(fetchActiveSessions).mockResolvedValue([
    {
      sessionId: "s1",
      gameTypeKey: "GOLF_DARTS",
      gameTypeName: "Golf Darts",
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
      rulesetVersionKey: "GOLF_DARTS_V1",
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
const d1 = (n: number) => dart(n, "DOUBLE");

/** Both seats play holes 1–9 on three darts each: the player's last dart a double, the guest's a single. */
const NINE = Array.from({ length: 9 }, (_, i) => [
  miss,
  miss,
  d1(i + 1),
  miss,
  miss,
  s1(i + 1),
]).flat();

describe("golfDartsPlay", () => {
  it("subtitles the round, then the playoff; blank before config loads", async () => {
    const ctx = await started();
    expect(ctx.subtitle()).toBe("9 holes · Lowest wins");
    expect(makeContext({ configSnapshot: null }).subtitle()).toBe("");
    expect(makeContext({ configSnapshot: null }).state()).toBeNull();
  });

  it("reads strokes, the hole, the counting dart and the last hole", async () => {
    const ctx = await started();
    await throwAll(ctx, [miss, miss, d1(1), s1(1)]);
    expect(ctx.strokesLabelFor("p1")).toBe("1");
    expect(ctx.holeLabelFor("p1")).toBe("2/9");
    expect(ctx.lastLabelFor("p1")).toBe("1");
    expect(ctx.countingLabelFor("p2")).toBe("3");
    expect(ctx.countingLabelFor("p1")).toBe("—");
    expect(ctx.lastLabelFor("p2")).toBe("—");
    expect(ctx.strokesLabelFor("nobody")).toBe("");
  });

  it("marks darts in the hole's number as hits", async () => {
    const ctx = await started();
    await throwAll(ctx, [s1(1), s1(7)]);
    expect(ctx.previewSegments().map((seg) => seg.status)).toEqual([
      "hit",
      "miss",
      "empty",
    ]);
  });

  it("marks hole 2's darts against the 2 once the seat has played hole 1", async () => {
    const ctx = await started();
    await throwAll(ctx, [s1(1)]);
    await ctx.stop();
    await throwAll(ctx, [s1(1)]);
    await ctx.stop();
    await throwAll(ctx, [s1(2), s1(1)]);
    expect(ctx.previewSegments().map((seg) => seg.status)).toEqual([
      "hit",
      "miss",
      "empty",
    ]);
  });

  it("opens Stop once the visit holds a dart, and stops the visit", async () => {
    const ctx = await started();
    expect(ctx.canStop()).toBe(false);
    await ctx.stop();
    expect(ctx.state()!.seats[0].visits).toBe(0);
    await ctx.recordDart(d1(1));
    expect(ctx.canStop()).toBe(true);
    await ctx.stop();
    expect(ctx.state()!.seats[0]).toMatchObject({ visits: 1, strokes: 1 });
    expect(ctx.state()!.activeParticipantRef).toBe("p2");
  });

  it("ends after nine holes and stores each seat's result", async () => {
    const ctx = await started();
    await throwAll(ctx, NINE);
    expect(ctx.finished).toBe(true);
    expect(ctx.canStop()).toBe(false);
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
    expect(ctx.resultsSnapshot).toEqual({
      status: "COMPLETE",
      winningSideKey: "A",
      seats: ctx.state()!.seats.map(golfDartsSeatResult),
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
    expect(call.rulesetVersionKey).toBe("GOLF_DARTS_V1");
    expect(call.participants.map((p) => p.participantTypeKey)).toEqual([
      "GUEST",
      "PLAYER",
    ]);
  });

  it("keeps its keys, in order, with no shared per-instance state", () => {
    expect(shapeOf(golfDartsPlay())).toMatchSnapshot();
    expect(sharedStateKeys(golfDartsPlay(), golfDartsPlay())).toEqual([]);
  });
});
