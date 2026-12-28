import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  boardTargetLabel,
  numbersPath,
} from "@modules/game/board-progression.module";

vi.mock("@client/api/sessions", () => ({
  appendBatch: vi.fn(),
  completeSession: vi.fn(),
  fetchActiveSessions: vi.fn(),
  createSession: vi.fn(),
}));

const timers: { onComplete: () => void }[] = [];

vi.mock("@modules/ui/segment-timer.module", () => ({
  SegmentTimer: vi.fn().mockImplementation(function (options: {
    onComplete: () => void;
  }) {
    timers.push(options);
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
  singlesTrainingEngineFactory,
  singlesTrainingV2EngineFactory,
  singlesTrainingV3EngineFactory,
  singlesTrainingV4EngineFactory,
  singlesTrainingV5EngineFactory,
} from "@modules/game/singles-training.engine.module";
import { singlesTrainingPlay } from "@lib/game/singles-training-play.data";
import { BOT_PACING } from "@lib/game/play-bot-seat";
import type {
  SinglesSnapshot,
  SinglesV3Snapshot,
  SinglesV4Snapshot,
  SinglesV5Snapshot,
  Seated,
  SeatFact,
  SinglesTrainingPlayContext,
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
  gameTypeKey: "SINGLES_TRAINING",
  gameTypeName: "Singles Training",
  captureModeKey: "RECREATIONAL",
  inputModeKey: "DETAILED_DARTS",
  rulesetVersionKey: "SINGLES_V1",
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

function defaultConfig(): Seated<SinglesSnapshot> {
  return {
    orderMode: "LOW_TO_HIGH",
    targetOrder: [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25,
    ],
    difficulty: "EASY",
    pointsSingle: 1,
    pointsDouble: 2,
    pointsTreble: 3,
    seats: SEATS,
  };
}

function defaultV3Config(
  scoringMode: "STANDARD" | "ACCURACY" = "STANDARD",
): Seated<SinglesV3Snapshot> {
  return { ...defaultConfig(), scoringMode };
}

function v4Config(
  overrides: Partial<SinglesV4Snapshot> = {},
): Seated<SinglesV4Snapshot> {
  return {
    ...defaultConfig(),
    targetSet: "NUMBERS_ONLY",
    targetOrder: Array.from({ length: 20 }, (_, i) => i + 1),
    scoringMode: "STANDARD",
    ...overrides,
  };
}

/** `n` prior turns (targets 1..n), each 3 SINGLE hits, so a fresh engine
 * rehydrated from it starts exactly at target `n + 1` (or BULL when n = 20),
 * in progress. */
function priorTurnsThroughNumber(n: number): TurnFact[] {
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
      clientKey: `prior-${number}`,
      stageClientKey: "block-1",
      participantRef: "participant-1",
      sequence: number,
      completedAt: "2026-08-01T10:00:00.000Z",
      totalScore: darts.reduce((sum, d) => sum + d.score, 0),
      darts,
    });
  }
  return turns;
}

type GameStub = SinglesTrainingPlayContext["$store"]["game"];

function gameStub(overrides: Partial<GameStub> = {}): GameStub {
  return {
    ...singleSlotRecords(),
    get seats() {
      return this.configSnapshot?.seats ?? [];
    },
    rulesetVersionKey: "SINGLES_V1",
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
    ...singlesTrainingPlay(),
    $store: {
      game: gameStub(gameOverrides),
      settings: settingsStub(settingsOverrides),
    },
    $watch: vi.fn(),
  } as SinglesTrainingPlayContext;
}

beforeEach(() => {
  vi.clearAllMocks();
  resetEngineRegistry();
  registerEngineFactory(singlesTrainingEngineFactory);
  registerEngineFactory(singlesTrainingV2EngineFactory);
  registerEngineFactory(singlesTrainingV3EngineFactory);
  registerEngineFactory(singlesTrainingV4EngineFactory);
  registerEngineFactory(singlesTrainingV5EngineFactory);
  timers.length = 0;
  vi.mocked(fetchActiveSessions).mockResolvedValue([{ ...ACTIVE_SESSION }]);
});

describe("init", () => {
  it("resumes the engine and mirrors its facts into the store on a match", async () => {
    const play = makePlay();
    await play.init.call(play);
    expect(play.hasActiveSession).toBe(true);
    expect(play.engine).not.toBeNull();
  });

  it("resumes the engine for a SINGLES_V2 session just as it does for SINGLES_V1", async () => {
    vi.mocked(fetchActiveSessions).mockResolvedValue([
      { ...ACTIVE_SESSION, rulesetVersionKey: "SINGLES_V2" },
    ]);
    const play = makePlay({
      rulesetVersionKey: "SINGLES_V2",
      configSnapshot: { ...defaultConfig(), difficulty: "HARD" },
    });
    await play.init.call(play);
    expect(play.hasActiveSession).toBe(true);
    expect(play.engine).not.toBeNull();
    expect(play.engine?.rulesetVersionKey).toBe("SINGLES_V2");
  });

  it("resumes the engine for a SINGLES_V3 session just as it does for SINGLES_V1/V2", async () => {
    vi.mocked(fetchActiveSessions).mockResolvedValue([
      { ...ACTIVE_SESSION, rulesetVersionKey: "SINGLES_V3" },
    ]);
    const play = makePlay({
      rulesetVersionKey: "SINGLES_V3",
      configSnapshot: defaultV3Config("ACCURACY"),
    });
    await play.init.call(play);
    expect(play.hasActiveSession).toBe(true);
    expect(play.engine).not.toBeNull();
    expect(play.engine?.rulesetVersionKey).toBe("SINGLES_V3");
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
    const bullDarts: DartFact[] = [1, 2, 3].map((seq) => ({
      sequence: seq,
      intendedTargetNumber: null,
      intendedZoneKey: null,
      hitTargetNumber: 25,
      hitZoneKey: "OUTER_BULL",
      score: 25,
      locationX: null,
      locationY: null,
    }));
    const turns = [
      ...priorTurnsThroughNumber(20),
      {
        clientKey: "prior-bull",
        stageClientKey: "block-1",
        participantRef: "participant-1",
        sequence: 21,
        completedAt: "2026-08-01T10:00:00.000Z",
        totalScore: 75,
        darts: bullDarts,
      },
    ];
    const play = makePlay({ turns });

    await play.init.call(play);

    expect(play.finished).toBe(true);
    expect(play.completionStatus).toBe("succeeded");
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
  });
});

describe("singlesTrainingPlay — per-seat accessors", () => {
  it("currentPointsFor reads the named seat", () => {
    const twoSeats = [
      SEATS[0],
      {
        participantRef: "participant-2",
        displayName: "Opponent",
        sideKey: "B" as const,
        participantTypeKey: "GUEST" as const,
      },
    ];
    const opponentTurns: TurnFact[] = priorTurnsThroughNumber(10).map(
      (turn) => ({
        ...turn,
        clientKey: `opponent-${turn.clientKey}`,
        participantRef: "participant-2",
      }),
    );
    const play = {
      ...singlesTrainingPlay(),
      $store: {
        game: gameStub({
          configSnapshot: { ...defaultConfig(), seats: twoSeats },
        }),
        settings: settingsStub(),
      },
      $watch: vi.fn(),
    } as SinglesTrainingPlayContext;
    play.engine = null;

    play.$store.game.recordFacts({ stages: [STAGE], turns: opponentTurns });

    expect(play.currentPointsFor("participant-2")).toBe("30");
  });
});

describe("state — folds the store's own fact log, not engine.state()", () => {
  it("returns null with no config snapshot", () => {
    const ctx = singlesTrainingPlay() as unknown as {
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
      turns: priorTurnsThroughNumber(3),
    });

    expect(play.currentTargetLabel()).toBe("4");
  });
});

describe("currentTargetLabel / currentPoints / isBullVisit", () => {
  it("starts at target 1 with zero points, not the bull visit", async () => {
    const play = makePlay();
    await play.init.call(play);
    expect(play.currentTargetLabel.call(play)).toBe("1");
    expect(play.currentTargetLabel.call(play)).toBe(
      boardTargetLabel(numbersPath()[0]!),
    );
    expect(play.currentPoints.call(play)).toBe("0");
    expect(play.isBullVisit.call(play)).toBe(false);
  });

  it("shows target 20 after 19 cleared targets", async () => {
    const play = makePlay({ turns: priorTurnsThroughNumber(19) });
    await play.init.call(play);
    expect(play.currentTargetLabel.call(play)).toBe("20");
    expect(play.isBullVisit.call(play)).toBe(false);
  });

  it("shows BULL and isBullVisit true after 20 cleared targets", async () => {
    const play = makePlay({ turns: priorTurnsThroughNumber(20) });
    await play.init.call(play);
    expect(play.currentTargetLabel.call(play)).toBe("BULL");
    expect(play.isBullVisit.call(play)).toBe(true);
  });

  it("shows BULL first under a HIGH_TO_LOW order, not target 1", async () => {
    const play = makePlay({
      configSnapshot: {
        ...defaultConfig(),
        orderMode: "HIGH_TO_LOW",
        targetOrder: [
          25, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3,
          2, 1,
        ],
      },
    });
    await play.init.call(play);
    expect(play.currentTargetLabel.call(play)).toBe("BULL");
    expect(play.isBullVisit.call(play)).toBe(true);
  });
});

describe("recordTap on a number target", () => {
  it("SINGLE adds 1 point and records a SINGLE dart on the current target", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, "SINGLE");

    expect(play.currentPoints.call(play)).toBe("1");
    const dart = play.$store.game.turns[0].darts[0];
    expect(dart.hitTargetNumber).toBe(1);
    expect(dart.hitZoneKey).toBe("SINGLE");
    expect(dart.intendedTargetNumber).toBeNull();
    expect(dart.intendedZoneKey).toBeNull();
  });

  it("DOUBLE adds 2 points, TREBLE adds 3, MISS adds 0", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, "DOUBLE");
    expect(play.currentPoints.call(play)).toBe("2");

    await play.recordTap.call(play, "TREBLE");
    expect(play.currentPoints.call(play)).toBe("5");

    await play.recordTap.call(play, "MISS");
    expect(play.currentPoints.call(play)).toBe("5");
    expect(play.$store.game.turns[0].darts[2].hitZoneKey).toBe("MISS");
    expect(play.$store.game.turns[0].darts[2].hitTargetNumber).toBeNull();
  });

  it("a resolved 3-dart visit advances to the next target", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "SINGLE");

    expect(play.currentTargetLabel.call(play)).toBe("2");
    expect(play.currentPoints.call(play)).toBe("3");
  });
});

describe("recordTap on the BULL visit", () => {
  it("SINGLE records OUTER_BULL for pointsSingle, DOUBLE records INNER_BULL for pointsDouble", async () => {
    const play = makePlay({ turns: priorTurnsThroughNumber(20) });
    await play.init.call(play);

    await play.recordTap.call(play, "SINGLE");
    expect(play.currentPoints.call(play)).toBe("61"); // 60 prior + 1
    let dart = play.$store.game.turns[20].darts[0];
    expect(dart.hitTargetNumber).toBe(25);
    expect(dart.hitZoneKey).toBe("OUTER_BULL");

    await play.recordTap.call(play, "DOUBLE");
    expect(play.currentPoints.call(play)).toBe("63"); // + 2
    dart = play.$store.game.turns[20].darts[1];
    expect(dart.hitTargetNumber).toBe(25);
    expect(dart.hitZoneKey).toBe("INNER_BULL");
  });

  it("MISS on the BULL visit records a bare MISS, not a bull ring", async () => {
    const play = makePlay({ turns: priorTurnsThroughNumber(20) });
    await play.init.call(play);

    await play.recordTap.call(play, "MISS");

    const dart = play.$store.game.turns[20].darts[0];
    expect(dart.hitTargetNumber).toBeNull();
    expect(dart.hitZoneKey).toBe("MISS");
    expect(dart.locationX).toBeNull();
    expect(dart.locationY).toBeNull();
  });

  it("TREBLE is rejected as a no-op instead of silently recording INNER_BULL", async () => {
    const play = makePlay({ turns: priorTurnsThroughNumber(20) });
    await play.init.call(play);

    await play.recordTap.call(play, "TREBLE");

    expect(play.currentPoints.call(play)).toBe("60"); // unchanged
    expect(play.$store.game.turns).toHaveLength(20); // no new turn opened
  });

  it("the BULL visit's 3rd dart completes the session and captures the final points total", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 3 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({ turns: priorTurnsThroughNumber(20) });
    await play.init.call(play);

    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "DOUBLE");
    await play.recordTap.call(play, "MISS");

    expect(play.finished).toBe(true);
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
    expect(play.resultsSnapshot).toEqual({
      winningSideKey: null,
      seats: [
        {
          participantRef: "participant-1",
          sideKey: "A",
          points: 63, // 60 + 1 + 2 + 0
          misses: 1,
          singles: 61, // 60 prior number-target singles + 1 OUTER_BULL
          doubles: 1, // 1 INNER_BULL
          trebles: 0,
          accuracy: "98.41%", // (62/63 * 100).toFixed(2)
          timed: null,
          status: "COMPLETE",
        },
      ],
    });
    expect(play.completionStatus).toBe("succeeded");
    expect(play.resultsTitle.call(play)).toBe("Session complete");
  });
});

describe("undoVisit", () => {
  it("reverts the last dart, restoring the prior points total", async () => {
    const play = makePlay();
    await play.init.call(play);
    await play.recordTap.call(play, "TREBLE");

    play.undoVisit.call(play);

    expect(play.currentPoints.call(play)).toBe("0");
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
  it("returns empty placeholders when the engine is null, instead of throwing", async () => {
    // Stale/foreign fact log: more turns than the numbers path has targets
    // for, so previewSegmentsFor's targetAt(numbersPath(), turns.length - 1)
    // would throw "No target at index N" for N > 20 if not guarded.
    const play = makePlay({ turns: priorTurnsThroughNumber(25) });
    expect(play.engine).toBeNull();
    expect(() => play.previewSegments.call(play)).not.toThrow();
    expect(play.previewSegments.call(play)).toEqual([
      { status: "empty" },
      { status: "empty" },
      { status: "empty" },
    ]);
  });

  it("returns empty placeholders before any dart is thrown this visit", async () => {
    const play = makePlay();
    await play.init.call(play);
    expect(play.previewSegments.call(play)).toEqual([
      { status: "empty" },
      { status: "empty" },
      { status: "empty" },
    ]);
  });

  it("reflects hit/miss by training points for darts thrown so far, placeholders for the rest", async () => {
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

  it("marks a dart that scores board points on a different number as a miss, not a hit", async () => {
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

describe("previewSegments — ACCURACY scoring mode", () => {
  it("marks an OUTER_SINGLE hit on target as a hit, an INNER_SINGLE hit as a miss", async () => {
    const play = makePlay({ configSnapshot: defaultV3Config("ACCURACY") });
    await play.init.call(play);

    await play.commitDart.call(play, {
      hitTargetNumber: 1,
      hitZoneKey: "OUTER_SINGLE",
      locationX: 0,
      locationY: 0,
    });
    await play.commitDart.call(play, {
      hitTargetNumber: 1,
      hitZoneKey: "INNER_SINGLE",
      locationX: 0,
      locationY: 0,
    });

    expect(play.previewSegments.call(play)).toEqual([
      { status: "hit" },
      { status: "miss" },
      { status: "empty" },
    ]);
  });

  it("marks a DOUBLE/TREBLE hit on target as a miss under ACCURACY", async () => {
    const play = makePlay({ configSnapshot: defaultV3Config("ACCURACY") });
    await play.init.call(play);

    await play.commitDart.call(play, {
      hitTargetNumber: 1,
      hitZoneKey: "DOUBLE",
      locationX: 0,
      locationY: 0,
    });

    expect(play.previewSegments.call(play)).toEqual([
      { status: "miss" },
      { status: "empty" },
      { status: "empty" },
    ]);
  });

  it("marks a DOUBLE hit on target as a hit under STANDARD's standardPointsFor dispatch", async () => {
    const play = makePlay({ configSnapshot: defaultV3Config("STANDARD") });
    await play.init.call(play);

    await play.commitDart.call(play, {
      hitTargetNumber: 1,
      hitZoneKey: "DOUBLE",
      locationX: 0,
      locationY: 0,
    });

    expect(play.previewSegments.call(play)).toEqual([
      { status: "hit" },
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

  function twoSeatConfig(): Seated<SinglesSnapshot> {
    return { ...defaultConfig(), seats: TWO_SEATS };
  }

  /** `n` closed rounds (targets 1..n) for one named seat, each 3 SINGLE
   * hits — mirrors the file's own `priorTurnsThroughNumber`, parameterized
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

    // Seat A clears round 1 (target 1; 1 closed turn total so far).
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "SINGLE");
    // Seat B clears round 1 too (2 closed turns total, 1 each).
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "SINGLE");
    // Seat A's round 2, 1st dart: `recordTap` always builds the dart
    // against A's own `targetIndex` from `state()` (target 2) —
    // independent of the bug under test. Only `previewSegments`'s own
    // separate classification is being verified here. With the pre-fix
    // `turns.length - 1` logic, `turns.length` is 3 at this point (2
    // closed + 1 open), so it would check the dart's target(2) against
    // `targetAt(numbersPath, 2)` = target 3 and wrongly report "miss".
    await play.recordTap.call(play, "SINGLE");

    expect(play.previewSegments.call(play)).toEqual([
      { status: "hit" },
      { status: "empty" },
      { status: "empty" },
    ]);
  });

  it("keeps classifying correctly once both seats pass round 10", async () => {
    const play = makePlay({
      configSnapshot: twoSeatConfig(),
      turns: interleavedPriorRounds(10),
    });
    await play.init.call(play);

    // It's seat A's turn for round 11 (0-indexed targetIndex 10, target
    // number 11). Pre-fix, `turns.length - 1` would be 20 at this point
    // (20 prior closed turns + this 1 open one, minus 1) — `targetAt`
    // would resolve index 20 (target 25, the array's last entry) instead
    // of index 10 (target 11), so the dart's target(11) is wrongly
    // checked against target 25 and reported "miss".
    await play.recordTap.call(play, "SINGLE");

    expect(play.previewSegments.call(play)).toEqual([
      { status: "hit" },
      { status: "empty" },
      { status: "empty" },
    ]);
  });
});

describe("missCount / singleCount / doubleCount / trebleCount", () => {
  it("counts zero for every category before any dart is thrown", async () => {
    const play = makePlay();
    await play.init.call(play);

    expect(play.missCount.call(play)).toBe("0");
    expect(play.singleCount.call(play)).toBe("0");
    expect(play.doubleCount.call(play)).toBe("0");
    expect(play.trebleCount.call(play)).toBe("0");
  });

  it("classifies number-target hits by zone and misses separately", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "DOUBLE");
    await play.recordTap.call(play, "TREBLE");

    expect(play.singleCount.call(play)).toBe("1");
    expect(play.doubleCount.call(play)).toBe("1");
    expect(play.trebleCount.call(play)).toBe("1");
    expect(play.missCount.call(play)).toBe("0");
  });

  it("counts bull Bull/Bullseye hits toward singles/doubles, alongside 60 prior number-target singles", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 3 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({ turns: priorTurnsThroughNumber(20) });
    await play.init.call(play);

    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "DOUBLE");
    await play.recordTap.call(play, "MISS");

    expect(play.singleCount.call(play)).toBe("61");
    expect(play.doubleCount.call(play)).toBe("1");
    expect(play.missCount.call(play)).toBe("1");
    expect(play.trebleCount.call(play)).toBe("0");
  });

  it("counts a bounce-out or wrong-number hit as a miss, never toward the ring it landed in", async () => {
    const play = makePlay();
    await play.init.call(play);

    // target is 1: a SINGLE landing on a different number is not a hit.
    await play.commitDart.call(play, {
      hitTargetNumber: 5,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });

    expect(play.singleCount.call(play)).toBe("0");
    expect(play.missCount.call(play)).toBe("1");
  });

  it("sums the four counters to the total darts thrown so far", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "MISS");

    const total =
      Number(play.missCount.call(play)) +
      Number(play.singleCount.call(play)) +
      Number(play.doubleCount.call(play)) +
      Number(play.trebleCount.call(play));
    expect(total).toBe(2);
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

  it("excludes an off-target hit from singles/doubles/trebles, counting it as a miss in the accuracy snapshot", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 3 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({ turns: priorTurnsThroughNumber(20) });
    await play.init.call(play);

    // Final visit targets BULL: a SINGLE landing on number 7 is off-target,
    // not a genuine single hit, even though the zone key is "SINGLE".
    await play.commitDart.call(play, {
      hitTargetNumber: 7,
      hitZoneKey: "SINGLE",
      locationX: null,
      locationY: null,
    });
    await play.recordTap.call(play, "DOUBLE");
    await play.recordTap.call(play, "MISS");

    expect(play.resultsSnapshot).toEqual({
      winningSideKey: null,
      seats: [
        {
          participantRef: "participant-1",
          sideKey: "A",
          points: 62, // 60 + 0 (off-target) + 2 + 0
          misses: 2, // 1 off-target + 1 literal miss
          singles: 60, // prior number-target singles only
          doubles: 1, // 1 INNER_BULL
          trebles: 0,
          accuracy: "96.83%", // (61/63 * 100).toFixed(2)
          timed: null,
          status: "COMPLETE",
        },
      ],
    });
  });

  it("captures a zero-darts session as a 0% hit percentage, not NaN or division by zero", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 0, turns: 0, darts: 0 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay();
    await play.init.call(play);

    await play.uploadAndCompleteSession.call(play);

    expect(play.resultsSnapshot).toEqual({
      winningSideKey: null,
      seats: [
        {
          participantRef: "participant-1",
          sideKey: "A",
          points: 0,
          misses: 0,
          singles: 0,
          doubles: 0,
          trebles: 0,
          accuracy: "0.00%",
          timed: null,
          status: "COMPLETE",
        },
      ],
    });
  });
});

describe("completion — 1v1", () => {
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

  function twoSeatConfig(): Seated<SinglesSnapshot> {
    return { ...defaultConfig(), seats: TWO_SEATS };
  }

  it("marks status TIE, with winningSideKey null, when both seats total the same points", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 21, turns: 42, darts: 126 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({ configSnapshot: twoSeatConfig() });
    await play.init.call(play);

    // Both seats hit SINGLE on every dart of every one of the 21 targets, so
    // each totals the same training-point score — a genuine tie, not a solo
    // session, even though winningSideKey is null in both cases.
    for (let i = 0; i < 21 * 3 * 2; i += 1) {
      await play.recordTap.call(play, "SINGLE");
    }

    expect(play.finished).toBe(true);
    expect(play.completionStatus).toBe("succeeded");
    expect(play.resultsSnapshot?.seats[0]?.status).toBe("TIE");
    expect(play.resultsSnapshot?.seats[1]?.status).toBe("TIE");
    expect(play.resultsSnapshot?.winningSideKey).toBeNull();
    expect(play.resultsTitle.call(play)).toBe("It's a tie!");
  });

  it("names the higher-scoring seat as winner and scopes stats to the owner (PLAYER) seat", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 21, turns: 42, darts: 126 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({ configSnapshot: twoSeatConfig() });
    await play.init.call(play);

    // The rota alternates by whole visit: participant-1 (seat A, PLAYER)
    // throws first each round and hits DOUBLE every dart, participant-2
    // (seat B, GUEST) throws next and misses every dart — a decisive,
    // non-tied win for seat A across all 21 targets.
    for (let round = 0; round < 21; round += 1) {
      await play.recordTap.call(play, "DOUBLE");
      await play.recordTap.call(play, "DOUBLE");
      await play.recordTap.call(play, "DOUBLE");
      await play.recordTap.call(play, "MISS");
      await play.recordTap.call(play, "MISS");
      await play.recordTap.call(play, "MISS");
    }

    expect(play.finished).toBe(true);
    expect(play.completionStatus).toBe("succeeded");
    expect(play.resultsSnapshot?.winningSideKey).toBe("A");
    const seatResults = play.resultsSnapshot?.seats ?? [];
    const ownerResult = seatResults.find(
      (seat) => seat.participantRef === "participant-1",
    );
    expect(ownerResult).toMatchObject({ status: "COMPLETE", misses: 0 });
    expect(ownerResult?.points).toBeGreaterThan(0);
    const opponentResult = seatResults.find(
      (seat) => seat.participantRef === "participant-2",
    );
    expect(opponentResult).toMatchObject({ status: "COMPLETE", points: 0 });
    expect(play.resultsTitle.call(play)).toBe("Levi wins!");
  });
});

describe("completion — HARD/EXTREME elimination", () => {
  it("solo: failing a visit under HARD finishes the session with status LOST", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 3 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({
      configSnapshot: { ...defaultConfig(), difficulty: "HARD" },
    });
    await play.init.call(play);

    await play.recordTap.call(play, "MISS");
    await play.recordTap.call(play, "MISS");
    await play.recordTap.call(play, "MISS");

    expect(play.finished).toBe(true);
    expect(play.resultsSnapshot?.seats[0]?.status).toBe("LOST");
    expect(play.resultsSnapshot?.winningSideKey).toBeNull();
    expect(play.resultsTitle.call(play)).toBe("Game over");
  });

  it("1v1: the surviving seat is WON and the failing seat is LOST, from either seat's own entry", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 2, darts: 6 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({
      configSnapshot: {
        ...defaultConfig(),
        difficulty: "HARD",
        seats: [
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
        ],
      },
    });
    await play.init.call(play);

    await play.recordTap.call(play, "SINGLE"); // owner (A) hits, survives
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "MISS"); // opponent (B) fails
    await play.recordTap.call(play, "MISS");
    await play.recordTap.call(play, "MISS");

    expect(play.finished).toBe(true);
    expect(play.resultsSnapshot?.winningSideKey).toBe("A");
    expect(
      play.resultsSnapshot?.seats.find(
        (s) => s.participantRef === "participant-1",
      )?.status,
    ).toBe("WON");
    expect(
      play.resultsSnapshot?.seats.find(
        (s) => s.participantRef === "participant-2",
      )?.status,
    ).toBe("LOST");
    expect(play.resultsTitle.call(play)).toBe("Opponent missed the target.");
  });

  it("1v1: the failing seat's own owner sees status LOST", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 3 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({
      configSnapshot: {
        ...defaultConfig(),
        difficulty: "HARD",
        seats: [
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
        ],
      },
    });
    await play.init.call(play);

    await play.recordTap.call(play, "MISS"); // owner (A) fails first
    await play.recordTap.call(play, "MISS");
    await play.recordTap.call(play, "MISS");

    expect(play.finished).toBe(true);
    expect(
      play.resultsSnapshot?.seats.find(
        (s) => s.participantRef === "participant-1",
      )?.status,
    ).toBe("LOST");
    expect(play.resultsTitle.call(play)).toBe("Game over");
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
    const play = makePlay({ turns: priorTurnsThroughNumber(20) });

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
  it("starts a fresh session with the same order mode's resolved target order", async () => {
    const play = makePlay({ turns: priorTurnsThroughNumber(20) });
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

    const ascending = [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25,
    ];
    expect(createSession).toHaveBeenCalledWith({
      gameTypeKey: "SINGLES_TRAINING",
      rulesetVersionKey: "SINGLES_V1",
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
      config: {
        source: "template",
        templateRef: "tpl-1",
        overrides: {
          order_mode: "LOW_TO_HIGH",
          target_order: ascending,
          difficulty: "EASY",
        },
      },
    });
    expect(play.$store.game.sessionId).toBe("new-session");
    expect(play.$store.game.turns).toEqual([]);
    expect(play.finished).toBe(false);
    expect(play.completionStatus).toBe("pending");
    expect(play.resultsSnapshot).toBeNull();
    expect(play.hasActiveSession).toBe(true);
  });

  it("preserves the session's own ruleset version (SINGLES_V2) rather than hardcoding SINGLES_V1", async () => {
    const play = makePlay({
      rulesetVersionKey: "SINGLES_V2",
      turns: priorTurnsThroughNumber(20),
      configSnapshot: { ...defaultConfig(), difficulty: "HARD" },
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
        rulesetVersionKey: "SINGLES_V2",
        config: expect.objectContaining({
          overrides: expect.objectContaining({ difficulty: "HARD" }),
        }),
      }),
    );
  });

  it("mints a fresh shuffle for a RANDOM order mode, not the just-finished session's order", async () => {
    const play = makePlay({
      turns: priorTurnsThroughNumber(20),
      configSnapshot: {
        ...defaultConfig(),
        orderMode: "RANDOM",
        targetOrder: [
          25, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19,
          20,
        ],
      },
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

    const call = vi.mocked(createSession).mock.calls[0][0] as {
      config: { overrides: Record<string, unknown> };
    };
    expect(call.config.overrides.order_mode).toBe("RANDOM");
    const sentOrder = call.config.overrides.target_order as number[];
    expect(new Set(sentOrder)).toEqual(
      new Set([
        1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
        25,
      ]),
    );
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

describe("playAgain — scoring_mode presence", () => {
  it("carries scoring_mode when replaying a SINGLES_V3 session", async () => {
    const play = makePlay({
      rulesetVersionKey: "SINGLES_V3",
      turns: priorTurnsThroughNumber(20),
      configSnapshot: defaultV3Config("ACCURACY"),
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
        rulesetVersionKey: "SINGLES_V3",
        config: expect.objectContaining({
          overrides: expect.objectContaining({ scoring_mode: "ACCURACY" }),
        }),
      }),
    );
  });

  it("omits scoring_mode when replaying a SINGLES_V1 session", async () => {
    const play = makePlay({ turns: priorTurnsThroughNumber(20) });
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

    const call = vi.mocked(createSession).mock.calls[0][0] as {
      config: { overrides: Record<string, unknown> };
    };
    expect(call.config.overrides).not.toHaveProperty("scoring_mode");
  });
});

describe("SINGLES_V4 sessions", () => {
  async function tap(
    play: SinglesTrainingPlayContext,
    ring: "SINGLE" | "DOUBLE" | "TREBLE" | "MISS",
    times: number,
  ) {
    for (let i = 0; i < times; i += 1) await play.recordTap.call(play, ring);
  }

  async function overridesOfPlayAgain(config: Seated<SinglesV4Snapshot>) {
    const play = makePlay({
      rulesetVersionKey: "SINGLES_V4",
      turns: priorTurnsThroughNumber(20),
      configSnapshot: config,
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
    const body = vi.mocked(createSession).mock.calls[0][0] as any;
    expect(body.rulesetVersionKey).toBe("SINGLES_V4");
    return { overrides: body.config.overrides, play };
  }

  it("ends a 1-20 run after number 20, with no bull visit", async () => {
    const play = makePlay({
      rulesetVersionKey: "SINGLES_V4",
      turns: priorTurnsThroughNumber(19),
      configSnapshot: v4Config(),
    });
    await play.init.call(play);
    expect(play.currentTargetLabel.call(play)).toBe("20");
    await tap(play, "SINGLE", 3);
    expect(play.finished).toBe(true);
  });

  it("reopens number 20 when the last dart of a 1-20 run is undone", async () => {
    const play = makePlay({
      rulesetVersionKey: "SINGLES_V4",
      turns: priorTurnsThroughNumber(19),
      configSnapshot: v4Config(),
    });
    await play.init.call(play);
    await tap(play, "SINGLE", 2);
    await play.undoVisit.call(play);
    expect(play.$store.game.turns.at(-1)?.darts).toHaveLength(1);
    expect(play.currentTargetLabel.call(play)).toBe("20");
    expect(play.isBullVisit.call(play)).toBe(false);
  });

  it("counts a double as 1 point under 180 and shows it as a hit", async () => {
    const play = makePlay({
      rulesetVersionKey: "SINGLES_V4",
      configSnapshot: v4Config({ scoringMode: "ONE_EIGHTY" }),
    });
    await play.init.call(play);
    await tap(play, "DOUBLE", 1);
    await tap(play, "MISS", 1);
    expect(play.currentPoints.call(play)).toBe("1");
    expect(play.previewSegments.call(play)).toEqual([
      { status: "hit" },
      { status: "miss" },
      { status: "empty" },
    ]);
  });

  it("shows a hit under 180 even when the unused ring points are 0", async () => {
    const play = makePlay({
      rulesetVersionKey: "SINGLES_V4",
      configSnapshot: v4Config({ scoringMode: "ONE_EIGHTY", pointsSingle: 0 }),
    });
    await play.init.call(play);
    await tap(play, "SINGLE", 1);
    expect(play.previewSegments.call(play)[0]).toEqual({ status: "hit" });
  });

  it("play again repeats every V4 option", async () => {
    const { overrides, play } = await overridesOfPlayAgain(
      v4Config({ scoringMode: "ONE_EIGHTY", difficulty: "PROFESSIONAL" }),
    );
    expect(overrides).toEqual({
      order_mode: "LOW_TO_HIGH",
      target_set: "NUMBERS_ONLY",
      target_order: Array.from({ length: 20 }, (_, i) => i + 1),
      difficulty: "PROFESSIONAL",
      scoring_mode: "ONE_EIGHTY",
    });
    expect(play.$store.game.configSnapshot).toMatchObject({
      targetSet: "NUMBERS_ONLY",
      scoringMode: "ONE_EIGHTY",
    });
  });

  it("play again draws 20 fresh targets for a random 1-20 run", async () => {
    const { overrides } = await overridesOfPlayAgain(
      v4Config({ orderMode: "RANDOM" }),
    );
    expect(overrides.target_order).toHaveLength(20);
    expect(overrides.target_order).not.toContain(25);
  });
});

describe("SINGLES_V5 sessions (timed)", () => {
  function makeTimed(
    turns: TurnFact[] = [],
    over: Partial<SinglesV5Snapshot> = {},
  ) {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 1 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    return makePlay({
      rulesetVersionKey: "SINGLES_V5",
      turns,
      configSnapshot: {
        ...v4Config(),
        durationType: "MINUTES",
        durationValue: 10,
        ...over,
      },
      timerExpired: false,
    });
  }

  async function visit(
    play: SinglesTrainingPlayContext,
    ring: "SINGLE" | "MISS",
  ) {
    for (let i = 0; i < 3; i += 1) await play.recordTap.call(play, ring);
  }

  function expire(play: SinglesTrainingPlayContext) {
    timers[0]!.onComplete();
    const [, callback] = vi.mocked(play.$watch).mock.calls[0]!;
    return callback() as unknown as Promise<void>;
  }

  it("starts the clock and names the run", async () => {
    const play = makeTimed();
    await play.init.call(play);
    expect(timers).toHaveLength(1);
    expect(play.isTimed.call(play)).toBe(true);
    expect(play.remainingLabel.call(play)).toBe("10:00");
    expect(play.subtitle.call(play)).toBe("RUN 1 · LOW → HIGH");
  });

  it("starts the next run at 1 after number 20, keeping the best run", async () => {
    const play = makeTimed(priorTurnsThroughNumber(19));
    await play.init.call(play);
    await visit(play, "SINGLE");

    expect(play.finished).toBe(false);
    expect(play.subtitle.call(play)).toBe("RUN 2 · LOW → HIGH");
    expect(play.currentTargetLabel.call(play)).toBe("1");
    expect(play.currentPoints.call(play)).toBe("0");
    expect(play.bestRun.call(play)).toBe("60");
  });

  it("marks the visit that ended a run against its own target", async () => {
    const play = makeTimed(priorTurnsThroughNumber(19));
    await play.init.call(play);
    await visit(play, "SINGLE");
    expect(play.previewSegments.call(play)).toEqual([
      { status: "hit" },
      { status: "hit" },
      { status: "hit" },
    ]);
  });

  it("counts only the run in progress in the readouts", async () => {
    const play = makeTimed(priorTurnsThroughNumber(20));
    await play.init.call(play);
    expect(play.singleCount.call(play)).toBe("0");
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "MISS");
    expect(play.singleCount.call(play)).toBe("1");
  });

  it("restarts, not ends, on a failed Hard visit", async () => {
    const play = makeTimed(priorTurnsThroughNumber(2), { difficulty: "HARD" });
    await play.init.call(play);
    await visit(play, "MISS");
    expect(play.finished).toBe(false);
    expect(play.currentTargetLabel.call(play)).toBe("1");
    expect(play.bestRun.call(play)).toBe("6");
  });

  it("finishes on expiry between visits, with the runs in the result", async () => {
    const play = makeTimed(priorTurnsThroughNumber(20));
    await play.init.call(play);
    await visit(play, "SINGLE");
    await expire(play);

    expect(play.finished).toBe(true);
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
    expect(play.resultsSnapshot?.seats[0]).toMatchObject({
      singles: 63,
      accuracy: "100.00%",
      timed: {
        runsCompleted: 1,
        bestRun: 60,
        runNumber: 2,
        targetAtEnd: "2",
      },
    });
    expect(play.resultsTitle.call(play)).toBe("Time — run 2, on 2");
  });

  it("plays the open visit out after expiry", async () => {
    const play = makeTimed(priorTurnsThroughNumber(1));
    await play.init.call(play);
    await play.recordTap.call(play, "SINGLE");
    await expire(play);
    expect(play.finished).toBe(false);
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "SINGLE");
    expect(play.finished).toBe(true);
  });

  it("undo steps back into the run that just ended", async () => {
    const play = makeTimed(priorTurnsThroughNumber(19));
    await play.init.call(play);
    await visit(play, "SINGLE");
    await play.undoVisit.call(play);
    expect(play.currentTargetLabel.call(play)).toBe("20");
    expect(play.currentPoints.call(play)).toBe("59");
    expect(play.subtitle.call(play)).toBe("RUN 1 · LOW → HIGH");
  });

  it("play again repeats the clock", async () => {
    const play = makeTimed(priorTurnsThroughNumber(1), { durationValue: 12 });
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

    const body = vi.mocked(createSession).mock.calls[0]![0] as any;
    expect(body.rulesetVersionKey).toBe("SINGLES_V5");
    expect(body.config.overrides).toMatchObject({
      duration_type: "MINUTES",
      duration_value: 12,
    });
    expect(timers).toHaveLength(1);
  });

  it("reads as untimed under V4", () => {
    const play = makePlay({
      rulesetVersionKey: "SINGLES_V4",
      configSnapshot: v4Config(),
    });
    expect(play.isTimed.call(play)).toBe(false);
    expect(play.bestRun.call(play)).toBe("");
  });
});

describe("recordDart (board input)", () => {
  it("records a dart via the board path and mirrors it into the store", async () => {
    const play = makePlay({ inputModeKey: "VISUAL_BOARD" });
    await play.init.call(play);

    await play.recordDart.call(play, {
      hitTargetNumber: 1,
      hitZoneKey: "TREBLE",
      locationX: 5,
      locationY: -10,
    });

    const dart = play.$store.game.turns[0].darts[0];
    expect(dart.locationX).toBe(5);
    expect(dart.locationY).toBe(-10);
    expect(play.currentPoints.call(play)).toBe("3");
  });

  it("does nothing once finished", async () => {
    const play = makePlay({ turns: priorTurnsThroughNumber(20) });
    await play.init.call(play);
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "SINGLE");
    expect(play.finished).toBe(true);

    await play.recordDart.call(play, {
      hitTargetNumber: 25,
      hitZoneKey: "OUTER_BULL",
      locationX: 1,
      locationY: 1,
    });

    expect(play.$store.game.turns).toHaveLength(21);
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

  it("schedules the resolved visit's preview to hide 1.5s later under DETAILED_DARTS too", async () => {
    const play = makePlay({ inputModeKey: "DETAILED_DARTS" });
    await play.init.call(play);

    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "SINGLE");

    const clientKey = play.$store.game.turns[0].clientKey;
    expect(play.hiddenTurnKey).toBeNull();
    expect(play.hiddenTimer).not.toBeNull();

    vi.advanceTimersByTime(1500);

    expect(play.hiddenTurnKey).toBe(clientKey);
  });

  it("undoVisit cancels a pending hide timer so a reopened visit stays visible", async () => {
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

    vi.advanceTimersByTime(1000);
    play.undoVisit.call(play);
    vi.advanceTimersByTime(1000);

    expect(play.hiddenTurnKey).toBeNull();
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

function botConfig(): Seated<SinglesSnapshot> {
  return { ...defaultConfig(), seats: BOT_SEATS };
}

describe("singlesTrainingPlay — DartBot opponent", () => {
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

describe("subtitle", () => {
  it("is blank before config loads", () => {
    const play = makePlay({ configSnapshot: null });
    expect(play.subtitle.call(play)).toBe("");
  });

  it("is blank when the stored config has no order mode", () => {
    const play = makePlay({
      configSnapshot: { ...defaultConfig(), orderMode: undefined as never },
    });
    expect(play.subtitle.call(play)).toBe("");
  });

  it.each([
    ["LOW_TO_HIGH", "LOW → HIGH"],
    ["HIGH_TO_LOW", "HIGH → LOW"],
    ["RANDOM", "RANDOM ORDER"],
  ] as const)(
    "names the %s order with the setup wording",
    (orderMode, expected) => {
      const play = makePlay({
        configSnapshot: { ...defaultConfig(), orderMode },
      });
      expect(play.subtitle.call(play)).toBe(expected);
    },
  );
});

describe("singlesTrainingPlay bot flight", () => {
  it("starts with no Dartbot dart in flight", () => {
    expect(singlesTrainingPlay().botFlight).toBeNull();
  });

  it("offers the who-throws-first step on rematch, closed until asked", () => {
    const play = singlesTrainingPlay();
    expect(play.starterOpen).toBe(false);
    expect(play.playAgainStarter).toBeNull();
    expect(typeof play.requestPlayAgain).toBe("function");
  });
});

describe("singles-training shared play-screen parts", () => {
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

describe("singles-training active-seat accessors", () => {
  const pairs = [
    ["currentTargetLabel", "currentTargetLabelFor", ""],
    ["currentPoints", "currentPointsFor", ""],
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

describe("singles-training bot dart without a bot seat in state", () => {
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

describe("singles-training resume", () => {
  it("init builds the engine for its own key and none for another game's", async () => {
    const own = makePlay();
    await own.init.call(own);
    expect(own.engine).not.toBeNull();

    const foreign = makePlay({ rulesetVersionKey: "TUOD_V1" });
    await foreign.init.call(foreign);
    expect(foreign.engine).toBeNull();
  });
});

describe("singles-training per-seat accessors for an unknown seat", () => {
  it.each([
    ["currentTargetLabelFor", ""],
    ["currentPointsFor", ""],
  ] as const)("%s is its blank value", async (name, blank) => {
    const play = makePlay();
    await play.init.call(play);
    expect(play.state()).not.toBeNull();
    expect(play[name]("nobody")).toBe(blank);
  });
});

describe("singles-training when the active ref has no seat", () => {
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
    expect(play.isBullVisit()).toBe(false);
  });

  it("recordTap commits nothing", async () => {
    const play = await ghostTurn();
    const commit = vi.spyOn(play, "commitDart").mockResolvedValue(undefined);
    await play.recordTap("MISS");
    expect(commit).not.toHaveBeenCalled();
  });
});

describe("singles-training recordTap ring mapping", () => {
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

describe("singles-training previewSegments seat round", () => {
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

describe("singles-training ring count accessors", () => {
  const names = [
    "missCount",
    "singleCount",
    "doubleCount",
    "trebleCount",
  ] as const;

  it.each(names)(
    "%s and its per-seat pair are 0 before config loads",
    (name) => {
      const play = makePlay({ configSnapshot: null });
      expect(play[name]()).toBe("0");
      expect(play[`${name}For`]("participant-1")).toBe("0");
    },
  );

  it("a TREBLE tap on the target counts one treble for the seat", async () => {
    const play = makePlay();
    await play.init.call(play);
    await play.recordTap("TREBLE");
    const seatRef = play.$store.game.turns[0].participantRef;
    expect(play.trebleCount()).toBe("1");
    expect(play.trebleCountFor(seatRef)).toBe("1");
    expect(play.singleCountFor(seatRef)).toBe("0");
    expect(play.missCountFor("nobody")).toBe("0");
  });
});

describe("singlesTrainingPlay playAgain", () => {
  it.each([null, "TUOD_V1"])(
    "starts no session for a version this page does not serve (%s)",
    async (rulesetVersionKey) => {
      vi.mocked(createSession).mockClear();
      const game = { rulesetVersionKey, configSnapshot: {}, templateRef: "t" };
      const page = Object.assign(singlesTrainingPlay(), { $store: { game } });
      await page.playAgain.call(page as never);
      expect(createSession).not.toHaveBeenCalled();
      expect(page.playAgainLoading).toBe(false);
    },
  );
});

describe("singlesTrainingPlay shape", () => {
  it("keeps its keys, in order", () => {
    expect(shapeOf(singlesTrainingPlay())).toMatchSnapshot();
  });

  it("shares no per-instance state between two instances", () => {
    expect(
      sharedStateKeys(singlesTrainingPlay(), singlesTrainingPlay()),
    ).toMatchInlineSnapshot(`[]`);
  });
});
