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
import { bowlingDartsEngineFactory } from "@modules/game/bowling-darts.engine.module";
import { bowlingDartsPlay } from "@lib/game/bowling-darts-play.data";
import { bowlingDartsSeatResult } from "@lib/game/bowling-darts-seats";
import type {
  BowlingDartsPlayContext,
  BowlingDartsSnapshot,
  Seated,
} from "@lib/types";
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

const SNAPSHOT: Seated<BowlingDartsSnapshot> = {
  alleyNumber: 17,
  seats: SEATS,
};

type GameStub = BowlingDartsPlayContext["$store"]["game"];

function makeContext(overrides: Partial<GameStub> = {}) {
  const game = {
    ...singleSlotRecords(),
    get seats() {
      return this.configSnapshot?.seats ?? [];
    },
    rulesetVersionKey: "BOWLING_DARTS_V1",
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
    ...bowlingDartsPlay(),
    $store: {
      game,
      settings: {
        captureModeKey: "ANALYTICS",
        inputModeKey: "VISUAL_BOARD",
      },
    },
  } as BowlingDartsPlayContext;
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
const T = at(17, "TREBLE");
const OUT = at(17, "OUTER_SINGLE");
const GUTTER = at(3, "TREBLE");
const frame = [OUT, GUTTER];

async function throwAll(
  ctx: BowlingDartsPlayContext,
  darts: DartObservation[],
) {
  for (const observation of darts) await ctx.recordDart(observation);
}

beforeEach(() => {
  vi.clearAllMocks();
  resetEngineRegistry();
  registerEngineFactory(bowlingDartsEngineFactory);
  vi.mocked(fetchActiveSessions).mockResolvedValue([
    {
      sessionId: "s1",
      gameTypeKey: "BOWLING_DARTS",
      gameTypeName: "Bowling Darts",
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
      rulesetVersionKey: "BOWLING_DARTS_V1",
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

describe("bowlingDartsPlay", () => {
  it("subtitles the alley number and the frames; blank before config loads", async () => {
    const ctx = await started();
    expect(ctx.subtitle()).toBe("Alley 17 · 10 frames");
    expect(makeContext({ configSnapshot: null }).subtitle()).toBe("");
    expect(makeContext({ configSnapshot: null }).state()).toBeNull();
  });

  it("reads the total, the frame, the pins standing and the last frame's marks", async () => {
    const ctx = await started();
    await throwAll(ctx, [T, ...frame, OUT]);
    expect(ctx.totalLabelFor("p1")).toBe("10");
    expect(ctx.frameLabelFor("p1")).toBe("2/10");
    expect(ctx.standingLabelFor("p1")).toBe("7");
    expect(ctx.lastLabelFor("p1")).toBe("X");
    expect(ctx.lastLabelFor("p2")).toBe("3 -");
    expect(ctx.totalLabelFor("nobody")).toBe("");
  });

  it("marks darts in the alley number as hits", async () => {
    const ctx = await started();
    await throwAll(ctx, [OUT]);
    expect(ctx.previewSegments().map((seg) => seg.status)).toEqual([
      "hit",
      "empty",
      "empty",
    ]);
  });

  it("ends after both tenth frames and stores each seat's result", async () => {
    const ctx = await started();
    await throwAll(ctx, [T, ...Array(19).fill(frame).flat(), T, T, T]);
    expect(ctx.finished).toBe(true);
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
    expect(ctx.resultsSnapshot).toEqual({
      status: "COMPLETE",
      winningSideKey: "A",
      seats: ctx.state()!.seats.map(bowlingDartsSeatResult),
    });
    expect(ctx.resultsTitle()).toBe("You wins!");
  });

  it("subtitles a tie-break once tied seats throw one", async () => {
    const ctx = await started();
    await throwAll(ctx, [...Array(20).fill(frame).flat(), OUT]);
    expect(ctx.subtitle()).toBe("Alley 17 · Tie-break");
    expect(ctx.frameLabelFor("p1")).toBe("Tie-break");
  });

  it("replays the same alley number with the guest seated first", async () => {
    vi.mocked(createSession).mockResolvedValue({
      sessionId: "s2",
      participants: [SEATS[1], SEATS[0]],
    } as never);
    const ctx = await started();
    ctx.playAgainStarter = 1;
    await ctx.playAgain();
    const call = vi.mocked(createSession).mock.calls[0][0] as never as {
      rulesetVersionKey: string;
      config: unknown;
      participants: { participantTypeKey: string }[];
    };
    expect(call.rulesetVersionKey).toBe("BOWLING_DARTS_V1");
    expect(JSON.stringify(call.config)).toContain('"alley_number":17');
    expect(call.participants.map((p) => p.participantTypeKey)).toEqual([
      "GUEST",
      "PLAYER",
    ]);
  });

  it("keeps its keys, in order, with no shared per-instance state", () => {
    expect(shapeOf(bowlingDartsPlay())).toMatchSnapshot();
    expect(sharedStateKeys(bowlingDartsPlay(), bowlingDartsPlay())).toEqual([]);
  });
});
