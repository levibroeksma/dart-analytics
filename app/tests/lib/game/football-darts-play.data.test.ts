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
import { footballDartsEngineFactory } from "@modules/game/football-darts.engine.module";
import { footballDartsPlay } from "@lib/game/football-darts-play.data";
import { footballDartsSeatResult } from "@lib/game/football-darts-seats";
import type {
  FootballDartsPlayContext,
  FootballDartsSnapshot,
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

const SNAPSHOT: Seated<FootballDartsSnapshot> = {
  goalsToWin: 10,
  seats: SEATS,
};

type GameStub = FootballDartsPlayContext["$store"]["game"];

function makeContext(overrides: Partial<GameStub> = {}) {
  const game = {
    ...singleSlotRecords(),
    get seats() {
      return this.configSnapshot?.seats ?? [];
    },
    rulesetVersionKey: "FOOTBALL_DARTS_V1",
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
    ...footballDartsPlay(),
    $store: {
      game,
      settings: {
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
      },
    },
  } as FootballDartsPlayContext;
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

async function throwAll(
  ctx: FootballDartsPlayContext,
  darts: DartObservation[],
) {
  for (const observation of darts) await ctx.recordDart(observation);
}

beforeEach(() => {
  vi.clearAllMocks();
  resetEngineRegistry();
  registerEngineFactory(footballDartsEngineFactory);
  vi.mocked(fetchActiveSessions).mockResolvedValue([
    {
      sessionId: "s1",
      gameTypeKey: "FOOTBALL_DARTS",
      gameTypeName: "Football Darts",
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
      rulesetVersionKey: "FOOTBALL_DARTS_V1",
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

const d = (n: number) => dart(n, "DOUBLE");
const bull = dart(25, "OUTER_BULL");

describe("footballDartsPlay", () => {
  it("subtitles the goal target and the score; blank before config loads", async () => {
    const ctx = await started();
    expect(ctx.subtitle()).toBe("FIRST TO 10 · 0–0");
    await throwAll(ctx, [bull, d(20), d(1)]);
    expect(ctx.subtitle()).toBe("FIRST TO 10 · 2–0");
    expect(makeContext({ configSnapshot: null }).subtitle()).toBe("");
    expect(makeContext({ configSnapshot: null }).state()).toBeNull();
  });

  it("reads goals, goals to win, the ball and visits it was won in", async () => {
    const ctx = await started();
    await throwAll(ctx, [bull, d(20)]);
    expect(ctx.goalsLabelFor("p1")).toBe("1");
    expect(ctx.toWinLabelFor("p1")).toBe("9");
    expect(ctx.ballLabelFor("p1")).toBe("Yours");
    expect(ctx.wonLabelFor("p1")).toBe("1");
    expect(ctx.ballLabelFor("p2")).toBe("Loose");
    await throwAll(ctx, [miss]);
    expect(ctx.ballLabelFor("p1")).toBe("Loose");
    expect(ctx.goalsLabel()).toBe("0");
    expect(ctx.goalsLabelFor("nobody")).toBe("");
  });

  it("marks the bull that wins the ball and each goal as hits", async () => {
    const ctx = await started();
    await throwAll(ctx, [d(20), bull]);
    expect(ctx.previewSegments().map((seg) => seg.status)).toEqual([
      "miss",
      "hit",
      "empty",
    ]);
    await throwAll(ctx, [d(3)]);
    expect(ctx.previewSegments().map((seg) => seg.status)).toEqual([
      "miss",
      "hit",
      "hit",
    ]);
  });

  it("ends on the tenth goal and stores each seat's result", async () => {
    const ctx = await started();
    const two = [bull, d(20), d(20), ...pass];
    await throwAll(ctx, [...two, ...two, ...two, ...two, bull, d(20), d(20)]);
    expect(ctx.finished).toBe(true);
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
    expect(ctx.resultsSnapshot).toEqual({
      status: "COMPLETE",
      winningSideKey: "A",
      seats: ctx.state()!.seats.map(footballDartsSeatResult),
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
    expect(call.rulesetVersionKey).toBe("FOOTBALL_DARTS_V1");
    expect(call.participants.map((p) => p.participantTypeKey)).toEqual([
      "GUEST",
      "PLAYER",
    ]);
  });

  it("keeps its keys, in order, with no shared per-instance state", () => {
    expect(shapeOf(footballDartsPlay())).toMatchSnapshot();
    expect(sharedStateKeys(footballDartsPlay(), footballDartsPlay())).toEqual(
      [],
    );
  });
});
