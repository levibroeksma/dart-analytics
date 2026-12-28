import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("@modules/ui/audio-cue.module");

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
import {
  doublesTrainingEngineFactory,
  doublesTrainingV2EngineFactory,
  doublesTrainingV3EngineFactory,
} from "@modules/game/doubles-training.engine.module";
import { doublesTrainingPlay } from "@lib/game/doubles-training-play.data";
import { BOT_PACING } from "@lib/game/play-bot-seat";
import type {
  DoublesTrainingPlayContext,
  DoublesTrainingSnapshot,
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
  gameTypeKey: "DOUBLES_TRAINING",
  gameTypeName: "Doubles Training",
  captureModeKey: "RECREATIONAL",
  inputModeKey: "DETAILED_DARTS",
  rulesetVersionKey: "DOUBLES_TRAINING_V1",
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

function defaultConfig(): Seated<DoublesTrainingSnapshot> {
  return {
    mode: "EASY",
    orderMode: "LOW_TO_HIGH",
    targetOrder: [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25,
    ],
    seats: SEATS,
  };
}

/** `n` prior turns (doubles D1..Dn), each a single hit dart, so a fresh
 * engine rehydrated from it starts exactly at target index `n` (0-based;
 * BULL once n = 20), in progress. */
function priorHitTurnsThroughDouble(n: number): TurnFact[] {
  const turns: TurnFact[] = [];
  for (let number = 1; number <= n; number += 1) {
    const dart: DartFact = {
      sequence: 1,
      intendedTargetNumber: number,
      intendedZoneKey: "DOUBLE",
      hitTargetNumber: number,
      hitZoneKey: "DOUBLE",
      score: number * 2,
      locationX: null,
      locationY: null,
    };
    turns.push({
      clientKey: `prior-${number}`,
      stageClientKey: "block-1",
      participantRef: "participant-1",
      sequence: number,
      completedAt: "2026-08-01T10:00:00.000Z",
      totalScore: dart.score,
      darts: [dart],
    });
  }
  return turns;
}

type GameStub = DoublesTrainingPlayContext["$store"]["game"];

function gameStub(overrides: Partial<GameStub> = {}): GameStub {
  return {
    ...singleSlotRecords(),
    get seats() {
      return this.configSnapshot?.seats ?? [];
    },
    rulesetVersionKey: "DOUBLES_TRAINING_V1",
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
    ...doublesTrainingPlay(),
    $watch: vi.fn(),
    $store: {
      game: gameStub(gameOverrides),
      settings: settingsStub(settingsOverrides),
    },
  } as DoublesTrainingPlayContext;
}

beforeEach(() => {
  vi.clearAllMocks();
  resetEngineRegistry();
  registerEngineFactory(doublesTrainingEngineFactory);
  registerEngineFactory(doublesTrainingV2EngineFactory);
  registerEngineFactory(doublesTrainingV3EngineFactory);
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

describe("currentTargetLabel", () => {
  it("starts at D1", async () => {
    const play = makePlay();
    await play.init.call(play);
    expect(play.currentTargetLabel.call(play)).toBe("D1");
  });

  it("shows D20 after 19 cleared doubles", async () => {
    const play = makePlay({ turns: priorHitTurnsThroughDouble(19) });
    await play.init.call(play);
    expect(play.currentTargetLabel.call(play)).toBe("D20");
  });

  it("shows BULL after 20 cleared doubles", async () => {
    const play = makePlay({ turns: priorHitTurnsThroughDouble(20) });
    await play.init.call(play);
    expect(play.currentTargetLabel.call(play)).toBe("BULL");
  });

  it("shows BULL first under a HIGH_TO_LOW order, not D1", async () => {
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
  });
});

describe("recordTap on a double target", () => {
  it("hit records a DOUBLE dart at the current target and advances immediately", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, true);

    const dart = play.$store.game.turns[0].darts[0];
    expect(dart.hitTargetNumber).toBe(1);
    expect(dart.hitZoneKey).toBe("DOUBLE");
    expect(play.$store.game.turns[0].darts).toHaveLength(1);
    expect(play.currentTargetLabel.call(play)).toBe("D2");
  });

  it("a miss does not end the visit until the 3rd dart", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, false);
    expect(play.currentTargetLabel.call(play)).toBe("D1");
    expect(play.$store.game.turns[0].darts).toHaveLength(1);

    await play.recordTap.call(play, false);
    expect(play.currentTargetLabel.call(play)).toBe("D1");

    await play.recordTap.call(play, false);
    expect(play.currentTargetLabel.call(play)).toBe("D2");
    expect(play.$store.game.turns[0].darts).toHaveLength(3);
  });

  it("a hit on the 2nd or 3rd dart still ends the visit early", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, false);
    await play.recordTap.call(play, true);

    expect(play.$store.game.turns[0].darts).toHaveLength(2);
    expect(play.currentTargetLabel.call(play)).toBe("D2");
  });
});

describe("recordTap on the BULL visit", () => {
  it("hit records INNER_BULL at target number 25 and completes the session", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 1 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({ turns: priorHitTurnsThroughDouble(20) });
    await play.init.call(play);

    await play.recordTap.call(play, true);

    const dart = play.$store.game.turns[20].darts[0];
    expect(dart.hitTargetNumber).toBe(25);
    expect(dart.hitZoneKey).toBe("INNER_BULL");
    expect(play.finished).toBe(true);
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
  });
});

describe("undoVisit", () => {
  it("reverts the last dart", async () => {
    const play = makePlay();
    await play.init.call(play);
    await play.recordTap.call(play, false);

    play.undoVisit.call(play);

    expect(play.$store.game.turns).toHaveLength(0);
  });

  it("reopens a visit that a hit ended early, so the next tap resumes it rather than starting a new one", async () => {
    const play = makePlay();
    await play.init.call(play);
    await play.recordTap.call(play, true);
    expect(play.$store.game.turns).toHaveLength(1);
    expect(play.currentTargetLabel.call(play)).toBe("D2");

    play.undoVisit.call(play);

    expect(play.currentTargetLabel.call(play)).toBe("D1");
    expect(play.hiddenTurnKey).toBeNull();

    await play.recordTap.call(play, false);

    expect(play.$store.game.turns).toHaveLength(1);
    expect(play.$store.game.turns[0].darts).toHaveLength(1);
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
    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);

    expect(play.previewSegments.call(play)).toEqual([
      { status: "miss" },
      { status: "miss" },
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

  it("keeps the resolving dart visible for 1.5s after the visit resolves, then clears", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, true);

    expect(play.previewSegments.call(play)).toEqual([
      { status: "hit" },
      { status: "empty" },
      { status: "empty" },
    ]);

    vi.advanceTimersByTime(1500);

    expect(play.previewSegments.call(play)).toEqual([
      { status: "empty" },
      { status: "empty" },
      { status: "empty" },
    ]);
  });
});

describe("hitCount / missCount", () => {
  it("counts zero for both before any visit resolves", async () => {
    const play = makePlay();
    await play.init.call(play);

    expect(play.hitCount.call(play)).toBe("0");
    expect(play.missCount.call(play)).toBe("0");
  });

  it("counts a full-miss visit as exactly one miss, not three", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);

    expect(play.missCount.call(play)).toBe("1");
    expect(play.hitCount.call(play)).toBe("0");
  });

  it("counts a 2nd-dart hit visit as one hit", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, false);
    await play.recordTap.call(play, true);

    expect(play.hitCount.call(play)).toBe("1");
    expect(play.missCount.call(play)).toBe("0");
  });

  it("accumulates across resolved visits, ignoring an in-progress one", async () => {
    const play = makePlay({ turns: priorHitTurnsThroughDouble(3) });
    await play.init.call(play);

    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);

    expect(play.hitCount.call(play)).toBe("3");
    expect(play.missCount.call(play)).toBe("0");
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

  it("captures the final hits/misses split in resultsSnapshot", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 1 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({ turns: priorHitTurnsThroughDouble(20) });
    await play.init.call(play);

    await play.recordTap.call(play, true);

    expect(play.resultsSnapshot).toEqual({
      status: "COMPLETE",
      winningSideKey: null,
      seats: [
        {
          participantRef: "participant-1",
          sideKey: "A",
          hits: 21,
          on1st: 21,
          on2nd: 0,
          on3rd: 0,
          accuracy: "100.00%",
          misses: 0,
        },
      ],
    });
    expect(play.resultsTitle.call(play)).toBe("Session complete");
  });

  it("splits hits across on1st/on2nd/on3rd and divides accuracy by darts actually thrown", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 2, darts: 5 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay();
    await play.init.call(play);

    // Visit 1 (D1): miss, hit — hitDartNumber 2, 2 darts thrown.
    await play.recordTap.call(play, false);
    await play.recordTap.call(play, true);
    // Visit 2 (D2): miss, miss, hit — hitDartNumber 3, 3 darts thrown.
    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);
    await play.recordTap.call(play, true);

    await play.uploadAndCompleteSession.call(play);

    expect(play.resultsSnapshot).toEqual({
      status: "COMPLETE",
      winningSideKey: null,
      seats: [
        {
          participantRef: "participant-1",
          sideKey: "A",
          hits: 2,
          on1st: 0,
          on2nd: 1,
          on3rd: 1,
          accuracy: "40.00%",
          misses: 0,
        },
      ],
    });
  });

  it("counts a full-miss visit's 3 darts in accuracy's denominator", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 2, darts: 4 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay();
    await play.init.call(play);

    // Visit 1 (D1): miss, miss, miss — 3 darts thrown, 1 miss outcome.
    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);
    // Visit 2 (D2): hit — hitDartNumber 1, 1 dart thrown.
    await play.recordTap.call(play, true);

    await play.uploadAndCompleteSession.call(play);

    expect(play.resultsSnapshot).toEqual({
      status: "COMPLETE",
      winningSideKey: null,
      seats: [
        {
          participantRef: "participant-1",
          sideKey: "A",
          hits: 1,
          on1st: 1,
          on2nd: 0,
          on3rd: 0,
          accuracy: "25.00%",
          misses: 1,
        },
      ],
    });
  });

  it("shows 0% accuracy, not NaN%, when no darts have been thrown", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 0, darts: 0 },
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
      status: "COMPLETE",
      winningSideKey: null,
      seats: [
        {
          participantRef: "participant-1",
          sideKey: "A",
          hits: 0,
          on1st: 0,
          on2nd: 0,
          on3rd: 0,
          accuracy: "0.00%",
          misses: 0,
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

  function twoSeatConfig(): Seated<DoublesTrainingSnapshot> {
    return { ...defaultConfig(), seats: TWO_SEATS };
  }

  it("marks status TIE, with winningSideKey null, when both seats hit the same number of doubles", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 21, turns: 42, darts: 42 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({ configSnapshot: twoSeatConfig() });
    await play.init.call(play);

    // Both seats hit on the 1st dart of every one of the 21 visits, so
    // each totals the same doubles-hit count — a genuine tie, not a solo
    // session, even though winningSideKey is null in both cases.
    for (let i = 0; i < 21 * 2; i += 1) {
      await play.recordTap.call(play, true);
    }

    expect(play.finished).toBe(true);
    expect(play.completionStatus).toBe("succeeded");
    expect(play.resultsSnapshot?.status).toBe("TIE");
    expect(play.resultsSnapshot?.winningSideKey).toBeNull();
    expect(play.resultsTitle.call(play)).toBe("Tie — same doubles hit!");
  });

  it("names the most-doubles-hit seat as winner, with both seats' own stats present", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 21, turns: 42, darts: 84 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({ configSnapshot: twoSeatConfig() });
    await play.init.call(play);

    // The rota alternates by whole visit: participant-1 (seat A, PLAYER)
    // throws first each round and hits every double, participant-2
    // (seat B, GUEST) throws next and misses every dart — a decisive,
    // non-tied win for seat A across all 21 targets.
    for (let round = 0; round < 21; round += 1) {
      await play.recordTap.call(play, true);
      await play.recordTap.call(play, false);
      await play.recordTap.call(play, false);
      await play.recordTap.call(play, false);
    }

    expect(play.finished).toBe(true);
    expect(play.completionStatus).toBe("succeeded");
    expect(play.resultsSnapshot?.status).toBe("COMPLETE");
    expect(play.resultsSnapshot?.winningSideKey).toBe("A");
    expect(play.resultsSnapshot?.seats).toEqual([
      {
        participantRef: "participant-1",
        sideKey: "A",
        hits: 21,
        on1st: 21,
        on2nd: 0,
        on3rd: 0,
        accuracy: "100.00%",
        misses: 0,
      },
      {
        participantRef: "participant-2",
        sideKey: "B",
        hits: 0,
        on1st: 0,
        on2nd: 0,
        on3rd: 0,
        accuracy: "0.00%",
        misses: 21,
      },
    ]);
    expect(play.resultsTitle.call(play)).toBe("Levi wins — most doubles hit!");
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
    const play = makePlay({ turns: priorHitTurnsThroughDouble(20) });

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
    const play = makePlay({ turns: priorHitTurnsThroughDouble(20) });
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
      gameTypeKey: "DOUBLES_TRAINING",
      rulesetVersionKey: "DOUBLES_TRAINING_V1",
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
      config: {
        source: "template",
        templateRef: "tpl-1",
        overrides: { order_mode: "LOW_TO_HIGH", target_order: ascending },
      },
    });
    expect(play.$store.game.sessionId).toBe("new-session");
    expect(play.$store.game.turns).toEqual([]);
    expect(play.finished).toBe(false);
    expect(play.completionStatus).toBe("pending");
    expect(play.resultsSnapshot).toBeNull();
    expect(play.hasActiveSession).toBe(true);
  });

  it("mints a fresh shuffle for a RANDOM order mode, not the just-finished session's order", async () => {
    const play = makePlay({
      turns: priorHitTurnsThroughDouble(20),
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

describe("recordDart (board input)", () => {
  it("records a dart via the board path and mirrors it into the store", async () => {
    const play = makePlay({ inputModeKey: "VISUAL_BOARD" });
    await play.init.call(play);

    await play.recordDart.call(play, {
      hitTargetNumber: 1,
      hitZoneKey: "DOUBLE",
      locationX: 5,
      locationY: -10,
    });

    const dart = play.$store.game.turns[0].darts[0];
    expect(dart.locationX).toBe(5);
    expect(dart.locationY).toBe(-10);
    expect(play.currentTargetLabel.call(play)).toBe("D2");
  });

  it("does nothing once finished", async () => {
    const play = makePlay({ turns: priorHitTurnsThroughDouble(20) });
    await play.init.call(play);
    await play.recordTap.call(play, true);
    expect(play.finished).toBe(true);

    await play.recordDart.call(play, {
      hitTargetNumber: 25,
      hitZoneKey: "INNER_BULL",
      locationX: 1,
      locationY: 1,
    });

    expect(play.$store.game.turns).toHaveLength(21);
  });
});

describe("doublesTrainingPlay — per-seat accessors", () => {
  it("hitCountFor and missCountFor read the named seat", () => {
    const twoSeats = [
      SEATS[0],
      {
        participantRef: "participant-2",
        displayName: "Opponent",
        sideKey: "B" as const,
        participantTypeKey: "GUEST" as const,
      },
    ];
    const missDarts: DartFact[] = [1, 2, 3].map((seq) => ({
      sequence: seq,
      intendedTargetNumber: 3,
      intendedZoneKey: "DOUBLE",
      hitTargetNumber: null,
      hitZoneKey: "MISS",
      score: 0,
      locationX: null,
      locationY: null,
    }));
    const opponentTurns: TurnFact[] = [
      ...priorHitTurnsThroughDouble(2).map((turn) => ({
        ...turn,
        clientKey: `opponent-${turn.clientKey}`,
        participantRef: "participant-2",
      })),
      {
        clientKey: "opponent-miss-1",
        stageClientKey: "block-1",
        participantRef: "participant-2",
        sequence: 3,
        completedAt: "2026-08-01T10:00:00.000Z",
        totalScore: 0,
        darts: missDarts,
      },
    ];
    const play = {
      ...doublesTrainingPlay(),
      $watch: vi.fn(),
      $store: {
        game: gameStub({
          configSnapshot: { ...defaultConfig(), seats: twoSeats },
        }),
        settings: settingsStub(),
      },
    } as DoublesTrainingPlayContext;
    play.engine = null;

    play.$store.game.recordFacts({ stages: [STAGE], turns: opponentTurns });

    expect(play.hitCountFor("participant-2")).toBe("2");
    expect(play.missCountFor("participant-2")).toBe("1");
  });
});

describe("state — folds the store's own fact log, not engine.state()", () => {
  it("returns null with no config snapshot", () => {
    const ctx = doublesTrainingPlay() as unknown as {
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
      turns: priorHitTurnsThroughDouble(3),
    });

    expect(play.hitCount()).toBe("3");
  });
});

describe("reveal-then-clear under VISUAL_BOARD", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("hides a hit visit's markers 1.5s after the resolving dart, even though it ended before 3 darts", async () => {
    vi.mocked(fetchActiveSessions).mockResolvedValue([
      { ...ACTIVE_SESSION, inputModeKey: "VISUAL_BOARD" },
    ]);
    const play = makePlay({ inputModeKey: "VISUAL_BOARD" });
    await play.init.call(play);

    await play.recordDart.call(play, {
      hitTargetNumber: 1,
      hitZoneKey: "DOUBLE",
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

    await play.recordTap.call(play, true);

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
      hitZoneKey: "DOUBLE",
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

function botConfig(): Seated<DoublesTrainingSnapshot> {
  return { ...defaultConfig(), seats: BOT_SEATS };
}

describe("doublesTrainingPlay — DartBot opponent", () => {
  it("paces the bot's darts with the shared BOT_PACING", async () => {
    vi.useFakeTimers();
    const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");
    const play = makePlay({ configSnapshot: botConfig() });
    await play.init.call(play);

    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);
    const handOver = play.recordTap.call(play, false);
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

    // Three misses closes the human's visit and hands the turn to the bot,
    // whose own visit should follow with no further calls from this test.
    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);

    const botTurns = play
      .engine!.facts()
      .turns.filter((turn) => turn.participantRef === "bot-1");
    expect(botTurns.length).toBeGreaterThan(0);
    expect(play.botThrowing).toBe(false);
  });

  it("undoVisit returns control to the human across the bot's own turn", async () => {
    const play = makePlay({ configSnapshot: botConfig() });
    await play.init.call(play);

    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);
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
    ["RANDOM", "RANDOM"],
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

describe("doublesTrainingPlay bot flight", () => {
  it("starts with no Dartbot dart in flight", () => {
    expect(doublesTrainingPlay().botFlight).toBeNull();
  });

  it("offers the who-throws-first step on rematch, closed until asked", () => {
    const play = doublesTrainingPlay();
    expect(play.starterOpen).toBe(false);
    expect(play.playAgainStarter).toBeNull();
    expect(typeof play.requestPlayAgain).toBe("function");
  });
});

describe("doubles-training shared play-screen parts", () => {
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

describe("doubles-training active-seat accessors", () => {
  const pairs = [
    ["currentTargetLabel", "currentTargetLabelFor", ""],
    ["hitCount", "hitCountFor", "0"],
    ["missCount", "missCountFor", "0"],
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

describe("doubles-training bot dart without a bot seat in state", () => {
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

describe("doubles-training resume", () => {
  it("init builds the engine for its own key and none for another game's", async () => {
    const own = makePlay();
    await own.init.call(own);
    expect(own.engine).not.toBeNull();

    const foreign = makePlay({ rulesetVersionKey: "TUOD_V1" });
    await foreign.init.call(foreign);
    expect(foreign.engine).toBeNull();
  });
});

describe("doubles-training per-seat accessors for an unknown seat", () => {
  it.each([
    ["currentTargetLabelFor", ""],
    ["hitCountFor", "0"],
    ["missCountFor", "0"],
  ] as const)("%s is its blank value", async (name, blank) => {
    const play = makePlay();
    await play.init.call(play);
    expect(play.state()).not.toBeNull();
    expect(play[name]("nobody")).toBe(blank);
  });
});

describe("doubles-training when the active ref has no seat", () => {
  async function ghostTurn() {
    const play = makePlay();
    await play.init.call(play);
    vi.spyOn(play, "state").mockReturnValue({
      activeParticipantRef: "ghost",
      seats: [],
    } as never);
    return play;
  }

  it("recordTap commits nothing", async () => {
    const play = await ghostTurn();
    const commit = vi.spyOn(play, "commitDart").mockResolvedValue(undefined);
    await play.recordTap(false);
    expect(commit).not.toHaveBeenCalled();
  });
});

describe("doublesTrainingPlay playAgain", () => {
  it.each([null, "TUOD_V1"])(
    "starts no session for a version this page does not serve (%s)",
    async (rulesetVersionKey) => {
      vi.mocked(createSession).mockClear();
      const game = { rulesetVersionKey, configSnapshot: {}, templateRef: "t" };
      const page = Object.assign(doublesTrainingPlay(), { $store: { game } });
      await page.playAgain.call(page as never);
      expect(createSession).not.toHaveBeenCalled();
      expect(page.playAgainLoading).toBe(false);
    },
  );
});

describe("doublesTrainingPlay shape", () => {
  it("keeps its keys, in order", () => {
    expect(shapeOf(doublesTrainingPlay())).toMatchSnapshot();
  });

  it("shares no per-instance state between two instances", () => {
    expect(
      sharedStateKeys(doublesTrainingPlay(), doublesTrainingPlay()),
    ).toMatchInlineSnapshot(`[]`);
  });
});

describe("Hard and Challenge (DOUBLES_TRAINING_V2)", () => {
  const DUO = [
    SEATS[0],
    {
      participantRef: "participant-2",
      displayName: "Guest",
      sideKey: "B",
      participantTypeKey: "GUEST" as const,
    },
  ];

  async function startedPlay(
    mode: "HARD" | "CHALLENGE",
    seats: Seated<DoublesTrainingSnapshot>["seats"] = SEATS,
  ) {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 1 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({
      rulesetVersionKey: "DOUBLES_TRAINING_V2",
      configSnapshot: { ...defaultConfig(), mode, seats },
    });
    await play.init.call(play);
    return play;
  }

  async function blank(play: DoublesTrainingPlayContext) {
    for (let dart = 0; dart < 3; dart += 1)
      await play.recordTap.call(play, false);
  }

  it("resumes a V2 session", async () => {
    const play = await startedPlay("HARD");
    expect(play.engine?.rulesetVersionKey).toBe("DOUBLES_TRAINING_V2");
  });

  it.each(["HARD", "CHALLENGE"] as const)(
    "names the %s mode before the order in the subtitle",
    async (mode) => {
      const play = await startedPlay(mode);
      expect(play.subtitle.call(play)).toBe(`${mode} · LOW → HIGH`);
    },
  );

  it("shows a solo game over", async () => {
    const play = await startedPlay("CHALLENGE");
    await blank(play);
    expect(play.finished).toBe(true);
    expect(play.resultsSnapshot?.seats[0].gameOver).toBe(true);
    expect(play.resultsTitle.call(play)).toBe("Game over!");
  });

  it("shows a solo finish as complete, without a game-over field", async () => {
    const play = await startedPlay("HARD");
    await blank(play);
    for (let target = 0; target < 21; target += 1)
      await play.recordTap.call(play, true);
    expect(play.finished).toBe(true);
    expect(play.resultsSnapshot?.seats[0]).not.toHaveProperty("gameOver");
    expect(play.resultsSnapshot?.seats[0].hits).toBe(21);
    expect(play.resultsTitle.call(play)).toBe("Session complete");
  });

  it("names the first seat to finish as the 1v1 winner", async () => {
    const play = await startedPlay("HARD", DUO);
    for (let target = 0; target < 20; target += 1) {
      await play.recordTap.call(play, true);
      await blank(play);
    }
    await play.recordTap.call(play, true);
    expect(play.finished).toBe(true);
    expect(play.resultsSnapshot?.winningSideKey).toBe("A");
    expect(play.resultsTitle.call(play)).toBe("Levi wins — first to finish!");
  });

  it("names the seat that is game over in a 1v1", async () => {
    const play = await startedPlay("CHALLENGE", DUO);
    await blank(play);
    expect(play.finished).toBe(true);
    expect(play.resultsSnapshot?.winningSideKey).toBe("B");
    expect(play.resultsTitle.call(play)).toBe(
      "Guest wins — Levi is game over!",
    );
  });

  it("names the opponent who is game over when the owner wins", async () => {
    const play = await startedPlay("CHALLENGE", DUO);
    await play.recordTap.call(play, true);
    await blank(play);
    expect(play.finished).toBe(true);
    expect(play.resultsTitle.call(play)).toBe(
      "Levi wins — Guest is game over!",
    );
  });

  it("plays again on V2 with the same mode", async () => {
    const play = await startedPlay("HARD");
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
        rulesetVersionKey: "DOUBLES_TRAINING_V2",
        config: expect.objectContaining({
          overrides: expect.objectContaining({ mode: "HARD" }),
        }),
      }),
    );
    expect(play.$store.game.configSnapshot?.mode).toBe("HARD");
  });

  it("sends no mode when an Easy session plays again", async () => {
    const play = makePlay();
    play.completionStatus = "succeeded";
    play.finished = true;
    vi.mocked(createSession).mockRejectedValue(new Error("stop"));
    await play.playAgain.call(play);
    const call = vi.mocked(createSession).mock.calls[0][0] as {
      rulesetVersionKey: string;
      config: { overrides: Record<string, unknown> };
    };
    expect(call.rulesetVersionKey).toBe("DOUBLES_TRAINING_V1");
    expect(call.config.overrides).not.toHaveProperty("mode");
  });
});

describe("against the clock (DOUBLES_TRAINING_V3)", () => {
  const timedConfig = (mode: "EASY" | "HARD") => ({
    ...defaultConfig(),
    mode,
    durationType: "MINUTES" as const,
    durationValue: 10,
  });

  async function startedPlay(
    mode: "EASY" | "HARD",
    game: Partial<GameStub> = {},
  ) {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 1 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({
      rulesetVersionKey: "DOUBLES_TRAINING_V3",
      configSnapshot: timedConfig(mode),
      timerExpired: false,
      timerRemainingMs: null,
      ...game,
    });
    await play.init.call(play);
    return play;
  }

  /** Runs the countdown out, as the timer and Alpine's watch do together. */
  async function expire(play: DoublesTrainingPlayContext) {
    vi.advanceTimersByTime(10 * 60_000);
    const watch = vi
      .mocked(play.$watch)
      .mock.calls.find(([key]) => key === "$store.game.timerExpired");
    watch![1]();
    await vi.advanceTimersByTimeAsync(0);
  }

  async function hits(play: DoublesTrainingPlayContext, count: number) {
    for (let index = 0; index < count; index += 1)
      await play.recordTap.call(play, true);
  }

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts the countdown at the session's minutes", async () => {
    const play = await startedPlay("HARD");
    expect(play.isTimed.call(play)).toBe(true);
    expect(play.remainingLabel.call(play)).toBe("10:00");
    expect(play.engine?.rulesetVersionKey).toBe("DOUBLES_TRAINING_V3");
  });

  it("leaves an untimed session without a countdown", async () => {
    const play = makePlay();
    await play.init.call(play);
    expect(play.isTimed.call(play)).toBe(false);
    expect(play.timer).toBeNull();
  });

  it("counts completed runs and starts the next on the first double", async () => {
    const play = await startedPlay("HARD");
    expect(play.runCount.call(play)).toBe("0");
    await hits(play, 22);
    expect(play.runCount.call(play)).toBe("1");
    expect(play.hitCount.call(play)).toBe("22");
    expect(play.currentTargetLabel.call(play)).toBe("D2");
    expect(play.finished).toBe(false);
  });

  it("finishes on expiry between visits, with the runs in its results", async () => {
    const play = await startedPlay("HARD");
    await play.recordTap.call(play, false);
    await hits(play, 22);
    await expire(play);
    expect(play.finished).toBe(true);
    expect(play.resultsSnapshot?.seats[0]).toMatchObject({
      hits: 22,
      runs: 1,
      bestRun: "22 darts",
      reached: "D2",
      dartsThrown: 23,
    });
    expect(play.resultsTitle.call(play)).toBe("Time — 1 run, on D2");
  });

  it("plays an open visit out before it finishes", async () => {
    const play = await startedPlay("HARD");
    await play.recordTap.call(play, false);
    await expire(play);
    expect(play.finished).toBe(false);
    await play.recordTap.call(play, true);
    expect(play.finished).toBe(true);
    expect(play.resultsSnapshot?.seats[0]).toMatchObject({
      runs: 0,
      bestRun: null,
      reached: "D2",
    });
    expect(play.resultsTitle.call(play)).toBe("Time — 0 runs, on D2");
  });

  it("finishes at once when it resumes after its time ran out", async () => {
    const play = await startedPlay("HARD", { timerExpired: true });
    expect(play.finished).toBe(true);
  });

  it("ranks Easy runs by doubles hit", async () => {
    const play = await startedPlay("EASY");
    await hits(play, 21);
    await expire(play);
    expect(play.resultsSnapshot?.seats[0].bestRun).toBe("21 hits");
  });

  it("plays again with the same minutes and a fresh countdown", async () => {
    const play = await startedPlay("HARD");
    await expire(play);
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
        rulesetVersionKey: "DOUBLES_TRAINING_V3",
        config: expect.objectContaining({
          overrides: expect.objectContaining({
            mode: "HARD",
            duration_type: "MINUTES",
            duration_value: 10,
          }),
        }),
      }),
    );
    expect(play.finished).toBe(false);
    expect(play.$store.game.timerExpired).toBe(false);
    expect(play.remainingLabel.call(play)).toBe("10:00");
  });
});
