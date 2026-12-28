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

const segmentTimerInstances: Array<{
  options: Record<string, unknown>;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
  unlockAudio: ReturnType<typeof vi.fn>;
}> = [];

vi.mock("@modules/ui/segment-timer.module", () => ({
  SegmentTimer: vi.fn().mockImplementation(function (
    options: Record<string, unknown>,
  ) {
    const instance = {
      options,
      start: vi.fn(),
      stop: vi.fn(),
      unlockAudio: vi.fn(),
    };
    segmentTimerInstances.push(instance);
    return instance;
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
  aroundTheClockEngineFactory,
  aroundTheClockV2EngineFactory,
  aroundTheClockV3EngineFactory,
  aroundTheClockV5EngineFactory,
} from "@modules/game/around-the-clock.engine.module";
import { aroundTheClockPlay } from "@lib/game/around-the-clock-play.data";
import { BOT_PACING } from "@lib/game/play-bot-seat";
import type {
  AroundTheClockSnapshot,
  AroundTheClockV2Snapshot,
  AroundTheClockV5Snapshot,
  AroundTheClockPlayContext,
  Seated,
  SeatFact,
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
  gameTypeKey: "AROUND_THE_CLOCK",
  gameTypeName: "Around the Clock",
  captureModeKey: "RECREATIONAL",
  inputModeKey: "DETAILED_DARTS",
  rulesetVersionKey: "AROUND_THE_CLOCK_V1",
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

function defaultConfig(): Seated<AroundTheClockSnapshot> {
  return { seats: SEATS };
}

/** `n` prior turns, each hitting exactly one number with a SINGLE and closing
 * with 2 misses, so a fresh engine rehydrated from it sits at target index
 * `n` (number `n + 1`), in progress. */
function priorTurnsThroughNumber(n: number): TurnFact[] {
  const turns: TurnFact[] = [];
  for (let number = 1; number <= n; number += 1) {
    const darts: DartFact[] = [
      {
        sequence: 1,
        intendedTargetNumber: null,
        intendedZoneKey: null,
        hitTargetNumber: number,
        hitZoneKey: "SINGLE",
        score: number,
        locationX: null,
        locationY: null,
      },
      {
        sequence: 2,
        intendedTargetNumber: null,
        intendedZoneKey: null,
        hitTargetNumber: null,
        hitZoneKey: "MISS",
        score: 0,
        locationX: null,
        locationY: null,
      },
      {
        sequence: 3,
        intendedTargetNumber: null,
        intendedZoneKey: null,
        hitTargetNumber: null,
        hitZoneKey: "MISS",
        score: 0,
        locationX: null,
        locationY: null,
      },
    ];
    turns.push({
      clientKey: `prior-${number}`,
      stageClientKey: "block-1",
      participantRef: "participant-1",
      sequence: number,
      completedAt: "2026-08-15T10:00:00.000Z",
      totalScore: number,
      darts,
    });
  }
  return turns;
}

type GameStub = AroundTheClockPlayContext["$store"]["game"];

function gameStub(overrides: Partial<GameStub> = {}): GameStub {
  return {
    ...singleSlotRecords(),
    get seats() {
      return this.configSnapshot?.seats ?? [];
    },
    rulesetVersionKey: "AROUND_THE_CLOCK_V1",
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
    ...aroundTheClockPlay(),
    $store: {
      game: gameStub(gameOverrides),
      settings: settingsStub(settingsOverrides),
    },
    $watch: vi.fn(),
  } as AroundTheClockPlayContext;
}

beforeEach(() => {
  vi.clearAllMocks();
  resetEngineRegistry();
  registerEngineFactory(aroundTheClockEngineFactory);
  registerEngineFactory(aroundTheClockV2EngineFactory);
  registerEngineFactory(aroundTheClockV3EngineFactory);
  registerEngineFactory(aroundTheClockV5EngineFactory);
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

  it("leaves hasActiveSession false when there is no server session for this game", async () => {
    vi.mocked(fetchActiveSessions).mockResolvedValue([]);
    const play = makePlay();
    await play.init.call(play);
    expect(play.hasActiveSession).toBe(false);
    expect(play.engine).toBeNull();
  });
});

describe("currentTargetLabel / turnsSoFar / isBullVisit", () => {
  it("starts at number 1 with zero turns, and isBullVisit is false", async () => {
    const play = makePlay();
    await play.init.call(play);
    expect(play.currentTargetLabel.call(play)).toBe("1");
    expect(play.currentTargetLabel.call(play)).toBe(
      boardTargetLabel(numbersPath()[0]!),
    );
    expect(play.turnsSoFar.call(play)).toBe("0");
    expect(play.isBullVisit.call(play)).toBe(false);
  });

  it("shows BULL after all 20 numbers are cleared", async () => {
    const play = makePlay({ turns: priorTurnsThroughNumber(20) });
    await play.init.call(play);
    expect(play.currentTargetLabel.call(play)).toBe("BULL");
    expect(play.isBullVisit.call(play)).toBe(true);
    expect(play.turnsSoFar.call(play)).toBe("20");
  });
});

describe("title", () => {
  it("names Around the Clock for a plain run", () => {
    const play = makePlay();
    expect(play.title.call(play)).toBe("Around the Clock");
  });

  it("names Nine Lives once lives are on", () => {
    const play = makePlay({
      configSnapshot: {
        seats: SEATS,
        pathDirection: "LOW_TO_HIGH",
        oddsFirst: false,
        segmentRule: "ANY",
        difficulty: "EASY",
        durationType: "UNTIMED",
        durationValue: null,
        lives: 3,
      },
    });
    expect(play.title.call(play)).toBe("Nine Lives");
  });

  it("falls back to Around the Clock before config loads", () => {
    const play = makePlay({ configSnapshot: null });
    expect(play.title.call(play)).toBe("Around the Clock");
  });
});

describe("subtitle", () => {
  it("is blank before config loads", () => {
    const play = makePlay({ configSnapshot: null });
    expect(play.subtitle.call(play)).toBe("");
  });

  it("names lap 1 and the path's ends", () => {
    const play = makePlay();
    expect(play.subtitle.call(play)).toBe("LAP 1 · 1 → 20");
  });

  it("keeps the number before BULL as the path's end once BULL is the target", () => {
    const play = makePlay({ turns: priorTurnsThroughNumber(20) });
    expect(play.subtitle.call(play)).toBe("LAP 1 · 1 → 20");
  });
});

describe("recordTap", () => {
  it("SINGLE advances the target and records a SINGLE dart", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, "SINGLE");

    expect(play.currentTargetLabel.call(play)).toBe("2");
    const dart = play.$store.game.turns[0].darts[0];
    expect(dart.hitTargetNumber).toBe(1);
    expect(dart.hitZoneKey).toBe("SINGLE");
    expect(dart.intendedTargetNumber).toBeNull();
    expect(dart.intendedZoneKey).toBeNull();
  });

  it("a hit-then-hit visit clears two numbers in one visit (mid-visit advance)", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "DOUBLE");
    await play.recordTap.call(play, "MISS");

    expect(play.currentTargetLabel.call(play)).toBe("3");
    expect(play.$store.game.turns).toHaveLength(1);
    expect(play.$store.game.turns[0].darts).toHaveLength(3);
    expect(play.finished).toBe(false);
  });

  it("MISS adds no advance and still counts toward the 3-dart visit", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, "MISS");

    expect(play.currentTargetLabel.call(play)).toBe("1");
    expect(play.$store.game.turns[0].darts[0].hitZoneKey).toBe("MISS");
    expect(play.$store.game.turns[0].darts[0].hitTargetNumber).toBeNull();
  });

  it("on the BULL visit, SINGLE taps OUTER_BULL and DOUBLE taps INNER_BULL, and TREBLE is a no-op", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 1 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({ turns: priorTurnsThroughNumber(20) });
    await play.init.call(play);

    await play.recordTap.call(play, "TREBLE");
    expect(play.$store.game.turns).toHaveLength(20);

    await play.recordTap.call(play, "SINGLE");
    expect(play.finished).toBe(true);
    const lastTurn = play.$store.game.turns.at(-1)!;
    expect(lastTurn.darts).toHaveLength(1);
    expect(lastTurn.darts[0].hitZoneKey).toBe("OUTER_BULL");
    expect(lastTurn.darts[0].hitTargetNumber).toBe(25);
  });
});

describe("session completion on BULL", () => {
  it("ends the session immediately on a BULL hit, even mid-visit", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 1 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({ turns: priorTurnsThroughNumber(20) });
    await play.init.call(play);

    await play.recordTap.call(play, "DOUBLE");

    expect(play.finished).toBe(true);
    expect(play.resultsSnapshot).toEqual({
      winningSideKey: null,
      status: "COMPLETE",
      seats: [
        {
          participantRef: "participant-1",
          sideKey: "A",
          turns: 21,
          accuracy: "34.43%",
          totalDarts: 61,
          laps: null,
          targetAtEnd: null,
        },
      ],
    });
    expect(play.completionStatus).toBe("succeeded");
    expect(play.resultsTitle.call(play)).toBe("Session complete");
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

  function twoSeatConfig(): Seated<AroundTheClockSnapshot> {
    return { seats: TWO_SEATS };
  }

  it("marks status TIE, with winningSideKey null, when both seats finish in the same number of darts", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 14, turns: 14, darts: 42 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({ configSnapshot: twoSeatConfig() });
    await play.init.call(play);

    // Both seats hit every target with no misses, so each clears its own
    // circuit in exactly 21 darts (20 numbers + BULL) — a genuine tie, not
    // a solo session, even though winningSideKey is null in both cases.
    for (let i = 0; i < 42; i += 1) {
      await play.recordTap.call(play, "SINGLE");
    }

    expect(play.finished).toBe(true);
    expect(play.completionStatus).toBe("succeeded");
    expect(play.resultsSnapshot?.status).toBe("TIE");
    expect(play.resultsSnapshot?.winningSideKey).toBeNull();
    expect(play.resultsSnapshot?.seats).toEqual([
      {
        participantRef: "participant-1",
        sideKey: "A",
        turns: 7,
        accuracy: "100.00%",
        totalDarts: 21,
        laps: null,
        targetAtEnd: null,
      },
      {
        participantRef: "participant-2",
        sideKey: "B",
        turns: 7,
        accuracy: "100.00%",
        totalDarts: 21,
        laps: null,
        targetAtEnd: null,
      },
    ]);
    expect(play.resultsTitle.call(play)).toBe("Tie — same darts!");
  });

  it("scopes each seat's own turns/accuracy/totalDarts independently, including the losing seat", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 2, turns: 2, darts: 4 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({
      configSnapshot: twoSeatConfig(),
      turns: [
        {
          clientKey: "t1",
          stageClientKey: "block-1",
          participantRef: "participant-1",
          sequence: 1,
          completedAt: "2026-08-01T10:00:00.000Z",
          totalScore: 0,
          darts: [
            {
              sequence: 1,
              intendedTargetNumber: 1,
              intendedZoneKey: "DOUBLE",
              hitTargetNumber: 1,
              hitZoneKey: "SINGLE",
              score: 1,
              locationX: null,
              locationY: null,
            },
          ],
        },
        {
          clientKey: "t2",
          stageClientKey: "block-1",
          participantRef: "participant-2",
          sequence: 1,
          completedAt: "2026-08-01T10:00:01.000Z",
          totalScore: 0,
          darts: [
            {
              sequence: 1,
              intendedTargetNumber: 1,
              intendedZoneKey: "DOUBLE",
              hitTargetNumber: 5,
              hitZoneKey: "SINGLE",
              score: 5,
              locationX: null,
              locationY: null,
            },
          ],
        },
      ],
    });
    await play.init.call(play);
    await play.uploadAndCompleteSession.call(play);

    expect(play.resultsSnapshot?.seats).toEqual([
      {
        participantRef: "participant-1",
        sideKey: "A",
        turns: 1,
        accuracy: "100.00%",
        totalDarts: 1,
        laps: null,
        targetAtEnd: null,
      },
      {
        participantRef: "participant-2",
        sideKey: "B",
        turns: 1,
        accuracy: "0.00%",
        totalDarts: 1,
        laps: null,
        targetAtEnd: null,
      },
    ]);
  });
});

describe("undoVisit", () => {
  it("reverts the last dart, restoring the prior target", async () => {
    const play = makePlay();
    await play.init.call(play);
    await play.recordTap.call(play, "SINGLE");

    play.undoVisit.call(play);

    expect(play.currentTargetLabel.call(play)).toBe("1");
    // This store overrides boardInputData()'s visitMarkers with its own
    // (later object-literal key wins), so board-input.data.ts's
    // getTurns() generalization never runs here — confirmed by reading
    // around-the-clock-play.data.ts's spread call and its own override.
    expect(play.$store.game.turns).toHaveLength(0);
  });
});

describe("aroundTheClockPlay — per-seat accessors", () => {
  it("currentTargetLabelFor and turnsSoFarFor read the named seat", () => {
    const twoSeats = [
      SEATS[0],
      {
        participantRef: "participant-2",
        displayName: "Opponent",
        sideKey: "B" as const,
        participantTypeKey: "GUEST" as const,
      },
    ];
    const opponentTurns: TurnFact[] = priorTurnsThroughNumber(5).map(
      (turn) => ({
        ...turn,
        clientKey: `opponent-${turn.clientKey}`,
        participantRef: "participant-2",
      }),
    );
    const play = {
      ...aroundTheClockPlay(),
      $store: {
        game: gameStub({ configSnapshot: { seats: twoSeats } }),
        settings: settingsStub(),
      },
      $watch: vi.fn(),
    } as AroundTheClockPlayContext;
    play.engine = null;

    play.$store.game.recordFacts({ stages: [STAGE], turns: opponentTurns });

    expect(play.currentTargetLabelFor("participant-1")).toBe("1");
    expect(play.currentTargetLabelFor("participant-2")).toBe("6");
    expect(play.turnsSoFarFor("participant-1")).toBe("0");
    expect(play.turnsSoFarFor("participant-2")).toBe("5");
  });
});

describe("state — folds the store's own fact log, not engine.state()", () => {
  it("returns null with no config snapshot", () => {
    const ctx = aroundTheClockPlay() as unknown as {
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

    expect(play.turnsSoFar()).toBe("3");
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

  it("marks a non-miss tap as a hit and a MISS tap as a miss, in order", async () => {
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

  it("a VISUAL_BOARD dart on the wrong number is a miss even though it hit the board (#130, #132)", async () => {
    vi.mocked(fetchActiveSessions).mockResolvedValue([
      { ...ACTIVE_SESSION, inputModeKey: "VISUAL_BOARD" },
    ]);
    const play = makePlay();
    await play.init.call(play);

    // Target starts at number 1. Landing on 9 hits the board but not the
    // active target, so the target must not advance and the preview must
    // read "miss", not "hit".
    await play.recordDart.call(play, {
      hitTargetNumber: 9,
      hitZoneKey: "SINGLE",
      locationX: 1,
      locationY: 1,
    });

    expect(play.currentTargetLabel.call(play)).toBe("1");
    expect(play.previewSegments.call(play)).toEqual([
      { status: "miss" },
      { status: "empty" },
      { status: "empty" },
    ]);
  });

  it("tracks hit/miss per dart as the target advances mid-visit (#132)", async () => {
    vi.mocked(fetchActiveSessions).mockResolvedValue([
      { ...ACTIVE_SESSION, inputModeKey: "VISUAL_BOARD" },
    ]);
    const play = makePlay();
    await play.init.call(play);

    // Dart 1: wrong number (miss, target stays at 1).
    await play.recordDart.call(play, {
      hitTargetNumber: 9,
      hitZoneKey: "SINGLE",
      locationX: 1,
      locationY: 1,
    });
    // Dart 2: correct number (hit, target advances to 2).
    await play.recordDart.call(play, {
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: 1,
      locationY: 1,
    });
    // Dart 3: now aimed at 2, but lands on 15 (miss).
    await play.recordDart.call(play, {
      hitTargetNumber: 15,
      hitZoneKey: "SINGLE",
      locationX: 1,
      locationY: 1,
    });

    expect(play.currentTargetLabel.call(play)).toBe("2");
    expect(play.previewSegments.call(play)).toEqual([
      { status: "miss" },
      { status: "hit" },
      { status: "miss" },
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

  function twoSeatConfig(): Seated<AroundTheClockSnapshot> {
    return { seats: TWO_SEATS };
  }

  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the just-closed turn's own darts during the 1.5s reveal window, not the newly active seat's empty log", async () => {
    const play = makePlay({ configSnapshot: twoSeatConfig() });
    await play.init.call(play);

    // Seat A's first visit: two hits (targets 1, 2) then a MISS closes the
    // 3-dart turn. `seat-rota.module.ts`'s `activeSeat` rotates
    // `activeParticipantRef` to seat B the instant `completedAt` is set —
    // before the 1.5s reveal timer (`playCommitDart`) even starts. Reading
    // `previewSegments()` right here, with no timers advanced, is exactly
    // that reveal window: the pre-fix filter (`state.activeParticipantRef`,
    // already B) finds no turns for B yet and falls back to all-empty;
    // the fix scopes to the last turn's own `participantRef` (A) instead.
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "SINGLE");
    await play.recordTap.call(play, "MISS");

    expect(play.previewSegments.call(play)).toEqual([
      { status: "hit" },
      { status: "hit" },
      { status: "miss" },
    ]);
  });
});

describe("accuracy", () => {
  it("is 0.00% before any dart is thrown", async () => {
    const play = makePlay();
    await play.init.call(play);
    expect(play.accuracy.call(play)).toBe("0.00%");
  });

  it("reflects genuine target hits over darts thrown, not just darts that hit the board", async () => {
    vi.mocked(fetchActiveSessions).mockResolvedValue([
      { ...ACTIVE_SESSION, inputModeKey: "VISUAL_BOARD" },
    ]);
    const play = makePlay();
    await play.init.call(play);

    await play.recordDart.call(play, {
      hitTargetNumber: 9,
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

    expect(play.accuracy.call(play)).toBe("50.00%");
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

describe("playAgain", () => {
  it("starts a fresh session under the player's current mode pair with no overrides", async () => {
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

    expect(createSession).toHaveBeenCalledWith({
      gameTypeKey: "AROUND_THE_CLOCK",
      rulesetVersionKey: "AROUND_THE_CLOCK_V1",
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

  it("a BULL hit ends the session immediately, even mid-visit", async () => {
    const play = makePlay({ inputModeKey: "VISUAL_BOARD" });
    await play.init.call(play);

    for (let number = 1; number <= 20; number += 1) {
      await play.recordDart.call(play, {
        hitTargetNumber: number,
        hitZoneKey: "SINGLE",
        locationX: 1,
        locationY: 1,
      });
    }
    expect(play.isBullVisit.call(play)).toBe(true);

    await play.recordDart.call(play, {
      hitTargetNumber: 25,
      hitZoneKey: "OUTER_BULL",
      locationX: 0,
      locationY: -12,
    });

    expect(play.finished).toBe(true);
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

function botConfig(): Seated<AroundTheClockSnapshot> {
  return { seats: BOT_SEATS };
}

describe("aroundTheClockPlay — DartBot opponent", () => {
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

describe("V2", () => {
  function v2(
    over: Partial<AroundTheClockV2Snapshot> = {},
  ): Seated<AroundTheClockV2Snapshot> {
    return {
      seats: SEATS,
      pathDirection: "LOW_TO_HIGH",
      oddsFirst: false,
      segmentRule: "ANY",
      difficulty: "EASY",
      durationType: "UNTIMED",
      durationValue: null,
      ...over,
    };
  }

  function makeV2(over: Partial<AroundTheClockV2Snapshot> = {}) {
    vi.mocked(fetchActiveSessions).mockResolvedValue([
      { ...ACTIVE_SESSION, rulesetVersionKey: "AROUND_THE_CLOCK_V2" },
    ]);
    return makePlay(
      {
        rulesetVersionKey: "AROUND_THE_CLOCK_V2",
        configSnapshot: v2(over),
        timerExpired: false,
      },
      { captureModeKey: "ANALYTICS", inputModeKey: "VISUAL_BOARD" },
    );
  }

  function mockCompletion() {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 1 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
  }

  const board = (number: number, zone: string) => ({
    hitTargetNumber: number,
    hitZoneKey: zone as "OUTER_SINGLE",
    locationX: 1,
    locationY: 1,
  });

  it("resumes a V2 session and rejects a foreign key", async () => {
    const play = makeV2();
    await play.init.call(play);
    expect(play.engine?.rulesetVersionKey).toBe("AROUND_THE_CLOCK_V2");

    const foreign = makePlay({ rulesetVersionKey: "TUOD_V1" });
    await foreign.init.call(foreign);
    expect(foreign.engine).toBeNull();
  });

  it("resumes a V3 session under its own key", async () => {
    vi.mocked(fetchActiveSessions).mockResolvedValue([
      { ...ACTIVE_SESSION, rulesetVersionKey: "AROUND_THE_CLOCK_V3" },
    ]);
    const play = makePlay(
      {
        rulesetVersionKey: "AROUND_THE_CLOCK_V3",
        configSnapshot: { ...v2(), lives: 3 },
        timerExpired: false,
      },
      { captureModeKey: "ANALYTICS", inputModeKey: "VISUAL_BOARD" },
    );
    await play.init.call(play);
    expect(play.engine?.rulesetVersionKey).toBe("AROUND_THE_CLOCK_V3");
  });

  describe("Nine Lives", () => {
    function makeV3() {
      vi.mocked(fetchActiveSessions).mockResolvedValue([
        { ...ACTIVE_SESSION, rulesetVersionKey: "AROUND_THE_CLOCK_V3" },
      ]);
      return makePlay(
        {
          rulesetVersionKey: "AROUND_THE_CLOCK_V3",
          configSnapshot: { ...v2(), lives: 3 },
          timerExpired: false,
        },
        { captureModeKey: "ANALYTICS", inputModeKey: "VISUAL_BOARD" },
      );
    }

    const blankVisit = async (play: ReturnType<typeof makeV3>) => {
      for (let i = 0; i < 3; i += 1) {
        await play.recordDart.call(play, board(25, "MISS"));
      }
    };

    it("livesLeft reads the active seat's lives", async () => {
      const play = makeV3();
      await play.init.call(play);
      expect(play.livesLeft.call(play)).toBe("3");
      await blankVisit(play);
      expect(play.livesLeft.call(play)).toBe("2");
    });

    it("hasLives is true under V3 and false under V2", async () => {
      expect(makeV3().hasLives.call(makeV3())).toBe(true);
      expect(makeV2().hasLives.call(makeV2())).toBe(false);
    });

    it("livesLeft is empty under V2", async () => {
      const play = makeV2();
      await play.init.call(play);
      expect(play.livesLeft.call(play)).toBe("");
    });

    it("a run that ends out records lives, out and the target it stood on", async () => {
      mockCompletion();
      const play = makeV3();
      await play.init.call(play);
      await play.recordDart.call(play, board(1, "OUTER_SINGLE"));
      await blankVisit(play);
      await blankVisit(play);
      await blankVisit(play);
      await blankVisit(play);
      expect(play.finished).toBe(true);
      expect(play.resultsSnapshot?.seats[0]).toMatchObject({
        lives: 0,
        out: true,
        targetAtEnd: "2",
      });
      expect(play.resultsTitle.call(play)).toBe("Out on 2");
    });

    it("a snapshot with an out seat titles the run by the target it stood on", () => {
      const play = makeV3();
      play.resultsSnapshot = {
        status: "COMPLETE",
        winningSideKey: null,
        seats: [
          {
            participantRef: "participant-1",
            sideKey: "A",
            turns: 4,
            accuracy: "0.00%",
            totalDarts: 12,
            laps: null,
            targetAtEnd: "5",
            lives: 0,
            out: true,
          },
        ],
      };
      expect(play.resultsTitle.call(play)).toBe("Out on 5");
    });

    it("a finished lives run reads as session complete", async () => {
      mockCompletion();
      const play = makeV3();
      await play.init.call(play);
      for (let n = 1; n <= 20; n += 1) {
        await play.recordDart.call(play, board(n, "OUTER_SINGLE"));
      }
      await play.recordDart.call(play, board(25, "OUTER_BULL"));
      expect(play.resultsSnapshot?.seats[0]).toMatchObject({
        lives: 3,
        out: false,
      });
      expect(play.resultsTitle.call(play)).toBe("Session complete");
    });

    it("play again resends the V3 overrides with lives", async () => {
      const play = makeV3();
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
          rulesetVersionKey: "AROUND_THE_CLOCK_V3",
          config: {
            source: "template",
            templateRef: "tpl-1",
            overrides: expect.objectContaining({ lives: 3 }),
          },
        }),
      );
    });
  });

  it("labels the first target off the configured path", async () => {
    const high = makeV2({ pathDirection: "HIGH_TO_LOW" });
    await high.init.call(high);
    expect(high.currentTargetLabel.call(high)).toBe("20");

    const odds = makeV2({ pathDirection: "HIGH_TO_LOW", oddsFirst: true });
    await odds.init.call(odds);
    expect(odds.currentTargetLabel.call(odds)).toBe("19");
  });

  it("previews and counts only outer singles under OUTER_SINGLE", async () => {
    const play = makeV2({ segmentRule: "OUTER_SINGLE" });
    await play.init.call(play);
    await play.recordDart.call(play, board(1, "INNER_SINGLE"));
    await play.recordDart.call(play, board(1, "OUTER_SINGLE"));
    const segments = play.previewSegments.call(play);
    expect(segments[0].status).toBe("miss");
    expect(segments[1].status).toBe("hit");
    expect(play.accuracy.call(play)).toBe("50.00%");
  });

  it("counts the hits still to go under a 1/2/3-dart difficulty, blank on Easy", async () => {
    const play = makeV2({ difficulty: "HARD" });
    await play.init.call(play);
    expect(play.hitsToGo.call(play)).toBe("2 to hit");
    await play.recordDart.call(play, board(1, "OUTER_SINGLE"));
    expect(play.hitsToGo.call(play)).toBe("1 to hit");
    expect(play.hitsToGoFor.call(play, "participant-1")).toBe("1 to hit");

    const easy = makeV2();
    await easy.init.call(easy);
    expect(easy.hitsToGo.call(easy)).toBe("");
  });

  it("hitsToGoFor reads the waiting seat while the other seat has darts in an open visit", () => {
    const twoSeats = [
      SEATS[0],
      {
        participantRef: "participant-2",
        displayName: "Opponent",
        sideKey: "B" as const,
        participantTypeKey: "GUEST" as const,
      },
    ];
    const play = makeV2({ difficulty: "HARD" });
    play.$store.game.configSnapshot = {
      ...v2({ difficulty: "HARD" }),
      seats: twoSeats,
    };
    play.engine = null;
    const dart: DartFact = {
      sequence: 1,
      intendedTargetNumber: null,
      intendedZoneKey: null,
      hitTargetNumber: 1,
      hitZoneKey: "OUTER_SINGLE",
      score: 1,
      locationX: 1,
      locationY: 1,
    };
    play.$store.game.recordFacts({
      stages: [STAGE],
      turns: [
        {
          clientKey: "t1",
          stageClientKey: STAGE.clientKey,
          participantRef: "participant-1",
          sequence: 1,
          completedAt: "2026-07-17T10:00:00.000Z",
          totalScore: 1,
          darts: [dart],
        },
      ],
    });

    expect(play.hitsToGoFor.call(play, "participant-1")).toBe("1 to hit");
    expect(play.hitsToGoFor.call(play, "participant-2")).toBe("2 to hit");
  });

  it("subtitles a high-to-low path from 20 down to 1", () => {
    const play = makeV2({ pathDirection: "HIGH_TO_LOW" });
    expect(play.subtitle.call(play)).toBe("LAP 1 · 20 → 1");
  });

  describe("timed", () => {
    const TIMED = { durationType: "MINUTES", durationValue: 10 } as const;

    function expire(play: AroundTheClockPlayContext) {
      (segmentTimerInstances[0].options.onComplete as () => void)();
      const watchCall = vi
        .mocked(play.$watch)
        .mock.calls.find(([key]) => key === "$store.game.timerExpired");
      return (watchCall?.[1] as () => Promise<void>)();
    }

    it("starts the countdown and reads as timed", async () => {
      const play = makeV2(TIMED);
      await play.init.call(play);
      expect(segmentTimerInstances).toHaveLength(1);
      expect(play.isTimed.call(play)).toBe(true);
      expect(play.remainingLabel.call(play)).toBe("10:00");
    });

    it("starts no countdown and no expiry watch when untimed", async () => {
      const play = makeV2();
      await play.init.call(play);
      expect(segmentTimerInstances).toHaveLength(0);
      expect(play.$watch).not.toHaveBeenCalled();
      expect(play.isTimed.call(play)).toBe(false);
    });

    it("finishes on expiry between visits", async () => {
      mockCompletion();
      const play = makeV2(TIMED);
      await play.init.call(play);
      for (let i = 0; i < 3; i += 1) {
        await play.recordDart.call(play, board(1, "OUTER_SINGLE"));
      }
      await expire(play);
      expect(play.finished).toBe(true);
      expect(completeSession).toHaveBeenCalled();
      expect(play.resultsSnapshot?.seats[0]).toMatchObject({
        laps: 0,
        targetAtEnd: "2",
      });
      expect(play.resultsTitle.call(play)).toBe("Time — 0 laps, on 2");
    });

    it("waits for the open visit to close after expiry", async () => {
      mockCompletion();
      const play = makeV2(TIMED);
      await play.init.call(play);
      for (let i = 0; i < 4; i += 1) {
        await play.recordDart.call(play, board(20, "OUTER_SINGLE"));
      }
      await expire(play);
      expect(play.finished).toBe(false);
      expect(completeSession).not.toHaveBeenCalled();
      await play.recordDart.call(play, board(20, "OUTER_SINGLE"));
      await play.recordDart.call(play, board(20, "OUTER_SINGLE"));
      expect(play.finished).toBe(true);
      expect(completeSession).toHaveBeenCalled();
    });

    it("starts no countdown and watches no expiry when untimed", async () => {
      const play = makeV2();
      await play.init.call(play);
      expect(segmentTimerInstances).toHaveLength(0);
      expect(play.$watch).not.toHaveBeenCalled();
    });

    it("finishes a reloaded session whose timer already ran out", async () => {
      mockCompletion();
      const play = makeV2(TIMED);
      play.$store.game.timerExpired = true;
      play.$store.game.turns = priorTurnsThroughNumber(1);
      await play.init.call(play);
      expect(play.finished).toBe(true);
    });
  });

  it("leaves laps and target at end null when untimed", async () => {
    mockCompletion();
    const play = makeV2();
    await play.init.call(play);
    for (let n = 1; n <= 20; n += 1) {
      await play.recordDart.call(play, board(n, "OUTER_SINGLE"));
    }
    await play.recordDart.call(play, board(25, "OUTER_BULL"));
    expect(play.finished).toBe(true);
    expect(play.resultsSnapshot?.seats[0]).toMatchObject({
      laps: null,
      targetAtEnd: null,
    });
  });

  it("play again keeps V2 and resends every variant", async () => {
    const play = makeV2({
      difficulty: "PRO",
      ...{ durationType: "MINUTES", durationValue: 12 },
    });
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
        rulesetVersionKey: "AROUND_THE_CLOCK_V2",
        config: {
          source: "template",
          templateRef: "tpl-1",
          overrides: {
            path_direction: "LOW_TO_HIGH",
            odds_first: false,
            segment_rule: "ANY",
            difficulty: "PRO",
            duration_type: "MINUTES",
            duration_value: 12,
          },
        },
      }),
    );
    expect(play.$store.game.timerExpired).toBe(false);
    expect(segmentTimerInstances).toHaveLength(1);
  });
});

describe("aroundTheClockPlay bot flight", () => {
  it("starts with no Dartbot dart in flight", () => {
    expect(aroundTheClockPlay().botFlight).toBeNull();
  });

  it("offers the who-throws-first step on rematch, closed until asked", () => {
    const play = aroundTheClockPlay();
    expect(play.starterOpen).toBe(false);
    expect(play.playAgainStarter).toBeNull();
    expect(typeof play.requestPlayAgain).toBe("function");
  });
});

describe("resultsTitle — Nine Lives 1v1", () => {
  const DUEL = [
    ...SEATS,
    {
      participantRef: "participant-2",
      displayName: "Guest",
      sideKey: "B",
      participantTypeKey: "GUEST" as const,
    },
  ];
  const seatResult = (
    participantRef: string,
    sideKey: string,
    out: boolean,
  ) => ({
    participantRef,
    sideKey,
    turns: 4,
    accuracy: "0.00%",
    totalDarts: 12,
    laps: null,
    targetAtEnd: out ? "5" : null,
    lives: out ? 0 : 2,
    out,
  });

  function duelPlay(lives: boolean) {
    const config = lives
      ? {
          seats: DUEL,
          pathDirection: "LOW_TO_HIGH" as const,
          oddsFirst: false,
          segmentRule: "ANY" as const,
          difficulty: "EASY" as const,
          durationType: "UNTIMED" as const,
          durationValue: null,
          lives: 3 as const,
        }
      : {
          seats: DUEL,
          pathDirection: "LOW_TO_HIGH" as const,
          oddsFirst: false,
          segmentRule: "ANY" as const,
          difficulty: "EASY" as const,
          durationType: "UNTIMED" as const,
          durationValue: null,
        };
    return makePlay({
      rulesetVersionKey: lives ? "AROUND_THE_CLOCK_V3" : "AROUND_THE_CLOCK_V2",
      configSnapshot: config,
    });
  }

  it("a lives win by the bull names the winner without fewest darts", () => {
    const play = duelPlay(true);
    play.resultsSnapshot = {
      status: "COMPLETE",
      winningSideKey: "B",
      seats: [
        seatResult("participant-1", "A", false),
        seatResult("participant-2", "B", false),
      ],
    };
    expect(play.resultsTitle.call(play)).toBe("Guest wins!");
  });

  it("a lives win by elimination names the survivor", () => {
    const play = duelPlay(true);
    play.resultsSnapshot = {
      status: "COMPLETE",
      winningSideKey: "B",
      seats: [
        seatResult("participant-1", "A", true),
        seatResult("participant-2", "B", false),
      ],
    };
    expect(play.resultsTitle.call(play)).toBe("Guest wins!");
  });

  it("a V2 1v1 still reads fewest darts", () => {
    const play = duelPlay(false);
    play.resultsSnapshot = {
      status: "COMPLETE",
      winningSideKey: "A",
      seats: [
        seatResult("participant-1", "A", false),
        seatResult("participant-2", "B", false),
      ],
    };
    expect(play.resultsTitle.call(play)).toBe("Levi wins — fewest darts!");
  });
});

describe("around-the-clock shared play-screen parts", () => {
  it("recordDart before init ignores the dart", async () => {
    const play = makePlay();
    const commit = vi.spyOn(play, "commitDart").mockResolvedValue(undefined);
    await play.recordDart({
      hitTargetNumber: null,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });
    expect(commit).not.toHaveBeenCalled();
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

describe("around-the-clock active-seat accessors", () => {
  const pairs = [
    ["currentTargetLabel", "currentTargetLabelFor", ""],
    ["turnsSoFar", "turnsSoFarFor", "0"],
    ["accuracy", "accuracyFor", "0.00%"],
    ["livesLeft", "livesLeftFor", ""],
    ["hitsToGo", "hitsToGoFor", ""],
    ["hitsToClear", "hitsToClearFor", ""],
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

describe("around-the-clock bot dart without a bot seat in state", () => {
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

describe("around-the-clock resume", () => {
  it("init builds the engine for its own key and none for another game's", async () => {
    const own = makePlay();
    await own.init.call(own);
    expect(own.engine).not.toBeNull();

    const foreign = makePlay({ rulesetVersionKey: "TUOD_V1" });
    await foreign.init.call(foreign);
    expect(foreign.engine).toBeNull();
  });
});

describe("around-the-clock per-seat accessors for an unknown seat", () => {
  it.each([
    ["currentTargetLabelFor", ""],
    ["livesLeftFor", ""],
    ["hitsToGoFor", ""],
    ["hitsToClearFor", ""],
  ] as const)("%s is its blank value", async (name, blank) => {
    const play = makePlay();
    await play.init.call(play);
    expect(play.state()).not.toBeNull();
    expect(play[name]("nobody")).toBe(blank);
  });
});

describe("around-the-clock when the active ref has no seat", () => {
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
    expect(play.activeSeatState()).toBeNull();
  });

  it("recordTap commits nothing", async () => {
    const play = await ghostTurn();
    const commit = vi.spyOn(play, "commitDart").mockResolvedValue(undefined);
    await play.recordTap("MISS");
    expect(commit).not.toHaveBeenCalled();
  });
});

describe("around-the-clock recordTap ring mapping", () => {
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

describe("aroundTheClockPlay playAgain", () => {
  it.each([null, "TUOD_V1"])(
    "starts no session for a version this page does not serve (%s)",
    async (rulesetVersionKey) => {
      vi.mocked(createSession).mockClear();
      const game = { rulesetVersionKey, configSnapshot: {}, templateRef: "t" };
      const page = Object.assign(aroundTheClockPlay(), { $store: { game } });
      await page.playAgain.call(page as never);
      expect(createSession).not.toHaveBeenCalled();
      expect(page.playAgainLoading).toBe(false);
    },
  );
});

describe("aroundTheClockPlay shape", () => {
  it("keeps its keys, in order", () => {
    expect(shapeOf(aroundTheClockPlay())).toMatchSnapshot();
  });

  it("shares no per-instance state between two instances", () => {
    expect(
      sharedStateKeys(aroundTheClockPlay(), aroundTheClockPlay()),
    ).toMatchInlineSnapshot(`[]`);
  });
});

describe("V5", () => {
  const DUEL = [
    ...SEATS,
    {
      participantRef: "participant-2",
      displayName: "Guest",
      sideKey: "B",
      participantTypeKey: "GUEST" as const,
    },
  ];
  const RALLY: Partial<AroundTheClockV5Snapshot> = {
    variant: "CAR_RALLY",
    course: [
      { number: 7, hits: 2 },
      { number: 8, hits: 1 },
      { number: 9, hits: 1 },
      { number: 10, hits: 1 },
      { number: 25, hits: 1 },
    ],
  };

  async function resumed(
    over: Partial<AroundTheClockV5Snapshot>,
    seats: SeatFact[] = SEATS,
  ) {
    vi.mocked(fetchActiveSessions).mockResolvedValue([
      { ...ACTIVE_SESSION, rulesetVersionKey: "AROUND_THE_CLOCK_V5" },
    ]);
    const play = makePlay({
      rulesetVersionKey: "AROUND_THE_CLOCK_V5",
      configSnapshot: {
        variant: "CLOCK",
        pathDirection: "LOW_TO_HIGH",
        oddsFirst: false,
        segmentRule: "ANY",
        difficulty: "EASY",
        onFail: "STEP_BACK",
        lives: null,
        durationType: "UNTIMED",
        durationValue: null,
        bedRule: null,
        course: null,
        ...over,
        seats,
      } as Seated<AroundTheClockV5Snapshot>,
      timerExpired: false,
    });
    await play.init.call(play);
    return play;
  }

  it.each([
    [{}, "Around the Clock", "1"],
    [{ lives: 3 }, "Nine Lives", "1"],
    [{ segmentRule: "DOUBLES" }, "Around the Clock", "D1"],
    [{ variant: "THREE_IN_A_BED", bedRule: "WEDGE" }, "Three in a Bed", "1"],
    [{ variant: "CHASE_THE_DRAGON" }, "Chase the Dragon", "T10"],
    [RALLY, "Car Rally", "7"],
  ] as const)("resumes %j under its own title", async (over, title, target) => {
    const play = await resumed(over as Partial<AroundTheClockV5Snapshot>);
    expect(play.engine?.rulesetVersionKey).toBe("AROUND_THE_CLOCK_V5");
    expect(play.title.call(play)).toBe(title);
    expect(play.currentTargetLabel.call(play)).toBe(target);
  });

  it("offers the tap input the bare number of a ring target", async () => {
    const play = await resumed({ segmentRule: "TREBLES" });
    expect(play.currentTargetLabel.call(play)).toBe("T1");
    expect(play.currentTargetNumber.call(play)).toBe("1");
  });

  it("counts a Car Rally obstacle down", async () => {
    const play = await resumed(RALLY);
    expect(play.hitsToClear.call(play)).toBe("2 to hit");
    const clock = await resumed({});
    expect(clock.hitsToClear.call(clock)).toBe("");
  });

  it("counts each seat's own obstacle in a two-player Car Rally", async () => {
    const play = await resumed(RALLY, DUEL);
    await play.recordDart.call(play, {
      hitTargetNumber: 7,
      hitZoneKey: "OUTER_SINGLE",
      locationX: null,
      locationY: null,
    });
    expect(play.hitsToClearFor.call(play, "participant-1")).toBe("1 to hit");
    expect(play.hitsToClearFor.call(play, "participant-2")).toBe("2 to hit");
  });

  it("reads each seat's own lives in a two-player Nine Lives", async () => {
    const play = await resumed({ lives: 3 }, DUEL);
    for (let i = 0; i < 3; i += 1) {
      await play.recordDart.call(play, {
        hitTargetNumber: null,
        hitZoneKey: "MISS",
        locationX: null,
        locationY: null,
      });
    }
    expect(play.livesLeftFor.call(play, "participant-1")).toBe("2");
    expect(play.livesLeftFor.call(play, "participant-2")).toBe("3");
  });

  it("counts the darts in the bed", async () => {
    const play = await resumed({ variant: "THREE_IN_A_BED", bedRule: "WEDGE" });
    expect(play.hitsToGo.call(play)).toBe("0 of 3 in bed");
  });

  it.each([
    [{}, false],
    [{ lives: 3 }, false],
    [{ difficulty: "PRO", onFail: "GAME_OVER" }, true],
    [{ variant: "THREE_IN_A_BED", bedRule: "STRICT" }, true],
    [{ variant: "CHASE_THE_DRAGON" }, true],
    [RALLY, true],
  ] as const)("shows how far each seat got: %j → %s", async (over, shown) => {
    const play = await resumed(over as Partial<AroundTheClockV5Snapshot>);
    expect(play.showsReached.call(play)).toBe(shown);
  });

  const result = (participantRef: string, sideKey: string) => ({
    participantRef,
    sideKey,
    turns: 4,
    accuracy: "0.00%",
    totalDarts: 12,
    laps: null,
    targetAtEnd: "5",
  });
  const TIMED = { durationType: "MINUTES", durationValue: 10 } as const;

  it.each([
    [{}, "Guest wins — fewest darts!", "Tie — same darts!"],
    [TIMED, "Guest wins — most targets!", "Tie — same progress!"],
    [{ variant: "CHASE_THE_DRAGON" }, "Guest wins!", null],
    [
      { variant: "THREE_IN_A_BED", bedRule: "WEDGE" },
      "Guest wins!",
      "Tie — same tiebreak!",
    ],
  ] as const)("names the 1v1 result of %j", async (over, win, tie) => {
    const play = await resumed(over as Partial<AroundTheClockV5Snapshot>, DUEL);
    const seats = [result("participant-1", "A"), result("participant-2", "B")];
    play.resultsSnapshot = { status: "COMPLETE", winningSideKey: "B", seats };
    expect(play.resultsTitle.call(play)).toBe(win);
    if (tie === null) return;
    play.resultsSnapshot = { status: "TIE", winningSideKey: null, seats };
    expect(play.resultsTitle.call(play)).toBe(tie);
  });
});
