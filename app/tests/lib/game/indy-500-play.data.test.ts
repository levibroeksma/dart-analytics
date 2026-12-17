import { numberBullMissTapActions } from "@lib/game/marks-play.data";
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
import { indy500EngineFactory } from "@modules/game/indy-500.engine.module";
import { indy500Play } from "@lib/game/indy-500-play.data";
import { indy500SeatResult } from "@lib/game/indy-500-seats";
import type { Indy500PlayContext, Indy500Snapshot, Seated } from "@lib/types";
import type {
  DartObservation,
  DartZoneKey,
  StageFact,
  TurnFact,
} from "@modules/types";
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

const SNAPSHOT = {
  target: 500,
  pitInterval: 100,
  seats: SEATS,
} as Seated<Indy500Snapshot>;

const ACTIVE_SESSION = {
  sessionId: "s1",
  gameTypeKey: "INDY_500",
  gameTypeName: "Indy 500",
  captureModeKey: "RECREATIONAL",
  inputModeKey: "DETAILED_DARTS",
  rulesetVersionKey: "INDY_500_V1",
  isRoutineStep: false,
  progress: null,
  startedAt: "now",
} as const;

const STAGE: StageFact = {
  clientKey: "block-1",
  stageTypeKey: "EXERCISE_BLOCK",
  parentClientKey: null,
  sequence: 1,
};

type GameStub = Indy500PlayContext["$store"]["game"];

function gameStub(overrides: Partial<GameStub> = {}): GameStub {
  return {
    ...singleSlotRecords(),
    get seats() {
      return this.configSnapshot?.seats ?? [];
    },
    rulesetVersionKey: "INDY_500_V1",
    sessionId: "s1",
    templateRef: "tpl-1",
    configSnapshot: SNAPSHOT,
    captureModeKey: "RECREATIONAL",
    inputModeKey: "DETAILED_DARTS",
    stages: [STAGE],
    turns: [] as TurnFact[],
    idempotencyKey: null,
    loading: false,
    setSessionModes: vi.fn(),
    recordFacts: vi.fn(function (this: GameStub, facts) {
      this.stages = [...facts.stages];
      this.turns = [...facts.turns];
    }),
    reset: vi.fn(function (this: GameStub) {
      this.loading = false;
    }),
    ...overrides,
  };
}

function makeContext(gameOverrides: Partial<GameStub> = {}) {
  return {
    ...indy500Play(),
    $store: {
      game: gameStub(gameOverrides),
      settings: {
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
      },
    },
  } as Indy500PlayContext;
}

async function started(gameOverrides: Partial<GameStub> = {}) {
  const ctx = makeContext(gameOverrides);
  await ctx.init.call(ctx);
  return ctx;
}

function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartZoneKey,
): DartObservation {
  return { hitTargetNumber, hitZoneKey, locationX: null, locationY: null };
}

const t = (n: number) => dart(n, "TREBLE");
const s = (n: number) => dart(n, "OUTER_SINGLE");
const miss = dart(null, "MISS");

async function throwAll(ctx: Indy500PlayContext, darts: DartObservation[]) {
  for (const observation of darts) await ctx.recordDart(observation);
}

const bull = dart(25, "OUTER_BULL");
const missVisit = [miss, miss, miss];
/** p1's visits, each followed by p2 missing a whole visit. */
const p1Visits = (...visits: DartObservation[][]) =>
  visits.flatMap((visit) => [...visit, ...missVisit]);
const P1_AT_180 = p1Visits([t(20), t(20), t(20)]);
const P1_AT_420 = p1Visits(
  [t(20), t(20), t(20)],
  [bull, t(20), t(20)],
  [bull, t(20), t(20)],
);
const P1_AT_440 = [...P1_AT_420, ...p1Visits([bull, s(10), s(10)])];
const P1_AT_460 = [...P1_AT_420, ...p1Visits([bull, s(20), s(20)])];

beforeEach(() => {
  vi.clearAllMocks();
  resetEngineRegistry();
  registerEngineFactory(indy500EngineFactory);
  vi.mocked(fetchActiveSessions).mockResolvedValue([{ ...ACTIVE_SESSION }]);
  vi.mocked(appendBatch).mockResolvedValue({
    created: { stages: 1, turns: 1, darts: 1 },
  });
  vi.mocked(completeSession).mockResolvedValue({
    sessionId: "s1",
    statusKey: "COMPLETED",
    completedAt: "now",
  });
});

describe("indy500Play", () => {
  it("subtitles the target and pit stops; blank before config loads", () => {
    expect(makeContext().subtitle()).toBe("Exactly 500 · Pit stop every 100");
    expect(makeContext({ configSnapshot: null }).subtitle()).toBe("");
  });

  it("records a number with the armed ring and resets the ring", async () => {
    const ctx = await started();
    ctx.setRing("TREBLE");
    expect(ctx.ring).toBe("TREBLE");
    await ctx.recordNumber(20);
    expect(ctx.ring).toBe("SINGLE");
    const [written] = ctx.$store.game.turns[0].darts;
    expect(written.hitTargetNumber).toBe(20);
    expect(written.hitZoneKey).toBe("TREBLE");
    expect(written.score).toBe(60);
  });

  it("records the bull and downgrades a treble-ring bull", async () => {
    const ctx = await started();
    await ctx.recordBull();
    ctx.setRing("TREBLE");
    await ctx.recordBull();
    const [first, second] = ctx.$store.game.turns[0].darts;
    expect(first.hitZoneKey).toBe("OUTER_BULL");
    expect(second.hitZoneKey).toBe("OUTER_BULL");
  });

  it("MISS records a MISS dart with score 0", async () => {
    const ctx = await started();
    await ctx.recordMiss();
    const [missed] = ctx.$store.game.turns[0].darts;
    expect(missed.hitZoneKey).toBe("MISS");
    expect(missed.hitTargetNumber).toBeNull();
    expect(missed.score).toBe(0);
  });

  it("shows the open visit's game points for the active seat", async () => {
    const ctx = await started();
    expect(ctx.visitLabel()).toBe("—");
    await throwAll(ctx, [s(20), s(20)]);
    expect(ctx.visitLabel()).toBe("40");
    expect(ctx.visitLabelFor("p2")).toBe("—");
    expect(ctx.totalLabel()).toBe("0");
  });

  it("owes a pit stop after crossing 100 and labels the last visit", async () => {
    const ctx = await started();
    expect(ctx.lastLabelFor("p1")).toBe("—");
    expect(ctx.pitLabelFor("p1")).toBe("Clear");
    await throwAll(ctx, P1_AT_180);
    expect(ctx.lastLabelFor("p1")).toBe("+180");
    expect(ctx.pitLabelFor("p1")).toBe("Bull");
    expect(ctx.lastLabelFor("p2")).toBe("0");
    await throwAll(ctx, [t(20), bull, t(20), ...missVisit]);
    expect(ctx.lastLabelFor("p1")).toBe("Pit +60");
    expect(ctx.totalLabelFor("p1")).toBe("240");
    expect(ctx.pitLabelFor("p1")).toBe("Bull");
  });

  it("labels a dart past 500 as a bust and ends the visit there", async () => {
    const ctx = await started();
    await throwAll(ctx, P1_AT_460);
    expect(ctx.totalLabelFor("p1")).toBe("460");
    await throwAll(ctx, [t(20)]);
    expect(ctx.lastLabelFor("p1")).toBe("Bust");
    expect(ctx.totalLabelFor("p1")).toBe("460");
    expect(ctx.state()?.activeParticipantRef).toBe("p2");
  });

  it("marks scoring darts and bulls as hits and a miss as a miss in the preview", async () => {
    const ctx = await started();
    await throwAll(ctx, [s(20), miss]);
    expect(ctx.previewSegments().map((segment) => segment.status)).toEqual([
      "hit",
      "miss",
      "empty",
    ]);
  });

  it("resumes mid-visit from the store's facts", async () => {
    const first = await started();
    await throwAll(first, [s(20), s(20), s(5), s(1)]);
    const resumed = await started({ turns: first.$store.game.turns });
    expect(resumed.state()?.activeParticipantRef).toBe("p2");
    expect(resumed.totalLabelFor("p1")).toBe("45");
    expect(resumed.visitLabelFor("p2")).toBe("1");
    expect(resumed.finished).toBe(false);
  });

  it("ends the race on the dart that makes exactly 500 and stores the results", async () => {
    const ctx = await started();
    await throwAll(ctx, [...P1_AT_440, t(20)]);
    expect(ctx.finished).toBe(true);
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
    const finalState = ctx.state()!;
    expect(ctx.resultsSnapshot).toEqual({
      status: "COMPLETE",
      winningSideKey: "A",
      seats: finalState.seats.map(indy500SeatResult),
    });
    expect(ctx.resultsSnapshot?.seats[0]).toMatchObject({
      total: 500,
      visits: 5,
      pitStops: 3,
      busts: 0,
    });
    expect(ctx.resultsTitle()).toBe("You wins!");
  });

  it("titles an unfinished session generically (seatRaceResults)", () => {
    expect(makeContext().resultsTitle()).toBe("Session complete");
  });

  it("undoing a dart takes it back off the open visit", async () => {
    const ctx = await started();
    await throwAll(ctx, [s(20), s(20)]);
    await ctx.undoVisit();
    expect(ctx.visitLabel()).toBe("20");
  });
});

describe("indy500Play play again (numberBullMissBoardPlay)", () => {
  it("seats the guest first when the guest starts", async () => {
    const player = { ...SEATS[0], sideKey: "A" };
    const guest = { ...SEATS[1], sideKey: "B" };
    vi.mocked(createSession).mockResolvedValue({
      sessionId: "s2",
      participants: [guest, player],
    } as never);
    const ctx = await started();
    ctx.playAgainStarter = 1;
    await ctx.playAgain();
    const call = vi.mocked(createSession).mock.calls[0][0] as never as {
      rulesetVersionKey: string;
      participants: { participantTypeKey: string }[];
    };
    expect(call.rulesetVersionKey).toBe("INDY_500_V1");
    expect(call.participants.map((p) => p.participantTypeKey)).toEqual([
      "GUEST",
      "PLAYER",
    ]);
  });
});

describe("indy500 active-seat accessors", () => {
  const pairs = [
    ["totalLabel", "totalLabelFor"],
    ["visitLabel", "visitLabelFor"],
    ["pitLabel", "pitLabelFor"],
    ["lastLabel", "lastLabelFor"],
  ] as const;

  it.each(pairs)("%s() is blank before state exists", (name, forName) => {
    const play = makeContext();
    vi.spyOn(play, "state").mockReturnValue(null);
    const read = vi.spyOn(play, forName);
    expect(play[name]()).toBe("");
    expect(read).not.toHaveBeenCalled();
  });

  it.each(pairs)("%s() reads %s for the active seat", (name, forName) => {
    const play = makeContext();
    vi.spyOn(play, "state").mockReturnValue({
      activeParticipantRef: "seat-active",
    } as never);
    const read = vi.spyOn(play, forName).mockReturnValue("from-seat");
    expect(play[name]()).toBe("from-seat");
    expect(read).toHaveBeenCalledWith("seat-active");
  });

  it.each([
    "totalLabelFor",
    "visitLabelFor",
    "pitLabelFor",
    "lastLabelFor",
  ] as const)("%s is blank for an unknown seat", async (name) => {
    const play = await started();
    expect(play[name]("nobody")).toBe("");
  });
});

describe("indy500 resume", () => {
  it("init builds the engine for its own key and none for another game's", async () => {
    const own = await started();
    expect(own.engine).not.toBeNull();
    const foreign = makeContext({ rulesetVersionKey: "TUOD_V1" });
    await foreign.init.call(foreign);
    expect(foreign.engine).toBeNull();
  });
});

describe("indy500Play shape", () => {
  it("takes its tap handlers from the shared NumberBullMiss actions", () => {
    const shared = Object.keys(numberBullMissTapActions());
    expect(
      Object.keys(indy500Play()).filter((key) => shared.includes(key)),
    ).toEqual(shared);
  });

  it("keeps its keys, in order", () => {
    expect(shapeOf(indy500Play())).toMatchSnapshot();
  });

  it("shares no per-instance state between two instances", () => {
    expect(sharedStateKeys(indy500Play(), indy500Play())).toMatchInlineSnapshot(
      `[]`,
    );
  });
});
