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
import { dolfEngineFactory } from "@modules/game/dolf.engine.module";
import { dolfPlay } from "@lib/game/dolf-play.data";
import { dolfSeatResult } from "@lib/game/dolf-seats";
import type { DolfPlayContext, DolfSnapshot, Seated } from "@lib/types";
import type { DartObservation, DartZoneKey, TurnFact } from "@modules/types";
import { zoneCentroid } from "@lib/game/board/board-geometry.module";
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

const SNAPSHOT: Seated<DolfSnapshot> = { holes: 20, seats: SEATS };

type GameStub = DolfPlayContext["$store"]["game"];

function makeContext(overrides: Partial<GameStub> = {}) {
  const game = {
    ...singleSlotRecords(),
    get seats() {
      return this.configSnapshot?.seats ?? [];
    },
    rulesetVersionKey: "DOLF_V1",
    sessionId: "s1",
    templateRef: "tpl-1",
    configSnapshot: SNAPSHOT,
    captureModeKey: "ANALYTICS",
    inputModeKey: "VISUAL_BOARD",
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
    ...dolfPlay(),
    $store: {
      game,
      settings: {
        captureModeKey: "ANALYTICS",
        inputModeKey: "VISUAL_BOARD",
      },
    },
  } as unknown as DolfPlayContext;
}

async function started(overrides: Partial<GameStub> = {}) {
  const ctx = makeContext(overrides);
  await ctx.init.call(ctx);
  return ctx;
}

const at = (n: number, zone: DartZoneKey): DartObservation => {
  const point = zoneCentroid(n, zone)!;
  return {
    hitTargetNumber: n,
    hitZoneKey: zone,
    locationX: point.x,
    locationY: point.y,
  };
};
const S = (hole: number) => at(hole, "OUTER_SINGLE");
const D = (hole: number) => at(hole, "DOUBLE");
const BULL = at(25, "INNER_BULL");

/** Both seats play holes `from`..`to`, three singles each. */
const pars = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) =>
    Array(6).fill(S(from + i)),
  ).flat();

async function throwAll(ctx: DolfPlayContext, darts: DartObservation[]) {
  for (const observation of darts) await ctx.recordDart(observation);
}

beforeEach(() => {
  vi.clearAllMocks();
  resetEngineRegistry();
  registerEngineFactory(dolfEngineFactory);
  vi.mocked(fetchActiveSessions).mockResolvedValue([
    {
      sessionId: "s1",
      gameTypeKey: "DOLF",
      gameTypeName: "DOLF",
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
      rulesetVersionKey: "DOLF_V1",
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

describe("dolfPlay", () => {
  it("subtitles the holes; blank before config loads", async () => {
    const ctx = await started();
    expect(ctx.subtitle()).toBe("20 holes · Lowest wins");
    expect(makeContext({ configSnapshot: null }).subtitle()).toBe("");
    expect(makeContext({ configSnapshot: null }).state()).toBeNull();
  });

  it("reads the total against par, the hole, darts left and the hole so far", async () => {
    const ctx = await started();
    await throwAll(ctx, [D(1), D(1), S(1), S(1), S(1), S(1), BULL, D(2)]);
    expect(ctx.totalLabelFor("p1")).toBe("-2");
    expect(ctx.holeLabelFor("p1")).toBe("2/20");
    expect(ctx.leftLabelFor("p1")).toBe("3");
    expect(ctx.nowLabelFor("p1")).toBe("-1");
    expect(ctx.totalLabelFor("p2")).toBe("E");
    expect(ctx.totalLabelFor("nobody")).toBe("");
  });

  it("marks darts in the hole's number as hits and shows the last three of a long visit", async () => {
    const ctx = await started();
    await throwAll(ctx, [S(1), S(7)]);
    expect(ctx.previewSegments().map((seg) => seg.status)).toEqual([
      "hit",
      "miss",
      "empty",
    ]);
    await throwAll(ctx, [BULL, S(3)]);
    expect(ctx.previewSegments().map((seg) => seg.status)).toEqual([
      "miss",
      "hit",
      "miss",
    ]);
  });

  it("ends after hole 20 and stores each seat's result", async () => {
    const ctx = await started();
    await throwAll(ctx, [
      ...pars(1, 19),
      D(20),
      D(20),
      D(20),
      ...Array(3).fill(S(20)),
    ]);
    expect(ctx.finished).toBe(true);
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
    expect(ctx.resultsSnapshot).toEqual({
      status: "COMPLETE",
      winningSideKey: "A",
      seats: ctx.state()!.seats.map(dolfSeatResult),
    });
    expect(ctx.resultsTitle()).toBe("You wins!");
  });

  it("titles a level game a draw", async () => {
    const ctx = await started();
    await throwAll(ctx, pars(1, 20));
    expect(ctx.finished).toBe(true);
    expect(ctx.resultsTitle()).toBe("Draw");
  });

  it("replays the locked preset with the guest seated first", async () => {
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
    expect(call.rulesetVersionKey).toBe("DOLF_V1");
    expect(call.participants.map((p) => p.participantTypeKey)).toEqual([
      "GUEST",
      "PLAYER",
    ]);
  });

  it("keeps its keys, in order, with no shared per-instance state", () => {
    expect(shapeOf(dolfPlay())).toMatchSnapshot();
    expect(sharedStateKeys(dolfPlay(), dolfPlay())).toEqual([]);
  });
});
