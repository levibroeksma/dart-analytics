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
import { hareAndHoundsEngineFactory } from "@modules/game/hare-and-hounds.engine.module";
import { hareAndHoundsPlay } from "@lib/game/hare-and-hounds-play.data";
import { hareAndHoundsSeatResult } from "@lib/game/hare-and-hounds-seats";
import type {
  HareAndHoundsPlayContext,
  HareAndHoundsSnapshot,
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

const SNAPSHOT: Seated<HareAndHoundsSnapshot> = {
  hareStart: 20,
  houndStart: 5,
  seats: SEATS,
};

type GameStub = HareAndHoundsPlayContext["$store"]["game"];

function makeContext(overrides: Partial<GameStub> = {}) {
  const game = {
    ...singleSlotRecords(),
    get seats() {
      return this.configSnapshot?.seats ?? [];
    },
    rulesetVersionKey: "HARE_AND_HOUNDS_V1",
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
    ...hareAndHoundsPlay(),
    $store: {
      game,
      settings: {
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
      },
    },
  } as HareAndHoundsPlayContext;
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
  ctx: HareAndHoundsPlayContext,
  darts: DartObservation[],
) {
  for (const observation of darts) await ctx.recordDart(observation);
}

beforeEach(() => {
  vi.clearAllMocks();
  resetEngineRegistry();
  registerEngineFactory(hareAndHoundsEngineFactory);
  vi.mocked(fetchActiveSessions).mockResolvedValue([
    {
      sessionId: "s1",
      gameTypeKey: "HARE_AND_HOUNDS",
      gameTypeName: "Hare and Hounds",
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
      rulesetVersionKey: "HARE_AND_HOUNDS_V1",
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

describe("hareAndHoundsPlay", () => {
  it("subtitles the Hare and the gap; blank before config loads", async () => {
    const ctx = await started();
    expect(ctx.subtitle()).toBe("HARE YOU · GAP 1");
    await throwAll(ctx, [s1(20), s1(20), miss]);
    expect(ctx.subtitle()).toBe("HARE YOU · GAP 3");
    expect(makeContext({ configSnapshot: null }).subtitle()).toBe("");
  });

  it("reads the aim, role, steps and gap per seat", async () => {
    const ctx = await started();
    await throwAll(ctx, [s1(20), t(20)]);
    expect(ctx.aimLabelFor("p1")).toBe("20");
    expect(ctx.stepsLabelFor("p1")).toBe("2");
    expect(ctx.roleLabelFor("p1")).toBe("Hare");
    expect(ctx.roleLabelFor("p2")).toBe("Hound");
    expect(ctx.gapLabel()).toBe("3");
    await throwAll(ctx, [miss]);
    expect(ctx.aimLabelFor("p1")).toBe("18");
    expect(ctx.aimLabel()).toBe("5");
    expect(ctx.stepsLabelFor("nobody")).toBe("");
  });

  it("marks darts in the visit's starting number as hits, also once the visit closes", async () => {
    const ctx = await started();
    await throwAll(ctx, [s1(20), s1(1)]);
    expect(ctx.previewSegments().map((seg) => seg.status)).toEqual([
      "hit",
      "miss",
      "empty",
    ]);
    await throwAll(ctx, [t(20)]);
    expect(ctx.previewSegments().map((seg) => seg.status)).toEqual([
      "hit",
      "miss",
      "hit",
    ]);
  });

  it("ends when the Hound catches the Hare and stores each seat's result", async () => {
    const ctx = await started();
    await throwAll(ctx, [...pass, s1(5)]);
    expect(ctx.finished).toBe(true);
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
    expect(ctx.resultsSnapshot).toEqual({
      status: "COMPLETE",
      winningSideKey: "B",
      seats: ctx.state()!.seats.map(hareAndHoundsSeatResult),
    });
    expect(ctx.resultsTitle()).toBe("Guest wins!");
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
    expect(call.rulesetVersionKey).toBe("HARE_AND_HOUNDS_V1");
    expect(call.participants.map((p) => p.participantTypeKey)).toEqual([
      "GUEST",
      "PLAYER",
    ]);
  });

  it("keeps its keys, in order, with no shared per-instance state", () => {
    expect(shapeOf(hareAndHoundsPlay())).toMatchSnapshot();
    expect(sharedStateKeys(hareAndHoundsPlay(), hareAndHoundsPlay())).toEqual(
      [],
    );
  });
});
