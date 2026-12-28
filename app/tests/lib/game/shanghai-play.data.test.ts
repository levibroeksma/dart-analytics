import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("@client/api/sessions", () => ({
  appendBatch: vi.fn(),
  completeSession: vi.fn(),
  fetchActiveSessions: vi.fn(),
  createSession: vi.fn(),
}));

const segmentTimerInstances: Array<{ options: Record<string, unknown> }> = [];

vi.mock("@modules/ui/segment-timer.module", () => ({
  SegmentTimer: vi.fn().mockImplementation(function (
    options: Record<string, unknown>,
  ) {
    segmentTimerInstances.push({ options });
    return { start: vi.fn(), stop: vi.fn(), unlockAudio: vi.fn() };
  }),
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
import {
  shanghaiEngineFactory,
  shanghaiV2EngineFactory,
  shanghaiV3EngineFactory,
  shanghaiV4EngineFactory,
} from "@modules/game/shanghai.engine.module";
import { shanghaiPlay } from "@lib/game/shanghai-play.data";
import { BOT_PACING } from "@lib/game/play-bot-seat";
import { skillProfileForLevel } from "@modules/dartbot/skill-profile.module";
import { createDartRng } from "@modules/dartbot/rng.module";
import { throwDart as botThrowDart } from "@modules/dartbot/throw-engine.module";
import { chooseTarget } from "@modules/dartbot/strategy/dictated.strategy.module";
import type {
  ShanghaiSnapshot,
  ShanghaiV2Snapshot,
  ShanghaiV3Snapshot,
  ShanghaiV4Snapshot,
  Seated,
  SeatFact,
  ShanghaiPlayContext,
} from "@lib/types";
import type { DartFact, StageFact, TurnFact } from "@modules/types";
import { shapeOf, sharedStateKeys } from "../../support/factory-shape";
import { singleSlotRecords } from "../../support/single-slot-records";

const SEATS = [
  {
    participantRef: "participant-1",
    displayName: "Levi",
    sideKey: "A",
    participantTypeKey: "PLAYER" as const,
  },
];

const ACTIVE_SESSION = {
  sessionId: "s1",
  gameTypeKey: "SHANGHAI",
  gameTypeName: "Shanghai",
  captureModeKey: "RECREATIONAL",
  inputModeKey: "DETAILED_DARTS",
  rulesetVersionKey: "SHANGHAI_V1",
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

function defaultConfig(): Seated<ShanghaiSnapshot> {
  return { seats: SEATS };
}

/** `count` prior rounds on the numbers `first..first + count - 1`, each 3
 * SINGLE hits, so a fresh engine rehydrated from it starts exactly after them,
 * in progress, scoring face value. */
function priorRoundsOver(first: number, count: number): TurnFact[] {
  const turns: TurnFact[] = [];
  for (let round = 1; round <= count; round += 1) {
    const number = first + round - 1;
    const darts: DartFact[] = [1, 2, 3].map((seq) => ({
      sequence: seq,
      intendedTargetNumber: null,
      intendedZoneKey: null,
      hitTargetNumber: number,
      hitZoneKey: "SINGLE",
      score: number,
      locationX: null,
      locationY: null,
    }));
    turns.push({
      clientKey: `prior-${number}`,
      stageClientKey: "block-1",
      participantRef: "participant-1",
      sequence: round,
      completedAt: "2026-08-14T10:00:00.000Z",
      totalScore: darts.reduce((sum, d) => sum + d.score, 0),
      darts,
    });
  }
  return turns;
}

/** `n` prior rounds (numbers 1..n) of a full-board session. */
function priorRoundsThroughNumber(n: number): TurnFact[] {
  return priorRoundsOver(1, n);
}

type GameStub = ShanghaiPlayContext["$store"]["game"];

function gameStub(overrides: Partial<GameStub> = {}): GameStub {
  return {
    ...singleSlotRecords(),
    get seats() {
      return this.configSnapshot?.seats ?? [];
    },
    rulesetVersionKey: "SHANGHAI_V1",
    sessionId: "s1",
    templateRef: "tpl-1",
    configSnapshot: defaultConfig(),
    captureModeKey: "RECREATIONAL",
    inputModeKey: "DETAILED_DARTS",
    stages: [STAGE],
    turns: [],
    idempotencyKey: null,
    loading: false,
    setSessionModes: vi.fn(function (
      this: GameStub,
      modes: { captureModeKey: string; inputModeKey: string },
    ) {
      this.captureModeKey = modes.captureModeKey;
      this.inputModeKey = modes.inputModeKey;
    }),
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

type SettingsStub = { captureModeKey: string; inputModeKey: string };

function settingsStub(overrides: Partial<SettingsStub> = {}): SettingsStub {
  return {
    captureModeKey: "RECREATIONAL",
    inputModeKey: "DETAILED_DARTS",
    ...overrides,
  };
}

function makePlay(
  gameOverrides: Partial<GameStub> = {},
  settingsOverrides: Partial<SettingsStub> = {},
) {
  return {
    ...shanghaiPlay(),
    $store: {
      game: gameStub(gameOverrides),
      settings: settingsStub(settingsOverrides),
    },
    $watch: vi.fn(),
  } as ShanghaiPlayContext;
}

beforeEach(() => {
  vi.clearAllMocks();
  resetEngineRegistry();
  registerEngineFactory(shanghaiEngineFactory);
  registerEngineFactory(shanghaiV2EngineFactory);
  registerEngineFactory(shanghaiV3EngineFactory);
  registerEngineFactory(shanghaiV4EngineFactory);
  segmentTimerInstances.length = 0;
  vi.mocked(fetchActiveSessions).mockResolvedValue([{ ...ACTIVE_SESSION }]);
});

describe("init", () => {
  it("resumes the engine and mirrors its facts into the store on a match", async () => {
    const play = makePlay();
    await play.init.call(play);
    expect(play.hasActiveSession).toBe(true);
    expect(play.engine).not.toBeNull();
  });

  it("resumes a SHANGHAI_V2 session via its own engine factory, not just SHANGHAI_V1 — reported: play page stuck on 'no active session' for every V2 session", async () => {
    const v2Config: Seated<ShanghaiV2Snapshot> = {
      seats: SEATS,
      difficulty: "HARD",
    };
    vi.mocked(fetchActiveSessions).mockResolvedValue([
      { ...ACTIVE_SESSION, rulesetVersionKey: "SHANGHAI_V2" },
    ]);
    const play = makePlay({
      rulesetVersionKey: "SHANGHAI_V2",
      configSnapshot: v2Config,
    });
    await play.init.call(play);
    expect(play.hasActiveSession).toBe(true);
    expect(play.engine).not.toBeNull();
  });

  it("resumes a SHANGHAI_V3 session over its configured range", async () => {
    const v3Config: Seated<ShanghaiV3Snapshot> = {
      seats: SEATS,
      difficulty: "NORMAL",
      rangeStart: 13,
      rangeEnd: 20,
      instantWin: false,
    };
    vi.mocked(fetchActiveSessions).mockResolvedValue([
      { ...ACTIVE_SESSION, rulesetVersionKey: "SHANGHAI_V3" },
    ]);
    const play = makePlay({
      rulesetVersionKey: "SHANGHAI_V3",
      configSnapshot: v3Config,
    });
    await play.init.call(play);
    expect(play.hasActiveSession).toBe(true);
    expect(play.engine?.state().seats[0].rangeStart).toBe(13);
  });

  it("leaves hasActiveSession false when there is no server session for this game", async () => {
    vi.mocked(fetchActiveSessions).mockResolvedValue([]);
    const play = makePlay();
    await play.init.call(play);
    expect(play.hasActiveSession).toBe(false);
    expect(play.engine).toBeNull();
  });

  it("shows no session for a session held elsewhere, never abandoning it", async () => {
    vi.mocked(fetchActiveSessions).mockResolvedValue([
      { ...ACTIVE_SESSION, sessionId: "other" },
    ]);
    const play = makePlay({ sessionId: "s1" });
    await play.init.call(play);

    expect(completeSession).not.toHaveBeenCalled();
    expect(play.reconciliationFailed).toBe(false);
    expect(play.hasActiveSession).toBe(false);
  });

  it("resuming an already-terminal engine finishes the session instead of leaving it silently playable", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 3 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const missDarts: DartFact[] = [1, 2, 3].map((seq) => ({
      sequence: seq,
      intendedTargetNumber: null,
      intendedZoneKey: null,
      hitTargetNumber: null,
      hitZoneKey: "MISS",
      score: 0,
      locationX: null,
      locationY: null,
    }));
    const turns = [
      ...priorRoundsThroughNumber(19),
      {
        clientKey: "prior-20",
        stageClientKey: "block-1",
        participantRef: "participant-1",
        sequence: 20,
        completedAt: "2026-08-14T10:00:00.000Z",
        totalScore: 0,
        darts: missDarts,
      },
    ];
    const play = makePlay({ turns });

    await play.init.call(play);

    expect(play.finished).toBe(true);
    expect(play.completionStatus).toBe("succeeded");
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
  });
});

describe("currentTargetLabel / roundLabel / currentScore / isBullVisit", () => {
  it("starts at round 1 with zero score, and isBullVisit is always false", async () => {
    const play = makePlay();
    await play.init.call(play);
    expect(play.currentTargetLabel.call(play)).toBe("1");
    expect(play.roundLabel.call(play)).toBe("1/20");
    expect(play.currentScore.call(play)).toBe("0");
    expect(play.isBullVisit.call(play)).toBe(false);
  });

  it("shows round 20 after 19 rounds cleared", async () => {
    const play = makePlay({ turns: priorRoundsThroughNumber(19) });
    await play.init.call(play);
    expect(play.currentTargetLabel.call(play)).toBe("20");
    expect(play.roundLabel.call(play)).toBe("20/20");
    expect(play.isBullVisit.call(play)).toBe(false);
  });
});

describe("recordTap", () => {
  it("SINGLE adds 1 point and records a SINGLE dart on the current round's number", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, "SINGLE");

    expect(play.currentScore.call(play)).toBe("1");
    const dart = play.$store.game.turns[0].darts[0];
    expect(dart.hitTargetNumber).toBe(1);
    expect(dart.hitZoneKey).toBe("SINGLE");
    expect(dart.intendedTargetNumber).toBeNull();
    expect(dart.intendedZoneKey).toBeNull();
  });

  it("a 3-SINGLE visit advances to round 2 without a Shanghai", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "SINGLE");

    expect(play.currentTargetLabel.call(play)).toBe("2");
    expect(play.currentScore.call(play)).toBe("3");
    expect(play.finished).toBe(false);
  });

  it("SINGLE, DOUBLE, TREBLE in one visit wins instantly with a Shanghai", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 3 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "DOUBLE");
    await play.recordTap.call(play, "TREBLE");

    expect(play.finished).toBe(true);
    expect(play.resultsSnapshot).toEqual({
      status: "SHANGHAI",
      winningSideKey: null,
      seats: [
        {
          participantRef: "participant-1",
          sideKey: "A",
          score: 6,
          round: 1,
          accuracy: "100.00%",
          trebles: 1,
          doubles: 1,
          singles: 1,
        },
      ],
    });
    expect(play.completionStatus).toBe("succeeded");
    expect(play.resultsTitle.call(play)).toBe("Shanghai!");
  });

  it("MISS adds 0 and still counts toward the 3-dart visit", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, "MISS");

    expect(play.currentScore.call(play)).toBe("0");
    expect(play.$store.game.turns[0].darts[0].hitZoneKey).toBe("MISS");
    expect(play.$store.game.turns[0].darts[0].hitTargetNumber).toBeNull();
  });
});

describe("completion at round 20", () => {
  it("completes without a Shanghai after round 20's 3rd dart", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 3 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({ turns: priorRoundsThroughNumber(19) });
    await play.init.call(play);

    await play.recordTap.call(play, "MISS");
    await play.recordTap.call(play, "MISS");
    await play.recordTap.call(play, "MISS");

    expect(play.finished).toBe(true);
    expect(play.resultsSnapshot).toEqual({
      status: "COMPLETE",
      winningSideKey: null,
      seats: [
        {
          participantRef: "participant-1",
          sideKey: "A",
          score: 3 * ((19 * 20) / 2),
          round: 20,
          accuracy: "95.00%",
          trebles: 0,
          doubles: 0,
          singles: 57,
        },
      ],
    });
    expect(play.resultsTitle.call(play)).toBe("Session complete");
  });

  it("reports SHANGHAI, not COMPLETE, when round 20 itself is a Shanghai", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 3 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({ turns: priorRoundsThroughNumber(19) });
    await play.init.call(play);

    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "DOUBLE");
    await play.recordTap.call(play, "TREBLE");

    expect(play.resultsSnapshot).toEqual({
      status: "SHANGHAI",
      winningSideKey: null,
      seats: [
        {
          participantRef: "participant-1",
          sideKey: "A",
          score: 3 * ((19 * 20) / 2) + 20 + 40 + 60,
          round: 20,
          accuracy: "100.00%",
          trebles: 1,
          doubles: 1,
          singles: 58,
        },
      ],
    });
    expect(play.resultsTitle.call(play)).toBe("Shanghai!");
  });
});

describe("shanghaiPlay — per-seat accessors", () => {
  it("currentScoreFor and roundLabelFor read the named seat", () => {
    const twoSeats = [
      SEATS[0],
      {
        participantRef: "participant-2",
        displayName: "Opponent",
        sideKey: "B" as const,
        participantTypeKey: "GUEST" as const,
      },
    ];
    const opponentRounds: TurnFact[] = priorRoundsThroughNumber(4).map(
      (turn) => ({
        ...turn,
        clientKey: `opponent-${turn.clientKey}`,
        participantRef: "participant-2",
      }),
    );
    const play = {
      ...shanghaiPlay(),
      $store: {
        game: gameStub({ configSnapshot: { seats: twoSeats } }),
        settings: settingsStub(),
      },
      $watch: vi.fn(),
    } as ShanghaiPlayContext;
    play.engine = null;

    play.$store.game.recordFacts({
      stages: [STAGE],
      turns: [...priorRoundsThroughNumber(1), ...opponentRounds],
    });

    expect(play.currentScoreFor("participant-2")).toBe("30");
    expect(play.roundLabelFor("participant-2")).toBe("5/20");
  });
});

describe("state — folds the store's own fact log, not engine.state()", () => {
  it("returns null with no config snapshot", () => {
    const ctx = shanghaiPlay() as unknown as {
      $store: { game: { configSnapshot: null } };
      state: () => null;
    };
    ctx.$store = { game: { configSnapshot: null } };
    expect(ctx.state()).toBeNull();
  });

  it("reflects a dart recorded via $store.game.recordFacts, with no live engine", () => {
    const play = makePlay();
    play.engine = null;

    play.$store.game.recordFacts({
      stages: [STAGE],
      turns: priorRoundsThroughNumber(3),
    });

    expect(play.currentScore()).toBe("18");
  });
});

describe("session completion — 1v1", () => {
  const TWO_SEATS = [
    {
      participantRef: "participant-1",
      displayName: "Levi",
      sideKey: "A",
      participantTypeKey: "PLAYER" as const,
    },
    {
      participantRef: "participant-2",
      displayName: "Opponent",
      sideKey: "B",
      participantTypeKey: "GUEST" as const,
    },
  ];

  function twoSeatConfig(): Seated<ShanghaiSnapshot> {
    return { seats: TWO_SEATS };
  }

  it("ends the whole match instantly on either seat's Shanghai, naming that seat the winner", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 3 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({ configSnapshot: twoSeatConfig() });
    await play.init.call(play);

    // Seat A throws first and hits a Shanghai on its own first visit, mid
    // round for seat B — the match ends immediately regardless.
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "DOUBLE");
    await play.recordTap.call(play, "TREBLE");

    expect(play.finished).toBe(true);
    expect(play.completionStatus).toBe("succeeded");
    expect(play.resultsSnapshot).toEqual({
      status: "SHANGHAI",
      winningSideKey: "A",
      seats: [
        {
          participantRef: "participant-1",
          sideKey: "A",
          score: 6,
          round: 1,
          accuracy: "100.00%",
          trebles: 1,
          doubles: 1,
          singles: 1,
        },
        {
          participantRef: "participant-2",
          sideKey: "B",
          score: 0,
          round: 1,
          accuracy: "0.00%",
          trebles: 0,
          doubles: 0,
          singles: 0,
        },
      ],
    });
    expect(play.resultsTitle.call(play)).toBe("Levi hits a Shanghai!");
  });

  it("marks status TIE, with winningSideKey null, when both seats finish with the same score and no Shanghai", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 40, turns: 40, darts: 120 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({ configSnapshot: twoSeatConfig() });
    await play.init.call(play);

    // Both seats miss every dart of all 20 rounds — a genuine 0-0 tie, not
    // a solo session, even though winningSideKey is null in both cases.
    for (let i = 0; i < 120; i += 1) {
      await play.recordTap.call(play, "MISS");
    }

    expect(play.finished).toBe(true);
    expect(play.completionStatus).toBe("succeeded");
    expect(play.resultsSnapshot?.status).toBe("TIE");
    expect(play.resultsSnapshot?.winningSideKey).toBeNull();
    expect(play.resultsSnapshot?.seats).toEqual([
      {
        participantRef: "participant-1",
        sideKey: "A",
        score: 0,
        round: 20,
        accuracy: "0.00%",
        trebles: 0,
        doubles: 0,
        singles: 0,
      },
      {
        participantRef: "participant-2",
        sideKey: "B",
        score: 0,
        round: 20,
        accuracy: "0.00%",
        trebles: 0,
        doubles: 0,
        singles: 0,
      },
    ]);
    expect(play.resultsTitle.call(play)).toBe("Tie — same score!");
  });

  it("names the higher-scoring seat the winner once both complete all 20 rounds without a Shanghai", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 40, turns: 40, darts: 120 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({ configSnapshot: twoSeatConfig() });
    await play.init.call(play);

    // Seat A scores a SINGLE on every dart of every round (never a Shanghai
    // — SINGLE alone never trips the single/double/treble check); seat B
    // misses every dart, so A's total strictly exceeds B's by the end.
    for (let round = 0; round < 20; round += 1) {
      await play.recordTap.call(play, "SINGLE");
      await play.recordTap.call(play, "SINGLE");
      await play.recordTap.call(play, "SINGLE");
      await play.recordTap.call(play, "MISS");
      await play.recordTap.call(play, "MISS");
      await play.recordTap.call(play, "MISS");
    }

    expect(play.finished).toBe(true);
    expect(play.completionStatus).toBe("succeeded");
    expect(play.resultsSnapshot?.status).toBe("COMPLETE");
    expect(play.resultsSnapshot?.winningSideKey).toBe("A");
    expect(play.resultsSnapshot?.seats).toEqual([
      {
        participantRef: "participant-1",
        sideKey: "A",
        score: 3 * ((20 * 21) / 2),
        round: 20,
        accuracy: "100.00%",
        trebles: 0,
        doubles: 0,
        singles: 60,
      },
      {
        participantRef: "participant-2",
        sideKey: "B",
        score: 0,
        round: 20,
        accuracy: "0.00%",
        trebles: 0,
        doubles: 0,
        singles: 0,
      },
    ]);
    expect(play.resultsTitle.call(play)).toBe("Levi wins!");
  });
});

describe("undoVisit", () => {
  it("reverts the last dart, restoring the prior score", async () => {
    const play = makePlay();
    await play.init.call(play);
    await play.recordTap.call(play, "TREBLE");

    play.undoVisit.call(play);

    expect(play.currentScore.call(play)).toBe("0");
    expect(play.$store.game.turns).toHaveLength(0);
  });

  it("clears hiddenTurnKey set by a resolved visit", async () => {
    vi.useFakeTimers();
    const play = makePlay();
    await play.init.call(play);
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "SINGLE");
    vi.advanceTimersByTime(1500);
    expect(play.hiddenTurnKey).not.toBeNull();

    play.undoVisit.call(play);

    expect(play.hiddenTurnKey).toBeNull();
    vi.useRealTimers();
  });
});

describe("previewSegments", () => {
  it("returns empty placeholders before any dart is thrown this visit", async () => {
    const play = makePlay();
    await play.init.call(play);
    expect(play.previewSegments.call(play)).toEqual([
      { status: "empty" },
      { status: "empty" },
      { status: "empty" },
    ]);
  });

  it("reflects hit/miss for darts thrown so far, placeholders for the rest", async () => {
    const play = makePlay();
    await play.init.call(play);
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "MISS");

    expect(play.previewSegments.call(play)).toEqual([
      { status: "hit" },
      { status: "miss" },
      { status: "empty" },
    ]);
  });

  it("marks a dart that hits a different number as a miss, not a hit", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.commitDart.call(play, {
      hitTargetNumber: 5,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });

    expect(play.previewSegments.call(play)).toEqual([
      { status: "miss" },
      { status: "empty" },
      { status: "empty" },
    ]);
  });
});

describe("previewSegments — reveal-then-clear timer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("keeps all 3 darts visible for 1.5s after the visit resolves, then clears", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "MISS");
    await play.recordTap.call(play, "MISS");

    expect(play.previewSegments.call(play)).toEqual([
      { status: "hit" },
      { status: "miss" },
      { status: "miss" },
    ]);

    vi.advanceTimersByTime(1500);

    expect(play.previewSegments.call(play)).toEqual([
      { status: "empty" },
      { status: "empty" },
      { status: "empty" },
    ]);
  });
});

describe("previewSegments — 1v1 seat scoping", () => {
  const TWO_SEATS = [
    {
      participantRef: "participant-1",
      displayName: "Levi",
      sideKey: "A",
      participantTypeKey: "PLAYER" as const,
    },
    {
      participantRef: "participant-2",
      displayName: "Opponent",
      sideKey: "B",
      participantTypeKey: "GUEST" as const,
    },
  ];

  function twoSeatConfig(): Seated<ShanghaiSnapshot> {
    return { seats: TWO_SEATS };
  }

  /** `n` closed rounds (numbers 1..n) for one named seat, each 3 SINGLE
   * hits — mirrors the file's own `priorRoundsThroughNumber`, parameterized
   * by seat so two seats' prior rounds can be interleaved in one `turns`
   * array. `sequence` is offset by `seqOffset` so two seats' turns never
   * collide on the same sequence number. */
  function priorRoundsFor(
    participantRef: string,
    n: number,
    seqOffset: number,
  ): TurnFact[] {
    const turns: TurnFact[] = [];
    for (let number = 1; number <= n; number += 1) {
      const darts: DartFact[] = [1, 2, 3].map((seq) => ({
        sequence: seq,
        intendedTargetNumber: null,
        intendedZoneKey: null,
        hitTargetNumber: number,
        hitZoneKey: "SINGLE",
        score: number,
        locationX: null,
        locationY: null,
      }));
      turns.push({
        clientKey: `${participantRef}-round-${number}`,
        stageClientKey: "block-1",
        participantRef,
        sequence: seqOffset + number,
        completedAt: "2026-08-14T10:00:00.000Z",
        totalScore: darts.reduce((sum, d) => sum + d.score, 0),
        darts,
      });
    }
    return turns;
  }

  /** Both seats' first `n` rounds, interleaved A, B, A, B, ... — the shape
   * a real 1v1 session's turn log actually has (alternating throwers), not
   * every seat's rounds grouped together. */
  function interleavedPriorRounds(n: number): TurnFact[] {
    const a = priorRoundsFor("participant-1", n, 0);
    const b = priorRoundsFor("participant-2", n, n);
    const merged: TurnFact[] = [];
    for (let i = 0; i < n; i += 1) {
      merged.push(a[i], b[i]);
    }
    return merged;
  }

  it("classifies a dart against the throwing seat's own round, not the combined turn count", async () => {
    const play = makePlay({ configSnapshot: twoSeatConfig() });
    await play.init.call(play);

    // Seat A clears round 1 (1 closed turn total so far).
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "SINGLE");
    // Seat B clears round 1 too (2 closed turns total, 1 each).
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "SINGLE");
    // Seat A's round 2, 1st dart: `recordTap` itself always builds the dart
    // against A's own `targetIndex` from `state()` (target number 2) —
    // independent of the bug under test. Only `previewSegments`'s own
    // separate classification is being verified here. With the pre-fix
    // `turns.length - 1` logic, `turns.length` is 3 at this point (2 closed
    // + 1 open) so it would check dart.hitTargetNumber(2) against
    // targetNumberAt(2) = 3 and wrongly report "miss".
    await play.recordTap.call(play, "SINGLE");

    expect(play.previewSegments.call(play)).toEqual([
      { status: "hit" },
      { status: "empty" },
      { status: "empty" },
    ]);
  });

  it("keeps classifying correctly once both seats pass round 10 — reported: preview stops working past target 11", async () => {
    const play = makePlay({
      configSnapshot: twoSeatConfig(),
      turns: interleavedPriorRounds(10),
    });
    await play.init.call(play);

    // It's seat A's turn for round 11 (0-indexed targetIndex 10, target
    // number 11). Pre-fix, `turns.length - 1` would be 20 at this point (20
    // prior closed turns + this 1 open one, minus 1) — `targetNumberAt(20)`
    // throws, since Shanghai's numbers path only covers indices 0..19
    // before the terminal BULL entry. This reproduces the issue's own
    // "preview stops working past target 11" report as a literal throw.
    await play.recordTap.call(play, "SINGLE");

    expect(() => play.previewSegments.call(play)).not.toThrow();
    expect(play.previewSegments.call(play)).toEqual([
      { status: "hit" },
      { status: "empty" },
      { status: "empty" },
    ]);
  });
});

describe("completion", () => {
  it("marks completionStatus failed on a real upload error", async () => {
    vi.mocked(appendBatch).mockRejectedValue(new Error("network down"));
    const play = makePlay();
    await play.init.call(play);

    await play.uploadAndCompleteSession.call(play);

    expect(play.completionStatus).toBe("failed");
    expect(play.completionError).toBe(
      "Could not save your game. Check your connection and retry.",
    );
  });

  it("treats SESSION_ALREADY_COMPLETED as success", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 0, darts: 0 },
    });
    vi.mocked(completeSession).mockRejectedValue({
      code: "SESSION_ALREADY_COMPLETED",
    });
    const play = makePlay();
    await play.init.call(play);

    await play.uploadAndCompleteSession.call(play);

    expect(play.completionStatus).toBe("succeeded");
  });
});

describe("back", () => {
  it("resets the store and navigates to /games", async () => {
    const locationSpy = { href: "" };
    vi.stubGlobal("location", locationSpy);
    const play = makePlay();

    await play.back.call(play);

    expect(play.$store.game.reset).toHaveBeenCalled();
    expect(locationSpy.href).toBe("/games");
  });
});

describe("abandonAndExit", () => {
  it("with turns: appendBatch then completeSession ABANDONED, reset, navigate", async () => {
    const locationSpy = { href: "" };
    vi.stubGlobal("location", locationSpy);
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 1 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "ABANDONED",
      completedAt: "now",
    });
    const play = makePlay({ turns: priorRoundsThroughNumber(19) });

    await play.abandonAndExit.call(play);

    expect(appendBatch).toHaveBeenCalledTimes(1);
    expect(completeSession).toHaveBeenCalledWith("s1", "ABANDONED");
    expect(play.$store.game.reset).toHaveBeenCalled();
    expect(locationSpy.href).toBe("/games");
  });

  it("with zero turns: skips the batch call entirely", async () => {
    const locationSpy = { href: "" };
    vi.stubGlobal("location", locationSpy);
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "ABANDONED",
      completedAt: "now",
    });
    const play = makePlay({ turns: [] });

    await play.abandonAndExit.call(play);

    expect(appendBatch).not.toHaveBeenCalled();
    expect(completeSession).toHaveBeenCalledWith("s1", "ABANDONED");
  });
});

describe("playAgain", () => {
  it("starts a fresh session under the player's current mode pair with no overrides", async () => {
    const play = makePlay({ turns: priorRoundsThroughNumber(19) });
    play.completionStatus = "succeeded";
    play.finished = true;

    vi.mocked(createSession).mockResolvedValue({
      sessionId: "new-session",
      participants: [
        {
          ref: "new-participant",
          displayName: "Player",
          participantTypeKey: "PLAYER",
        },
      ],
    } as any);

    await play.playAgain.call(play);

    expect(createSession).toHaveBeenCalledWith({
      gameTypeKey: "SHANGHAI",
      rulesetVersionKey: "SHANGHAI_V1",
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
      config: { source: "template", templateRef: "tpl-1" },
    });
    expect(play.$store.game.sessionId).toBe("new-session");
    expect(play.$store.game.turns).toEqual([]);
    expect(play.finished).toBe(false);
    expect(play.completionStatus).toBe("pending");
    expect(play.resultsSnapshot).toBeNull();
    expect(play.hasActiveSession).toBe(true);
  });

  it("replays under the session's own SHANGHAI_V2 ruleset, not a hardcoded SHANGHAI_V1", async () => {
    const play = makePlay({
      rulesetVersionKey: "SHANGHAI_V2",
      turns: priorRoundsThroughNumber(19),
      configSnapshot: { seats: SEATS, difficulty: "HARD" },
    });
    play.completionStatus = "succeeded";
    play.finished = true;

    vi.mocked(createSession).mockResolvedValue({
      sessionId: "new-session",
      participants: [
        {
          ref: "new-participant",
          displayName: "Player",
          participantTypeKey: "PLAYER",
        },
      ],
    } as any);

    await play.playAgain.call(play);

    expect(createSession).toHaveBeenCalledWith(
      expect.objectContaining({ rulesetVersionKey: "SHANGHAI_V2" }),
    );
    expect(play.$store.game.sessionId).toBe("new-session");
    expect(play.hasActiveSession).toBe(true);
  });

  it("keeps the prior SHANGHAI_V2 difficulty in the next session's snapshot", async () => {
    const play = makePlay({
      rulesetVersionKey: "SHANGHAI_V2",
      turns: priorRoundsThroughNumber(19),
      configSnapshot: { seats: SEATS, difficulty: "HARD" },
    });
    play.completionStatus = "succeeded";
    play.finished = true;
    vi.mocked(createSession).mockResolvedValue({
      sessionId: "new-session",
      participants: [
        {
          ref: "new-participant",
          displayName: "Player",
          participantTypeKey: "PLAYER",
        },
      ],
    } as any);

    await play.playAgain.call(play);

    expect(play.$store.game.configSnapshot).toMatchObject({
      difficulty: "HARD",
    });
  });

  it("carries the prior SHANGHAI_V2 difficulty as a template override — reported #581: the V2 template has no difficulty, so a bare replay failed VALIDATION_FAILED", async () => {
    const play = makePlay({
      rulesetVersionKey: "SHANGHAI_V2",
      turns: priorRoundsThroughNumber(19),
      configSnapshot: { seats: SEATS, difficulty: "HARD" },
    });
    play.completionStatus = "succeeded";
    play.finished = true;

    vi.mocked(createSession).mockResolvedValue({
      sessionId: "new-session",
      participants: [
        {
          ref: "new-participant",
          displayName: "Player",
          participantTypeKey: "PLAYER",
        },
      ],
    } as any);

    await play.playAgain.call(play);

    expect(createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        config: {
          source: "template",
          templateRef: "tpl-1",
          overrides: { difficulty: "HARD" },
        },
      }),
    );
    expect(play.$store.game.configSnapshot).toEqual(
      expect.objectContaining({ difficulty: "HARD" }),
    );
  });

  it("no-ops when the store has no ruleset version key to replay under", async () => {
    const play = makePlay({ rulesetVersionKey: null });
    play.completionStatus = "succeeded";
    play.finished = true;

    await play.playAgain.call(play);

    expect(createSession).not.toHaveBeenCalled();
    expect(play.finished).toBe(true);
  });

  it("surfaces an error and leaves the modal open when session creation fails", async () => {
    const play = makePlay();
    play.completionStatus = "succeeded";
    play.finished = true;
    vi.mocked(createSession).mockRejectedValue(new Error("boom"));

    await play.playAgain.call(play);

    expect(play.playAgainError).toBe(
      "Could not start a new session. Try again.",
    );
    expect(play.finished).toBe(true);
  });
});

describe("recordDart (board input)", () => {
  it("records a dart via the board path and mirrors it into the store", async () => {
    const play = makePlay({ inputModeKey: "VISUAL_BOARD" });
    await play.init.call(play);

    await play.recordDart.call(play, {
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: 5,
      locationY: -10,
    });

    const dart = play.$store.game.turns[0].darts[0];
    expect(dart.locationX).toBe(5);
    expect(dart.locationY).toBe(-10);
    expect(play.currentScore.call(play)).toBe("1");
  });

  it("does nothing once finished", async () => {
    const play = makePlay({ inputModeKey: "VISUAL_BOARD" });
    await play.init.call(play);
    play.finished = true;

    await play.recordDart.call(play, {
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: 5,
      locationY: -10,
    });

    expect(play.$store.game.turns).toHaveLength(0);
  });
});

describe("reveal-then-clear under VISUAL_BOARD", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("hides the resolved visit's markers 1.5s after the 3rd dart", async () => {
    vi.mocked(fetchActiveSessions).mockResolvedValue([
      { ...ACTIVE_SESSION, inputModeKey: "VISUAL_BOARD" },
    ]);
    const play = makePlay({ inputModeKey: "VISUAL_BOARD" });
    await play.init.call(play);

    await play.recordDart.call(play, {
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: 1,
      locationY: 1,
    });
    await play.recordDart.call(play, {
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: 1,
      locationY: 1,
    });
    await play.recordDart.call(play, {
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: 1,
      locationY: 1,
    });

    const clientKey = play.$store.game.turns[0].clientKey;
    expect(play.hiddenTurnKey).toBeNull();
    // Reviewed against board-input.data.ts's getTurns() generalization: this
    // still reads the store's turns through the now-parameterized accessor.
    expect(play.visitMarkers.call(play)).not.toEqual([]);

    vi.advanceTimersByTime(1500);

    expect(play.hiddenTurnKey).toBe(clientKey);
    expect(play.visitMarkers.call(play)).toEqual([]);
  });
});

const BOT_SEATS: SeatFact[] = [
  ...SEATS,
  {
    participantRef: "bot-1",
    displayName: "DartBot",
    sideKey: "B",
    participantTypeKey: "DARTBOT",
    dartbot: { level: 8, seed: 424242, levelSource: "MANUAL" },
  },
];

function botConfig(): Seated<ShanghaiSnapshot> {
  return { seats: BOT_SEATS };
}

describe("shanghaiPlay — DartBot opponent", () => {
  it("paces the bot's darts with the shared BOT_PACING", async () => {
    vi.useFakeTimers();
    const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");
    const play = makePlay({ configSnapshot: botConfig() });
    await play.init.call(play);

    await play.recordTap.call(play, "MISS");
    await play.recordTap.call(play, "MISS");
    const handOver = play.recordTap.call(play, "MISS");
    await vi.runAllTimersAsync();
    await handOver;

    expect(setTimeoutSpy).toHaveBeenCalledWith(
      expect.any(Function),
      BOT_PACING.postThrowMs,
    );
    setTimeoutSpy.mockRestore();
    vi.useRealTimers();
  });

  it("throws automatically once it becomes the bot's turn, without any UI action", async () => {
    const play = makePlay({ configSnapshot: botConfig() });
    await play.init.call(play);

    // Three darts closes the human's visit and hands the turn to the bot,
    // whose own visit should follow with no further calls from this test.
    await play.recordTap.call(play, "MISS");
    await play.recordTap.call(play, "MISS");
    await play.recordTap.call(play, "MISS");

    const botTurns = play
      .engine!.facts()
      .turns.filter((turn) => turn.participantRef === "bot-1");
    expect(botTurns.length).toBeGreaterThan(0);
    expect(play.botThrowing).toBe(false);
  });

  it("undoVisit returns control to the human across the bot's own turn", async () => {
    const play = makePlay({ configSnapshot: botConfig() });
    await play.init.call(play);

    await play.recordTap.call(play, "MISS");
    await play.recordTap.call(play, "MISS");
    await play.recordTap.call(play, "MISS");
    // The bot has now thrown its own visit automatically.
    expect(play.engine!.state().activeParticipantRef).toBe("participant-1");

    await play.undoVisit.call(play);

    expect(play.engine!.state().activeParticipantRef).toBe("participant-1");
  });
});

function v3Config(
  rangeStart: number,
  rangeEnd: number,
  patch: Partial<Seated<ShanghaiV3Snapshot>> = {},
): Seated<ShanghaiV3Snapshot> {
  return {
    seats: SEATS,
    difficulty: "NORMAL",
    rangeStart,
    rangeEnd,
    instantWin: true,
    ...patch,
  };
}

function makeV3Play(
  config: Seated<ShanghaiV3Snapshot>,
  turns: TurnFact[] = [],
) {
  return makePlay({
    rulesetVersionKey: "SHANGHAI_V3",
    configSnapshot: config,
    turns,
  });
}

describe("SHANGHAI_V3 range on the play screen", () => {
  it("reads the round within a 13-20 range and the range's own number", async () => {
    const play = makeV3Play(v3Config(13, 20), priorRoundsOver(13, 2));
    await play.init.call(play);
    expect(play.subtitle.call(play)).toBe("ROUND 3 OF 8");
    expect(play.currentTargetLabel.call(play)).toBe("15");
    expect(play.roundLabel.call(play)).toBe("3/8");
  });

  it("marks round 1's dart on the range start a hit in a 13-20 session", async () => {
    const play = makeV3Play(v3Config(13, 20));
    await play.init.call(play);
    await play.recordTap.call(play, "DOUBLE");
    expect(play.previewSegments.call(play)[0]).toEqual({ status: "hit" });
  });

  it("keeps the full-board header strings for V1", async () => {
    const play = makePlay({ turns: priorRoundsThroughNumber(6) });
    await play.init.call(play);
    expect(play.subtitle.call(play)).toBe("ROUND 7 OF 20");
    expect(play.roundLabel.call(play)).toBe("7/20");
  });

  it("scores a treble tap against the range start", async () => {
    const play = makeV3Play(v3Config(13, 20));
    await play.init.call(play);
    await play.recordTap.call(play, "TREBLE");
    expect(play.state.call(play)?.seats[0].totalScore).toBe(39);
  });

  it("marks a dart on the round's number a hit and the old index number a miss", async () => {
    const play = makeV3Play(v3Config(13, 20), priorRoundsOver(13, 2));
    await play.init.call(play);
    await play.recordTap.call(play, "SINGLE");
    await play.commitDart.call(play, {
      hitTargetNumber: 3,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });
    expect(play.previewSegments.call(play)).toEqual([
      { status: "hit" },
      { status: "miss" },
      { status: "empty" },
    ]);
  });

  it("counts an offset session's darts against its own numbers in the results", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 3 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makeV3Play(v3Config(11, 12), priorRoundsOver(11, 1));
    await play.init.call(play);

    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "SINGLE");

    expect(play.finished).toBe(true);
    expect(play.resultsSnapshot).toEqual({
      status: "COMPLETE",
      winningSideKey: null,
      seats: [
        {
          participantRef: "participant-1",
          sideKey: "A",
          score: 3 * 11 + 3 * 12,
          round: 2,
          accuracy: "100.00%",
          trebles: 0,
          doubles: 0,
          singles: 6,
        },
      ],
    });
  });

  it("aims the DartBot at the range's own number", async () => {
    const play = makePlay({
      rulesetVersionKey: "SHANGHAI_V3",
      configSnapshot: v3Config(13, 20, { seats: BOT_SEATS }),
    });
    await play.init.call(play);
    await play.recordTap.call(play, "MISS");
    await play.recordTap.call(play, "MISS");
    await play.recordTap.call(play, "MISS");

    const firstBotDart = play
      .engine!.facts()
      .turns.find((turn) => turn.participantRef === "bot-1")!.darts[0];
    const expected = botThrowDart(
      chooseTarget({ target: { kind: "NUMBER", number: 13 } }),
      skillProfileForLevel(8),
      createDartRng(424242, 0),
    );
    expect(firstBotDart.hitTargetNumber).toBe(expected.hit.targetNumber);
    expect(firstBotDart.hitZoneKey).toBe(expected.hit.zoneKey);
  });

  it("plays again from a V3 session keeping range, win rule and difficulty", async () => {
    const play = makeV3Play(
      v3Config(13, 20, { difficulty: "HARD", instantWin: false }),
      priorRoundsOver(13, 8),
    );
    play.completionStatus = "succeeded";
    play.finished = true;
    vi.mocked(createSession).mockResolvedValue({
      sessionId: "new-session",
      participants: [
        {
          ref: "new-participant",
          displayName: "Player",
          participantTypeKey: "PLAYER",
        },
      ],
    } as any);

    await play.playAgain.call(play);

    expect(createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        rulesetVersionKey: "SHANGHAI_V3",
        config: expect.objectContaining({
          overrides: {
            difficulty: "HARD",
            range_start: 13,
            range_end: 20,
            instant_win: false,
          },
        }),
      }),
    );
    expect(play.$store.game.configSnapshot).toMatchObject({
      rangeStart: 13,
      rangeEnd: 20,
      instantWin: false,
      difficulty: "HARD",
    });
  });
});

describe("SHANGHAI_V4 timed on the play screen", () => {
  const timedConfig = (): Seated<ShanghaiV4Snapshot> => ({
    ...v3Config(19, 20, { instantWin: false }),
    durationType: "MINUTES",
    durationValue: 10,
  });

  function makeTimed(turns: TurnFact[] = [], patch: Partial<GameStub> = {}) {
    vi.mocked(fetchActiveSessions).mockResolvedValue([
      { ...ACTIVE_SESSION, rulesetVersionKey: "SHANGHAI_V4" },
    ]);
    vi.mocked(appendBatch).mockResolvedValue({ accepted: 1 } as never);
    vi.mocked(completeSession).mockResolvedValue({} as never);
    return makePlay({
      rulesetVersionKey: "SHANGHAI_V4",
      configSnapshot: timedConfig(),
      timerExpired: false,
      turns,
      ...patch,
    });
  }

  /** Runs the clock out and fires the watcher the page registered for it. */
  function expire(play: ShanghaiPlayContext) {
    (segmentTimerInstances[0].options.onComplete as () => void)();
    const watchCall = vi
      .mocked(play.$watch)
      .mock.calls.find(([key]) => key === "$store.game.timerExpired");
    return (watchCall?.[1] as () => Promise<void>)();
  }

  async function tapSingles(play: ShanghaiPlayContext, count: number) {
    for (let dart = 0; dart < count; dart += 1) await play.recordTap("SINGLE");
  }

  it("starts the countdown and reads as timed, with no best run yet", async () => {
    const play = makeTimed();
    await play.init();
    expect(segmentTimerInstances).toHaveLength(1);
    expect(play.isTimed()).toBe(true);
    expect(play.remainingLabel()).toBe("10:00");
    expect(play.subtitle()).toBe("RUN 1 · ROUND 1 OF 2");
    expect(play.bestRun()).toBe("–");
  });

  it("starts the next run after the range and shows the best one", async () => {
    const play = makeTimed(priorRoundsOver(19, 2));
    await play.init();
    expect(play.finished).toBe(false);
    expect(play.subtitle()).toBe("RUN 2 · ROUND 1 OF 2");
    expect(play.currentTargetLabel()).toBe("19");
    expect(play.currentScore()).toBe("0");
    expect(play.bestRun()).toBe("117");
  });

  it("shows a finished run of no points as the best run, not as a dash", async () => {
    const play = makeTimed();
    await play.init();
    for (let dart = 0; dart < 6; dart += 1) await play.recordTap("MISS");
    expect(play.subtitle()).toBe("RUN 2 · ROUND 1 OF 2");
    expect(play.bestRun()).toBe("0");
  });

  it("judges the second run's darts against its own numbers", async () => {
    const play = makeTimed(priorRoundsOver(19, 2));
    await play.init();
    await play.recordTap("SINGLE");
    expect(play.previewSegments()[0]).toMatchObject({ status: "hit" });
  });

  it("finishes on expiry between visits, naming runs, best run and number", async () => {
    const play = makeTimed(priorRoundsOver(19, 2));
    await play.init();
    await tapSingles(play, 3);
    await expire(play);
    expect(play.finished).toBe(true);
    expect(play.resultsSnapshot?.seats[0]).toMatchObject({
      score: 57,
      accuracy: "100.00%",
      runs: 1,
      bestRun: "117",
      targetAtEnd: "20",
    });
    expect(play.resultsTitle()).toBe("Time — 1 run, on 20");
  });

  it("waits for the open visit to close after expiry", async () => {
    const play = makeTimed();
    await play.init();
    await tapSingles(play, 1);
    await expire(play);
    expect(play.finished).toBe(false);
    await tapSingles(play, 2);
    expect(play.finished).toBe(true);
    expect(play.resultsTitle()).toBe("Time — 0 runs, on 20");
  });

  it("finishes a reloaded session whose clock already ran out", async () => {
    const play = makeTimed(priorRoundsOver(19, 1), { timerExpired: true });
    await play.init();
    expect(play.finished).toBe(true);
  });

  it("shows no best run and starts no clock in an untimed game", async () => {
    const play = makeTimed([], {
      configSnapshot: {
        ...timedConfig(),
        durationType: "UNTIMED",
        durationValue: null,
      },
    });
    await play.init();
    expect(segmentTimerInstances).toHaveLength(0);
    expect(play.isTimed()).toBe(false);
    expect(play.bestRun()).toBe("");
    expect(play.subtitle()).toBe("ROUND 1 OF 2");
  });

  it("plays again with the same clock, restarted", async () => {
    const play = makeTimed();
    play.finished = true;
    vi.mocked(createSession).mockResolvedValue({
      sessionId: "s2",
      participants: [
        {
          ref: "new-participant",
          displayName: "Player",
          participantTypeKey: "PLAYER",
        },
      ],
    } as never);
    await play.playAgain();
    expect(createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        rulesetVersionKey: "SHANGHAI_V4",
        config: expect.objectContaining({
          overrides: expect.objectContaining({
            instant_win: false,
            duration_type: "MINUTES",
            duration_value: 10,
          }),
        }),
      }),
    );
    expect(segmentTimerInstances).toHaveLength(1);
  });
});

describe("playAgain — DartBot opponent", () => {
  it("replays with the bot seat and re-seats the snapshot onto the new participants", async () => {
    const play = makePlay({ configSnapshot: botConfig() });
    play.completionStatus = "succeeded";
    play.finished = true;
    vi.mocked(createSession).mockResolvedValue({
      sessionId: "new-session",
      participants: [
        {
          ref: "p-new",
          displayName: "Levi",
          participantTypeKey: "PLAYER",
        },
        {
          ref: "bot-new",
          displayName: "DartBot",
          participantTypeKey: "DARTBOT",
          dartbot: { level: 8, seed: 7, levelSource: "MANUAL" },
        },
      ],
    } as any);

    await play.playAgain.call(play);

    expect(createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        participants: [
          { participantTypeKey: "PLAYER", sideKey: "A" },
          { participantTypeKey: "DARTBOT", level: 8, sideKey: "B" },
        ],
      }),
    );
    expect(play.playAgainError).toBe("");
    expect(play.$store.game.sessionId).toBe("new-session");
    expect(
      play.$store.game.configSnapshot?.seats.map((s) => s.participantRef),
    ).toEqual(["p-new", "bot-new"]);
  });

  it("names the server's error code when session creation is rejected", async () => {
    const play = makePlay({ configSnapshot: botConfig() });
    play.completionStatus = "succeeded";
    play.finished = true;
    vi.mocked(createSession).mockRejectedValue(
      Object.assign(new Error("active"), { code: "SESSION_ALREADY_ACTIVE" }),
    );

    await play.playAgain.call(play);

    expect(play.playAgainError).toBe(
      "Could not start a new session (SESSION_ALREADY_ACTIVE). Try again.",
    );
    expect(play.finished).toBe(true);
  });
});

describe("subtitle", () => {
  it("is blank before config loads", () => {
    const play = makePlay({ configSnapshot: null });
    expect(play.subtitle.call(play)).toBe("");
  });

  it("counts rounds of 20", () => {
    const play = makePlay();
    expect(play.subtitle.call(play)).toBe("ROUND 1 OF 20");
  });

  it("reads the last round", () => {
    const play = makePlay({ turns: priorRoundsThroughNumber(19) });
    expect(play.subtitle.call(play)).toBe("ROUND 20 OF 20");
  });
});

describe("shanghaiPlay bot flight", () => {
  it("starts with no Dartbot dart in flight", () => {
    expect(shanghaiPlay().botFlight).toBeNull();
  });

  it("offers the who-throws-first step on rematch, closed until asked", () => {
    const play = shanghaiPlay();
    expect(play.starterOpen).toBe(false);
    expect(play.playAgainStarter).toBeNull();
    expect(typeof play.requestPlayAgain).toBe("function");
  });
});

describe("shanghai shared play-screen parts", () => {
  it("recordDart before init ignores the dart", async () => {
    const play = makePlay();
    const commit = vi.spyOn(play, "commitDart").mockResolvedValue(undefined);
    const before = [...play.$store.game.turns];
    await play.recordDart({
      hitTargetNumber: null,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });
    expect(commit).not.toHaveBeenCalled();
    expect(play.$store.game.turns).toEqual(before);
    expect(play.engine).toBeNull();
  });

  it("recordDart after finish ignores the dart", async () => {
    const play = makePlay();
    const commit = vi.spyOn(play, "commitDart").mockResolvedValue(undefined);
    play.engine = {} as never;
    play.finished = true;
    await play.recordDart({
      hitTargetNumber: null,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });
    expect(commit).not.toHaveBeenCalled();
  });
});

describe("shanghai active-seat accessors", () => {
  const pairs = [
    ["currentTargetLabel", "currentTargetLabelFor", ""],
    ["roundLabel", "roundLabelFor", ""],
    ["currentScore", "currentScoreFor", ""],
    ["bestRun", "bestRunFor", ""],
  ] as const;

  it.each(pairs)(
    "%s() is its fallback before state exists",
    (name, forName, fallback) => {
      const play = makePlay();
      vi.spyOn(play, "state").mockReturnValue(null);
      const read = vi.spyOn(play, forName);
      expect(play[name]()).toBe(fallback);
      expect(read).not.toHaveBeenCalled();
    },
  );

  it.each(pairs)("%s() reads %s for the active seat", (name, forName) => {
    const play = makePlay();
    vi.spyOn(play, "state").mockReturnValue({
      activeParticipantRef: "seat-active",
    } as never);
    const read = vi.spyOn(play, forName).mockReturnValue("from-seat");
    expect(play[name]()).toBe("from-seat");
    expect(read).toHaveBeenCalledWith("seat-active");
  });
});

describe("shanghai bot dart without a bot seat in state", () => {
  it("rejects the bot visit and clears botThrowing", async () => {
    const play = makePlay();
    Object.defineProperty(play.$store.game, "seats", {
      value: [
        {
          participantRef: "bot-x",
          participantTypeKey: "DARTBOT",
          sideKey: "B",
          dartbot: { level: 5, seed: 1 },
        },
      ],
    });
    play.engine = {
      state: () => ({ activeParticipantRef: "bot-x" }),
    } as never;
    vi.spyOn(play, "state").mockReturnValue({
      activeParticipantRef: "bot-x",
      seats: [],
    } as never);
    await expect(play.maybeRunBotVisit()).rejects.toThrow(
      "DartBot has no seat in this session's engine state",
    );
    expect(play.botThrowing).toBe(false);
  });
});

describe("shanghai resume", () => {
  it("init builds the engine for its own key and none for another game's", async () => {
    const own = makePlay();
    await own.init.call(own);
    expect(own.engine).not.toBeNull();

    const foreign = makePlay({ rulesetVersionKey: "TUOD_V1" });
    await foreign.init.call(foreign);
    expect(foreign.engine).toBeNull();
  });
});

describe("shanghai per-seat accessors for an unknown seat", () => {
  it.each([
    ["currentTargetLabelFor", ""],
    ["roundLabelFor", ""],
    ["currentScoreFor", ""],
  ] as const)("%s is its blank value", async (name, blank) => {
    const play = makePlay();
    await play.init.call(play);
    expect(play.state()).not.toBeNull();
    expect(play[name]("nobody")).toBe(blank);
  });
});

describe("shanghai when the active ref has no seat", () => {
  async function ghostTurn() {
    const play = makePlay();
    await play.init.call(play);
    vi.spyOn(play, "state").mockReturnValue({
      activeParticipantRef: "ghost",
      seats: [],
    } as never);
    return play;
  }

  it("active-seat reads are blank", async () => {
    const play = await ghostTurn();
    expect(play.subtitle()).toBe("");
  });

  it("recordTap commits nothing", async () => {
    const play = await ghostTurn();
    const commit = vi.spyOn(play, "commitDart").mockResolvedValue(undefined);
    await play.recordTap("MISS");
    expect(commit).not.toHaveBeenCalled();
  });
});

describe("shanghai recordTap ring mapping", () => {
  it("a MISS tap commits a dart with no target number", async () => {
    const play = makePlay();
    await play.init.call(play);
    const commit = vi.spyOn(play, "commitDart").mockResolvedValue(undefined);
    await play.recordTap("MISS");
    expect(commit).toHaveBeenCalledWith({
      hitTargetNumber: null,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });
  });

  it("a TREBLE tap commits the treble on the current number", async () => {
    const play = makePlay();
    await play.init.call(play);
    const commit = vi.spyOn(play, "commitDart").mockResolvedValue(undefined);
    await play.recordTap("TREBLE");
    expect(commit).toHaveBeenCalledWith({
      hitTargetNumber: Number(play.currentTargetLabel()),
      hitZoneKey: "TREBLE",
      locationX: null,
      locationY: null,
    });
  });
});

describe("shanghai previewSegments seat round", () => {
  it("is three empty segments before any turn", async () => {
    const play = makePlay();
    await play.init.call(play);
    expect(play.$store.game.turns).toEqual([]);
    expect(play.previewSegments().map((segment) => segment.status)).toEqual([
      "empty",
      "empty",
      "empty",
    ]);
  });

  it("marks a dart on the first round's number as a hit", async () => {
    const play = makePlay();
    await play.init.call(play);
    await play.recordTap("SINGLE");
    expect(play.previewSegments()[0].status).toBe("hit");
  });
});

describe("shanghaiPlay playAgain", () => {
  it.each([null, "TUOD_V1"])(
    "starts no session for a version this page does not serve (%s)",
    async (rulesetVersionKey) => {
      vi.mocked(createSession).mockClear();
      const game = { rulesetVersionKey, configSnapshot: {}, templateRef: "t" };
      const page = Object.assign(shanghaiPlay(), { $store: { game } });
      await page.playAgain.call(page as never);
      expect(createSession).not.toHaveBeenCalled();
      expect(page.playAgainLoading).toBe(false);
    },
  );
});

describe("shanghaiPlay shape", () => {
  it("keeps its keys, in order", () => {
    expect(shapeOf(shanghaiPlay())).toMatchSnapshot();
  });

  it("shares no per-instance state between two instances", () => {
    expect(
      sharedStateKeys(shanghaiPlay(), shanghaiPlay()),
    ).toMatchInlineSnapshot(`[]`);
  });
});
