import { numberBullMissTapActions } from "@lib/game/marks-play.data";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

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
  getEngineFactory,
  registerEngineFactory,
  resetEngineRegistry,
} from "@modules/game/engine.registry";
import { bull500EngineFactory } from "@modules/game/bull-500.engine.module";
import { SegmentTimer } from "@modules/ui/segment-timer.module";
import { bull500Play } from "@lib/game/bull-500-play.data";
import type {
  Bull500PlayContext,
  Bull500Snapshot,
  Bull500V2Snapshot,
  Seated,
} from "@lib/types";
import type {
  DartObservation,
  DartZoneKey,
  StageFact,
  TurnFact,
} from "@modules/types";
import { shapeOf, sharedStateKeys } from "../../support/factory-shape";
import { singleSlotRecords } from "../../support/single-slot-records";

const bull500V2EngineFactory = getEngineFactory("BULL_500_V2")!;

const SEATS = [
  {
    participantRef: "p1",
    displayName: "You",
    sideKey: "A",
    participantTypeKey: "PLAYER" as const,
  },
];

const SNAPSHOT = {
  target: 500,
  live_number: 20,
  seats: SEATS,
} as Seated<Bull500Snapshot>;

const ACTIVE_SESSION = {
  sessionId: "s1",
  gameTypeKey: "BULL_500",
  gameTypeName: "Bull 500",
  captureModeKey: "RECREATIONAL",
  inputModeKey: "DETAILED_DARTS",
  rulesetVersionKey: "BULL_500_V1",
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

type GameStub = Bull500PlayContext["$store"]["game"];

function gameStub(overrides: Partial<GameStub> = {}): GameStub {
  return {
    ...singleSlotRecords(),
    get seats() {
      return this.configSnapshot?.seats ?? [];
    },
    rulesetVersionKey: "BULL_500_V1",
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
    ...bull500Play(),
    $watch: vi.fn(),
    $store: {
      game: gameStub(gameOverrides),
      settings: {
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
      },
    },
  } as Bull500PlayContext;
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
const d = (n: number) => dart(n, "DOUBLE");
const bull = dart(25, "OUTER_BULL");
const dbull = dart(25, "INNER_BULL");
const miss = dart(null, "MISS");

async function throwAll(ctx: Bull500PlayContext, darts: DartObservation[]) {
  for (const observation of darts) await ctx.recordDart(observation);
}

beforeEach(() => {
  vi.clearAllMocks();
  resetEngineRegistry();
  registerEngineFactory(bull500EngineFactory);
  registerEngineFactory(bull500V2EngineFactory);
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

const MAX_VISIT = [bull, t(20), t(20)];

describe("bull500Play", () => {
  it("subtitles the rules; blank before config loads", () => {
    expect(makeContext().subtitle()).toBe("Bull, then 20s · First to 500");
    expect(makeContext({ configSnapshot: null }).subtitle()).toBe("");
  });

  it("records a number with the armed ring and resets the ring", async () => {
    const ctx = await started();
    ctx.setRing("TREBLE");
    await ctx.recordNumber(20);
    expect(ctx.ring).toBe("SINGLE");
    const [written] = ctx.$store.game.turns[0].darts;
    expect(written.hitTargetNumber).toBe(20);
    expect(written.hitZoneKey).toBe("TREBLE");
    expect(written.score).toBe(60);
  });

  it("records the outer and inner bull with their board scores", async () => {
    const ctx = await started();
    await ctx.recordBull();
    ctx.setRing("DOUBLE");
    await ctx.recordBull();
    const [outer, inner] = ctx.$store.game.turns[0].darts;
    expect(outer.hitZoneKey).toBe("OUTER_BULL");
    expect(outer.score).toBe(25);
    expect(inner.hitZoneKey).toBe("INNER_BULL");
    expect(inner.score).toBe(50);
  });

  it("MISS records a MISS dart with score 0", async () => {
    const ctx = await started();
    await ctx.recordMiss();
    const [missed] = ctx.$store.game.turns[0].darts;
    expect(missed.hitZoneKey).toBe("MISS");
    expect(missed.hitTargetNumber).toBeNull();
    expect(missed.score).toBe(0);
  });

  it("unlocks after a bull and locks again on the next visit", async () => {
    const ctx = await started();
    expect(ctx.lockLabel()).toBe("Locked");
    await throwAll(ctx, [t(20)]);
    expect(ctx.lockLabel()).toBe("Locked");
    expect(ctx.visitLabel()).toBe("0");
    await throwAll(ctx, [bull]);
    expect(ctx.lockLabel()).toBe("Unlocked");
    await throwAll(ctx, [t(20)]);
    expect(ctx.totalLabel()).toBe("60");
    expect(ctx.lockLabel()).toBe("Locked");
    expect(ctx.visitLabel()).toBe("—");
  });

  it("shows the open visit's points, never the board scores", async () => {
    const ctx = await started();
    expect(ctx.visitLabel()).toBe("—");
    await throwAll(ctx, [dbull, d(20)]);
    expect(ctx.visitLabel()).toBe("40");
    expect(ctx.totalLabel()).toBe("0");
  });

  it("labels the last visit: scored, zero after a late bull, locked", async () => {
    const ctx = await started();
    expect(ctx.lastLabel()).toBe("—");
    await throwAll(ctx, [bull, s(20), t(20)]);
    expect(ctx.lastLabel()).toBe("+80");
    await throwAll(ctx, [t(20), t(20), bull]);
    expect(ctx.lastLabel()).toBe("0");
    await throwAll(ctx, [t(20), s(5), miss]);
    expect(ctx.lastLabel()).toBe("Locked");
    expect(ctx.totalLabel()).toBe("80");
  });

  it("marks bulls and 20s as hits in the preview", async () => {
    const ctx = await started();
    await throwAll(ctx, [bull, s(5), s(20)]);
    expect(ctx.previewSegments().map((segment) => segment.status)).toEqual([
      "hit",
      "miss",
      "hit",
    ]);
  });

  it("never offers the bull visit", async () => {
    expect((await started()).isBullVisit()).toBe(false);
  });

  it("resumes mid-visit from the store's facts", async () => {
    const first = await started();
    await throwAll(first, [...MAX_VISIT, bull, s(20)]);
    const resumed = await started({ turns: first.$store.game.turns });
    expect(resumed.totalLabel()).toBe("120");
    expect(resumed.visitLabel()).toBe("20");
    expect(resumed.lockLabel()).toBe("Unlocked");
    expect(resumed.finished).toBe(false);
  });

  it("plays the finishing visit in full and stores the results", async () => {
    const ctx = await started();
    for (let visit = 0; visit < 4; visit++) await throwAll(ctx, MAX_VISIT);
    await throwAll(ctx, [miss, miss, miss]);
    await throwAll(ctx, [bull, t(20)]);
    expect(ctx.finished).toBe(false);
    await throwAll(ctx, [t(20)]);
    expect(ctx.finished).toBe(true);
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
    expect(ctx.resultsSnapshot).toEqual({
      status: "COMPLETE",
      winningSideKey: "A",
      seats: [
        {
          participantRef: "p1",
          sideKey: "A",
          total: 600,
          visits: 6,
          darts: 18,
          bestVisit: 120,
          usefulUnlockRate: "83%",
          runs: null,
          bestRun: null,
        },
      ],
    });
    expect(ctx.resultsTitle()).toBe("500 in 6 visits");
  });

  it("titles an unfinished session generically", () => {
    expect(makeContext().resultsTitle()).toBe("Session complete");
  });

  it("undoing a dart takes it back off the open visit", async () => {
    const ctx = await started();
    await throwAll(ctx, [bull, s(20)]);
    await ctx.undoVisit();
    expect(ctx.visitLabel()).toBe("0");
    expect(ctx.lockLabel()).toBe("Unlocked");
  });

  it("labels are blank before state exists", () => {
    const play = makeContext({ configSnapshot: null });
    expect(play.totalLabel()).toBe("");
    expect(play.visitLabel()).toBe("");
    expect(play.lastLabel()).toBe("");
    expect(play.lockLabel()).toBe("");
  });
});

const TIMED_SNAPSHOT = {
  target: 500,
  liveNumber: 20,
  durationType: "MINUTES",
  durationValue: 10,
  seats: SEATS,
} as Seated<Bull500V2Snapshot>;

const TIMED_GAME: Partial<GameStub> = {
  rulesetVersionKey: "BULL_500_V2",
  configSnapshot: TIMED_SNAPSHOT,
  timerRemainingMs: 90_000,
  timerStartedAt: null,
  timerExpired: false,
  timerPaused: false,
};

describe("bull500Play timed", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(SegmentTimer.prototype, "unlockAudio").mockImplementation(
      () => {},
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const FULL_RUN = Array.from({ length: 5 }, () => MAX_VISIT).flat();

  /** The clock running out, as the store and the engine both see it. */
  async function expire(ctx: Bull500PlayContext) {
    ctx.$store.game.timerExpired = true;
    ctx.engine!.expireTimer();
    await ctx.finishIfExpired();
  }

  it("is timed only on a MINUTES config, and shows the clock left", async () => {
    expect((await started()).isTimed()).toBe(false);
    const ctx = await started(TIMED_GAME);
    expect(ctx.isTimed()).toBe(true);
    expect(ctx.remainingLabel()).toBe("01:30");
  });

  it("starts no countdown for a V1 session, which has no clock", async () => {
    const ctx = await started();
    expect(ctx.timer).toBeNull();
    expect(ctx.$watch).not.toHaveBeenCalled();
  });

  it("names the run and then the best run in the subtitle", async () => {
    const ctx = await started(TIMED_GAME);
    expect(ctx.subtitle()).toBe("Run 1 · First to 500");
    await throwAll(ctx, [...FULL_RUN, bull]);
    expect(ctx.finished).toBe(false);
    expect(ctx.totalLabel()).toBe("0");
    expect(ctx.subtitle()).toBe("Run 2 · Best 5 visits");
  });

  it("finishes at once when time runs out between visits", async () => {
    const ctx = await started(TIMED_GAME);
    await throwAll(ctx, FULL_RUN);
    await expire(ctx);
    expect(ctx.finished).toBe(true);
    expect(ctx.resultsSnapshot).toMatchObject({
      winningSideKey: null,
      seats: [{ runs: 1, bestRun: "5 visits" }],
    });
    expect(ctx.resultsTitle()).toBe("Time: 1 run completed");
  });

  it("plays out the visit that is open when time runs out", async () => {
    const ctx = await started(TIMED_GAME);
    await throwAll(ctx, [bull]);
    await expire(ctx);
    expect(ctx.finished).toBe(false);
    await throwAll(ctx, [t(20), t(20)]);
    expect(ctx.finished).toBe(true);
    expect(ctx.resultsSnapshot?.seats[0].bestRun).toBe("120 of 500");
    expect(ctx.resultsTitle()).toBe("Time: 0 runs completed");
  });

  it("replays under V2 with the same minutes", async () => {
    vi.mocked(createSession).mockResolvedValue({
      sessionId: "s2",
      participants: [SEATS[0]],
    } as never);
    const ctx = await started(TIMED_GAME);
    await ctx.playAgain();
    expect(vi.mocked(createSession).mock.calls[0][0]).toMatchObject({
      rulesetVersionKey: "BULL_500_V2",
      config: {
        overrides: { duration_type: "MINUTES", duration_value: 10 },
      },
    });
  });
});

describe("bull500Play play again", () => {
  it("replays the same ruleset with one seat", async () => {
    vi.mocked(createSession).mockResolvedValue({
      sessionId: "s2",
      participants: [SEATS[0]],
    } as never);
    const ctx = await started();
    await ctx.playAgain();
    const call = vi.mocked(createSession).mock.calls[0][0] as never as {
      rulesetVersionKey: string;
    };
    expect(call.rulesetVersionKey).toBe("BULL_500_V1");
  });
});

describe("bull500 resume", () => {
  it("init builds the engine for its own key and none for another game's", async () => {
    const own = await started();
    expect(own.engine).not.toBeNull();
    const foreign = makeContext({ rulesetVersionKey: "TUOD_V1" });
    await foreign.init.call(foreign);
    expect(foreign.engine).toBeNull();
  });
});

describe("bull500Play playAgain", () => {
  it.each([null, "TUOD_V1"])(
    "starts no session for a version this page does not serve (%s)",
    async (rulesetVersionKey) => {
      vi.mocked(createSession).mockClear();
      const game = { rulesetVersionKey, configSnapshot: {}, templateRef: "t" };
      const page = Object.assign(bull500Play(), { $store: { game } });
      await page.playAgain.call(page as never);
      expect(createSession).not.toHaveBeenCalled();
      expect(page.playAgainLoading).toBe(false);
    },
  );
});

describe("bull500Play shape", () => {
  it("takes its tap handlers from the shared NumberBullMiss actions", () => {
    const shared = Object.keys(numberBullMissTapActions());
    expect(
      Object.keys(bull500Play()).filter((key) => shared.includes(key)),
    ).toEqual(shared);
  });

  it("keeps its keys, in order", () => {
    expect(shapeOf(bull500Play())).toMatchSnapshot();
  });

  it("shares no per-instance state between two instances", () => {
    expect(sharedStateKeys(bull500Play(), bull500Play())).toMatchInlineSnapshot(
      `[]`,
    );
  });
});
