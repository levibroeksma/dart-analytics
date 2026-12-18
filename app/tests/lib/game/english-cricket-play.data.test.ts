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
import { englishCricketEngineFactory } from "@modules/game/english-cricket.engine.module";
import { englishCricketPlay } from "@lib/game/english-cricket-play.data";
import { englishCricketSeatResult } from "@lib/game/english-cricket-seats";
import type {
  EnglishCricketPlayContext,
  EnglishCricketSnapshot,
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

const SNAPSHOT: Seated<EnglishCricketSnapshot> = {
  wickets: 10,
  runThreshold: 40,
  seats: SEATS,
};

type GameStub = EnglishCricketPlayContext["$store"]["game"];

function makeContext(overrides: Partial<GameStub> = {}) {
  const game = {
    ...singleSlotRecords(),
    get seats() {
      return this.configSnapshot?.seats ?? [];
    },
    rulesetVersionKey: "ENGLISH_CRICKET_V1",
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
    ...englishCricketPlay(),
    $store: {
      game,
      settings: {
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
      },
    },
  } as EnglishCricketPlayContext;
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

async function throwAll(
  ctx: EnglishCricketPlayContext,
  darts: DartObservation[],
) {
  for (const observation of darts) await ctx.recordDart(observation);
}

beforeEach(() => {
  vi.clearAllMocks();
  resetEngineRegistry();
  registerEngineFactory(englishCricketEngineFactory);
  vi.mocked(fetchActiveSessions).mockResolvedValue([
    {
      sessionId: "s1",
      gameTypeKey: "ENGLISH_CRICKET",
      gameTypeName: "English Cricket",
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
      rulesetVersionKey: "ENGLISH_CRICKET_V1",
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

const dbull = dart(25, "INNER_BULL");
const BOWL_6 = [dbull, dbull, dbull];
const BAT_180 = [t(20), t(20), t(20)];
/** p1 bats 280 over two visits; p2 takes ten wickets. */
const INNINGS_1 = [...BAT_180, ...BOWL_6, ...BAT_180, dbull, dbull];

describe("englishCricketPlay", () => {
  it("subtitles the innings and its batter; blank before config loads", async () => {
    const ctx = await started();
    expect(ctx.subtitle()).toBe("INNINGS 1 · YOU BAT");
    await throwAll(ctx, INNINGS_1);
    expect(ctx.subtitle()).toBe("INNINGS 2 · GUEST BAT");
    expect(makeContext({ configSnapshot: null }).subtitle()).toBe("");
    expect(makeContext({ configSnapshot: null }).state()).toBeNull();
  });

  it("reads runs, role, wickets and best visit per seat", async () => {
    const ctx = await started();
    await throwAll(ctx, [...BAT_180, dbull, t(20)]);
    expect(ctx.runsLabelFor("p1")).toBe("140");
    expect(ctx.bestLabelFor("p1")).toBe("140");
    expect(ctx.roleLabelFor("p1")).toBe("Bat");
    expect(ctx.roleLabel()).toBe("Bowl");
    expect(ctx.wicketsLabel()).toBe("2");
    expect(ctx.runsLabelFor("nobody")).toBe("");
  });

  it("marks a bull as the bowler's hit and a scoring dart as the batter's", async () => {
    const ctx = await started();
    await throwAll(ctx, [t(20), miss]);
    expect(ctx.previewSegments().map((s) => s.status)).toEqual([
      "hit",
      "miss",
      "empty",
    ]);
    await throwAll(ctx, [miss, dbull, t(20)]);
    expect(ctx.previewSegments().map((s) => s.status)).toEqual([
      "hit",
      "miss",
      "empty",
    ]);
  });

  it("ends on the second innings' tenth wicket and stores each seat's result", async () => {
    const ctx = await started();
    await throwAll(ctx, [
      ...INNINGS_1,
      t(20),
      miss,
      miss,
      ...BOWL_6,
      ...pass,
      dbull,
      dbull,
    ]);
    expect(ctx.finished).toBe(true);
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
    expect(ctx.resultsSnapshot).toEqual({
      status: "COMPLETE",
      winningSideKey: "A",
      seats: ctx.state()!.seats.map(englishCricketSeatResult),
    });
    expect(ctx.resultsTitle()).toBe("You wins!");
    expect(makeContext().resultsTitle()).toBe("Session complete");
  });

  it("titles equal runs a draw", () => {
    const ctx = makeContext();
    ctx.resultsSnapshot = {
      status: "COMPLETE",
      winningSideKey: null,
      seats: [],
    };
    expect(ctx.resultsTitle()).toBe("Draw");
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
    expect(call.rulesetVersionKey).toBe("ENGLISH_CRICKET_V1");
    expect(call.participants.map((p) => p.participantTypeKey)).toEqual([
      "GUEST",
      "PLAYER",
    ]);
  });

  it("keeps its keys, in order, with no shared per-instance state", () => {
    expect(shapeOf(englishCricketPlay())).toMatchSnapshot();
    expect(sharedStateKeys(englishCricketPlay(), englishCricketPlay())).toEqual(
      [],
    );
  });
});
