import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("@client/api/sessions", () => ({
  appendBatch: vi.fn(),
  completeSession: vi.fn(),
  fetchActiveSessions: vi.fn(),
  createSession: vi.fn(),
}));

vi.mock("@modules/ui/segment-timer.module", () => ({
  SegmentTimer: vi.fn().mockImplementation(function () {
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
  bobs27EngineFactory,
  bobs27V2EngineFactory,
  bobs27V3EngineFactory,
} from "@modules/game/bobs27.engine.module";
import { bobs27Play } from "@lib/game/bobs27-play.data";
import { BOT_PACING, botDartObservationAt } from "@lib/game/play-bot-seat";
import type {
  Bobs27PlayContext,
  Bobs27Snapshot,
  SeatFact,
  Seated,
} from "@lib/types";
import type {
  DartFact,
  DartObservation,
  StageFact,
  TurnFact,
} from "@modules/types";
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

const TWO_SEATS = [
  ...SEATS,
  {
    participantRef: "participant-2",
    displayName: "Guest",
    sideKey: "B",
    participantTypeKey: "GUEST" as const,
  },
];

const ACTIVE_SESSION = {
  sessionId: "s1",
  gameTypeKey: "BOBS27",
  gameTypeName: "Bob's 27",
  captureModeKey: "RECREATIONAL",
  inputModeKey: "DETAILED_DARTS",
  rulesetVersionKey: "BOBS27_V1",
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

function defaultConfig(): Seated<Bobs27Snapshot> {
  return {
    startScore: 27,
    bullHitValue: 50,
    missPenaltyMultiplier: 1,
    seats: SEATS,
  };
}

function hitAt(number: number): DartObservation {
  return {
    hitTargetNumber: number,
    hitZoneKey: "DOUBLE",
    locationX: 10,
    locationY: 20,
  };
}

function missAt(number: number): DartObservation {
  return {
    hitTargetNumber: number,
    hitZoneKey: "MISS",
    locationX: 10,
    locationY: 20,
  };
}

/** One prior turn holding 60 hit darts (3 per double, D1..D20), so a fresh
 * engine rehydrated from it starts exactly at BULL, in progress. */
function priorTurnsThroughBull(): TurnFact[] {
  const darts: DartFact[] = [];
  let sequence = 1;
  for (let number = 1; number <= 20; number += 1) {
    for (let i = 0; i < 3; i += 1) {
      darts.push({
        sequence,
        intendedTargetNumber: number,
        intendedZoneKey: "DOUBLE",
        hitTargetNumber: number,
        hitZoneKey: "DOUBLE",
        score: number * 2,
        locationX: null,
        locationY: null,
      });
      sequence += 1;
    }
  }
  return [
    {
      clientKey: "prior",
      stageClientKey: "block-1",
      participantRef: "participant-1",
      sequence: 1,
      completedAt: "2026-08-01T10:00:00.000Z",
      totalScore: darts.reduce((sum, d) => sum + d.score, 0),
      darts,
    },
  ];
}

type GameStub = Bobs27PlayContext["$store"]["game"];

function gameStub(overrides: Partial<GameStub> = {}): GameStub {
  return {
    ...singleSlotRecords(),
    get seats() {
      return this.configSnapshot?.seats ?? [];
    },
    rulesetVersionKey: "BOBS27_V1",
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
    ...bobs27Play(),
    $watch: vi.fn(),
    $store: {
      game: gameStub(gameOverrides),
      settings: settingsStub(settingsOverrides),
    },
  } as Bobs27PlayContext;
}

beforeEach(() => {
  vi.clearAllMocks();
  resetEngineRegistry();
  registerEngineFactory(bobs27EngineFactory);
  registerEngineFactory(bobs27V2EngineFactory);
  registerEngineFactory(bobs27V3EngineFactory);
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
    const missDart = (sequence: number): DartFact => ({
      sequence,
      intendedTargetNumber: 1,
      intendedZoneKey: "DOUBLE",
      hitTargetNumber: 1,
      hitZoneKey: "MISS",
      score: 0,
      locationX: null,
      locationY: null,
    });
    const lostTurn: TurnFact = {
      clientKey: "prior-lost",
      stageClientKey: "block-1",
      participantRef: "participant-1",
      sequence: 1,
      completedAt: "2026-08-01T10:00:00.000Z",
      totalScore: 0,
      darts: [missDart(1), missDart(2), missDart(3)],
    };
    const play = makePlay({
      turns: [lostTurn],
      configSnapshot: {
        startScore: 27,
        bullHitValue: 50,
        missPenaltyMultiplier: 20,
        seats: SEATS,
      },
    });

    await play.init.call(play);

    expect(play.finished).toBe(true);
    expect(play.completionStatus).toBe("succeeded");
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
    expect(play.resultsSnapshot).toEqual({
      status: "LOST",
      winningSideKey: null,
      seats: [
        {
          participantRef: "participant-1",
          sideKey: "A",
          score: -13,
          darts: 3,
          doubleHitRate: "0.00%",
          highestNumberReached: "D1",
        },
      ],
    });
  });
});

describe("currentTargetLabel", () => {
  it("shows D1 at the start and BULL once the path reaches it", async () => {
    const play = makePlay();
    await play.init.call(play);
    expect(play.currentTargetLabel.call(play)).toBe("D1");

    const bullPlay = makePlay({ turns: priorTurnsThroughBull() });
    await bullPlay.init.call(bullPlay);
    expect(bullPlay.currentTargetLabel.call(bullPlay)).toBe("BULL");
  });
});

describe("currentScore", () => {
  it("reflects the engine's derived running score", async () => {
    const play = makePlay();
    await play.init.call(play);
    expect(play.currentScore.call(play)).toBe("27");

    await play.recordTap.call(play, true);
    expect(play.currentScore.call(play)).toBe("29");
  });
});

describe("recordTap", () => {
  it("hit adds the current double's board value to the score", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, true);

    expect(play.engine!.state().seats[0].score).toBe(29); // 27 + D1 board value (2)
    expect(play.$store.game.turns[0].darts[0].hitZoneKey).toBe("DOUBLE");
  });

  it("miss records a MISS dart without changing the score mid-visit", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, false);

    expect(play.engine!.state().seats[0].score).toBe(27);
    expect(play.$store.game.turns[0].darts[0].hitZoneKey).toBe("MISS");
  });

  it("a resolved visit with at least one hit advances the target with no penalty", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, true);
    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);

    expect(play.engine!.state().seats[0].score).toBe(29);
    expect(play.currentTargetLabel.call(play)).toBe("D2");
  });

  it("a full-miss visit deducts the target's board value and still advances", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);

    expect(play.engine!.state().seats[0].score).toBe(25); // 27 - D1 board value (2)
    expect(play.currentTargetLabel.call(play)).toBe("D2");
  });
});

describe("completion", () => {
  it("wins and uploads results when BULL is cleared", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 3 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({ turns: priorTurnsThroughBull() });
    await play.init.call(play);

    await play.recordTap.call(play, true);
    await play.recordTap.call(play, true);
    await play.recordTap.call(play, true);

    expect(play.finished).toBe(true);
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
    expect(play.resultsSnapshot).toEqual({
      status: "WON",
      winningSideKey: null,
      seats: [
        {
          participantRef: "participant-1",
          sideKey: "A",
          score: 1437,
          darts: 63,
          doubleHitRate: "100.00%",
          highestNumberReached: "BULL",
        },
      ],
    });
    expect(play.completionStatus).toBe("succeeded");
    expect(play.resultsTitle.call(play)).toBe("Winner!");
  });

  it("loses when a full-miss visit drops the score to zero or below", async () => {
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
        startScore: 27,
        bullHitValue: 50,
        missPenaltyMultiplier: 20,
        seats: SEATS,
      },
    });
    await play.init.call(play);

    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);

    expect(play.finished).toBe(true);
    expect(play.resultsSnapshot).toEqual({
      status: "LOST",
      winningSideKey: null,
      seats: [
        {
          participantRef: "participant-1",
          sideKey: "A",
          score: -13,
          darts: 3,
          doubleHitRate: "0.00%",
          highestNumberReached: "D1",
        },
      ],
    });
    expect(play.resultsTitle.call(play)).toBe("Game over!");
  });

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

describe("completion — 1v1", () => {
  const TWO_SEATS = [
    ...SEATS,
    {
      participantRef: "participant-2",
      displayName: "Opponent",
      sideKey: "B",
      participantTypeKey: "GUEST" as const,
    },
  ];

  it("computes both seats' own stats independently, including the seat that never threw", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 2, darts: 3 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({
      configSnapshot: { ...defaultConfig(), seats: TWO_SEATS },
      turns: [
        {
          clientKey: "t1",
          stageClientKey: "block-1",
          participantRef: "participant-1",
          sequence: 1,
          completedAt: "2026-08-01T10:00:00.000Z",
          totalScore: 6,
          darts: [
            {
              sequence: 1,
              intendedTargetNumber: 1,
              intendedZoneKey: "DOUBLE",
              hitTargetNumber: 1,
              hitZoneKey: "DOUBLE",
              score: 2,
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
        score: 29,
        darts: 1,
        doubleHitRate: "100.00%",
        highestNumberReached: "D1",
      },
      {
        participantRef: "participant-2",
        sideKey: "B",
        score: 27,
        darts: 0,
        doubleHitRate: "0.00%",
        highestNumberReached: "D1",
      },
    ]);
  });

  it("reports match-level status WON for the seat that survives an opponent's bust, not the seat's own in-progress status", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 4, darts: 6 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const play = makePlay({
      configSnapshot: {
        startScore: 27,
        bullHitValue: 50,
        missPenaltyMultiplier: 20,
        seats: TWO_SEATS,
      },
    });
    await play.init.call(play);

    // Seat A (owner) hits once then misses twice — clears the visit without
    // busting and advances. Seat B misses all 3 darts on its own first
    // visit, busting immediately: the match ends with A the winner purely
    // because B failed, not because A ever reached BULL.
    await play.recordTap.call(play, true);
    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);

    expect(play.finished).toBe(true);
    expect(play.resultsSnapshot?.status).toBe("COMPLETE");
    expect(play.resultsSnapshot?.winningSideKey).toBe("A");
    expect(play.resultsTitle.call(play)).toBe("Levi wins!");
  });

  it("titles a both-survive draw as a tie", async () => {
    const play = makePlay({
      configSnapshot: {
        startScore: 27,
        bullHitValue: 50,
        missPenaltyMultiplier: 1,
        seats: TWO_SEATS,
      },
    });
    await play.init.call(play);
    play.resultsSnapshot = { status: "TIE", winningSideKey: null, seats: [] };

    expect(play.resultsTitle.call(play)).toBe("It's a tie!");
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
    await play.recordTap.call(play, true);
    await play.recordTap.call(play, false);

    expect(play.previewSegments.call(play)).toEqual([
      { status: "hit" },
      { status: "miss" },
      { status: "empty" },
    ]);
  });

  it("marks an off-target on-board dart as a miss even though its zone isn't literally MISS", async () => {
    const play = makePlay({ inputModeKey: "VISUAL_BOARD" });
    await play.init.call(play);

    await play.recordDart.call(play, {
      hitTargetNumber: 20,
      hitZoneKey: "TREBLE",
      locationX: 10,
      locationY: 20,
    });

    expect(play.previewSegments.call(play)).toEqual([
      { status: "miss" },
      { status: "empty" },
      { status: "empty" },
    ]);
  });
});

describe("reveal-then-clear timer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("hides the resolved visit's markers 1.5s after the 3rd dart under VISUAL_BOARD", async () => {
    vi.mocked(fetchActiveSessions).mockResolvedValue([
      { ...ACTIVE_SESSION, inputModeKey: "VISUAL_BOARD" },
    ]);
    const play = makePlay({ inputModeKey: "VISUAL_BOARD" });
    await play.init.call(play);

    await play.recordDart.call(play, hitAt(1));
    await play.recordDart.call(play, missAt(1));
    await play.recordDart.call(play, missAt(1));

    const clientKey = play.$store.game.turns[0].clientKey;
    expect(play.hiddenTurnKey).toBeNull();
    // Reviewed against board-input.data.ts's getTurns() generalization: this
    // still reads the store's turns through the now-parameterized accessor.
    expect(play.visitMarkers.call(play)).not.toEqual([]);

    vi.advanceTimersByTime(1500);

    expect(play.hiddenTurnKey).toBe(clientKey);
    expect(play.visitMarkers.call(play)).toEqual([]);
    expect(play.previewSegments.call(play)).toEqual([
      { status: "empty" },
      { status: "empty" },
      { status: "empty" },
    ]);
  });

  it("keeps all 3 darts visible for 1.5s under tap input too, then clears", async () => {
    const play = makePlay({ inputModeKey: "DETAILED_DARTS" });
    await play.init.call(play);

    await play.recordTap.call(play, true);
    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);

    const clientKey = play.$store.game.turns[0].clientKey;
    expect(play.hiddenTurnKey).toBeNull();
    expect(play.previewSegments.call(play)).toEqual([
      { status: "hit" },
      { status: "miss" },
      { status: "miss" },
    ]);

    vi.advanceTimersByTime(1500);

    expect(play.hiddenTurnKey).toBe(clientKey);
    expect(play.previewSegments.call(play)).toEqual([
      { status: "empty" },
      { status: "empty" },
      { status: "empty" },
    ]);
  });

  it("undoVisit cancels a pending hide timer so a reopened visit stays visible", async () => {
    vi.mocked(fetchActiveSessions).mockResolvedValue([
      { ...ACTIVE_SESSION, inputModeKey: "VISUAL_BOARD" },
    ]);
    const play = makePlay({ inputModeKey: "VISUAL_BOARD" });
    await play.init.call(play);
    await play.recordDart.call(play, hitAt(1));
    await play.recordDart.call(play, missAt(1));
    await play.recordDart.call(play, missAt(1));

    vi.advanceTimersByTime(1000);
    play.undoVisit.call(play);
    vi.advanceTimersByTime(1000);

    expect(play.hiddenTurnKey).toBeNull();
  });

  it("undoVisit clears an already-set hiddenTurnKey", async () => {
    vi.mocked(fetchActiveSessions).mockResolvedValue([
      { ...ACTIVE_SESSION, inputModeKey: "VISUAL_BOARD" },
    ]);
    const play = makePlay({ inputModeKey: "VISUAL_BOARD" });
    await play.init.call(play);
    await play.recordDart.call(play, hitAt(1));
    await play.recordDart.call(play, missAt(1));
    await play.recordDart.call(play, missAt(1));
    vi.advanceTimersByTime(1500);
    expect(play.hiddenTurnKey).not.toBeNull();

    play.undoVisit.call(play);

    expect(play.hiddenTurnKey).toBeNull();
  });

  it("clears a still-pending hide timer before scheduling a new one, so a fast second visit never leaks the first timer", async () => {
    const play = makePlay();
    await play.init.call(play);

    await play.recordTap.call(play, true);
    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);
    const firstTimer = play.hiddenTimer;

    vi.advanceTimersByTime(1400);

    await play.recordTap.call(play, true);
    await play.recordTap.call(play, false);
    await play.recordTap.call(play, false);

    expect(play.hiddenTimer).not.toBe(firstTimer);

    vi.advanceTimersByTime(200);
    expect(play.hiddenTurnKey).toBeNull();

    vi.advanceTimersByTime(1300);

    expect(play.hiddenTurnKey).toBe(play.$store.game.turns[1].clientKey);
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
    const play = makePlay({ turns: priorTurnsThroughBull() });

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
    const play = makePlay(
      { turns: priorTurnsThroughBull() },
      { captureModeKey: "ANALYTICS", inputModeKey: "VISUAL_BOARD" },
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

    expect(createSession).toHaveBeenCalledWith({
      gameTypeKey: "BOBS27",
      rulesetVersionKey: "BOBS27_V1",
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
      config: { source: "template", templateRef: "tpl-1" },
    });
    expect(play.$store.game.sessionId).toBe("new-session");
    expect(play.$store.game.turns).toEqual([]);
    expect(play.finished).toBe(false);
    expect(play.completionStatus).toBe("pending");
    expect(play.resultsSnapshot).toBeNull();
    expect(play.hasActiveSession).toBe(true);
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

  it("replays a 1v1 match with both seats, engine-seated on the NEW session's refs", async () => {
    const play = makePlay({
      configSnapshot: { ...defaultConfig(), seats: TWO_SEATS },
    });
    play.completionStatus = "succeeded";
    play.finished = true;

    vi.mocked(createSession).mockResolvedValue({
      sessionId: "new-session",
      participants: [
        {
          ref: "new-participant-1",
          displayName: "Levi",
          participantTypeKey: "PLAYER",
        },
        {
          ref: "new-participant-2",
          displayName: "Guest",
          participantTypeKey: "GUEST",
        },
      ],
    } as any);

    await play.playAgain.call(play);

    expect(vi.mocked(createSession).mock.calls[0][0].participants).toEqual([
      { participantTypeKey: "PLAYER", sideKey: "A" },
      { participantTypeKey: "GUEST", displayName: "Guest", sideKey: "B" },
    ]);
    expect(
      play.engine?.state().seats.map((seat) => seat.participantRef),
    ).toEqual(["new-participant-1", "new-participant-2"]);
  });

  it("a solo replay still seats one participant and sends no participants field", async () => {
    const play = makePlay();
    play.completionStatus = "succeeded";
    play.finished = true;

    vi.mocked(createSession).mockResolvedValue({
      sessionId: "new-session",
      participants: [
        {
          ref: "new-participant",
          displayName: "Levi",
          participantTypeKey: "PLAYER",
        },
      ],
    } as any);

    await play.playAgain.call(play);

    expect(
      vi.mocked(createSession).mock.calls[0][0].participants,
    ).toBeUndefined();
    expect(
      play.engine?.state().seats.map((seat) => seat.participantRef),
    ).toEqual(["new-participant"]);
  });
});

describe("bobs27Play — per-seat accessors", () => {
  it("currentScoreFor and currentTargetLabelFor read the named seat, not the active one", () => {
    const opponentTurns: TurnFact[] = [
      {
        clientKey: "opponent-1",
        stageClientKey: "block-1",
        participantRef: "participant-2",
        sequence: 1,
        completedAt: "2026-08-01T10:00:00.000Z",
        totalScore: 6,
        darts: [1, 2, 3].map((sequence) => ({
          sequence,
          intendedTargetNumber: 1,
          intendedZoneKey: "DOUBLE" as const,
          hitTargetNumber: 1,
          hitZoneKey: "DOUBLE" as const,
          score: 2,
          locationX: null,
          locationY: null,
        })),
      },
    ];
    const play = {
      ...bobs27Play(),
      $watch: vi.fn(),
      $store: {
        game: gameStub({
          configSnapshot: { ...defaultConfig(), seats: TWO_SEATS },
        }),
        settings: settingsStub(),
      },
    } as Bobs27PlayContext;
    play.engine = null;

    play.$store.game.recordFacts({ stages: [STAGE], turns: opponentTurns });

    expect(play.currentScoreFor("participant-2")).toBe("33");
    expect(play.currentTargetLabelFor("participant-1")).not.toBe(
      play.currentTargetLabelFor("participant-2"),
    );
  });

  it("currentScoreFor returns an empty string for an unknown seat", () => {
    const play = {
      ...bobs27Play(),
      $watch: vi.fn(),
      $store: { game: { configSnapshot: null }, settings: settingsStub() },
    } as unknown as Bobs27PlayContext;
    expect(play.currentScoreFor("nobody")).toBe("");
  });
});

describe("state — folds the store's own fact log, not engine.state()", () => {
  it("returns null with no config snapshot", () => {
    const ctx = bobs27Play() as unknown as {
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
      turns: priorTurnsThroughBull(),
    });

    expect(play.currentTargetLabel()).toBe("BULL");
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

function botConfig(): Seated<Bobs27Snapshot> {
  return { ...defaultConfig(), seats: BOT_SEATS };
}

describe("bobs27Play — DartBot opponent", () => {
  it("paces the bot's darts with the shared BOT_PACING", async () => {
    vi.useFakeTimers();
    const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");
    const play = makePlay({ configSnapshot: botConfig() });
    await play.init.call(play);

    await play.recordDart.call(play, missAt(1));
    await play.recordDart.call(play, missAt(1));
    const handOver = play.recordDart.call(play, missAt(1));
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
    await play.recordDart.call(play, missAt(1));
    await play.recordDart.call(play, missAt(1));
    await play.recordDart.call(play, missAt(1));

    const botTurns = play
      .engine!.facts()
      .turns.filter((turn) => turn.participantRef === "bot-1");
    expect(botTurns.length).toBeGreaterThan(0);
    expect(play.botThrowing).toBe(false);
  });

  it("throws its first dart at the seeded draw for double 1", async () => {
    const play = makePlay({ configSnapshot: botConfig() });
    await play.init.call(play);
    await play.recordDart.call(play, missAt(1));
    await play.recordDart.call(play, missAt(1));
    await play.recordDart.call(play, missAt(1));

    const first = play
      .engine!.facts()
      .turns.find((turn) => turn.participantRef === "bot-1")!.darts[0];
    const expected = botDartObservationAt(BOT_SEATS[1] as never, 0, {
      targetNumber: 1,
      zoneKey: "DOUBLE",
    });
    expect(first.hitZoneKey).toBe(expected.hitZoneKey);
    expect(first.locationX).toBe(expected.locationX);
    expect(first.locationY).toBe(expected.locationY);
  });

  it("undoVisit returns control to the human across the bot's own turn", async () => {
    const play = makePlay({ configSnapshot: botConfig() });
    await play.init.call(play);

    await play.recordDart.call(play, missAt(1));
    await play.recordDart.call(play, missAt(1));
    await play.recordDart.call(play, missAt(1));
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

  it("counts rounds along the 21-target doubles path", () => {
    const play = makePlay();
    expect(play.subtitle.call(play)).toBe("ROUND 1 OF 21");
  });

  it("reads the last round at BULL", () => {
    const play = makePlay({ turns: priorTurnsThroughBull() });
    expect(play.subtitle.call(play)).toBe("ROUND 21 OF 21");
  });
});

describe("bobs27Play bot flight", () => {
  it("starts with no Dartbot dart in flight", () => {
    expect(bobs27Play().botFlight).toBeNull();
  });

  it("offers the who-throws-first step on rematch, closed until asked", () => {
    const play = bobs27Play();
    expect(play.starterOpen).toBe(false);
    expect(play.playAgainStarter).toBeNull();
    expect(typeof play.requestPlayAgain).toBe("function");
  });
});

describe("Easy sessions", () => {
  const easyConfig = (): Seated<Bobs27Snapshot> => ({
    ...defaultConfig(),
    mode: "EASY",
  });

  it("resumes a BOBS27_V2 session through the V2 factory", async () => {
    const play = makePlay({
      rulesetVersionKey: "BOBS27_V2",
      configSnapshot: easyConfig(),
    });
    await play.init.call(play);
    expect(play.engine?.rulesetVersionKey).toBe("BOBS27_V2");
  });

  it("titles a finished solo Easy run 'Run complete!'", () => {
    const play = makePlay({
      rulesetVersionKey: "BOBS27_V2",
      configSnapshot: easyConfig(),
    });
    play.resultsSnapshot = {
      status: "WON",
      winningSideKey: null,
      seats: [],
    } as any;
    expect(play.resultsTitle.call(play)).toBe("Run complete!");
  });

  it("keeps 'Winner!' for a Traditional solo win", () => {
    const play = makePlay();
    play.resultsSnapshot = {
      status: "WON",
      winningSideKey: null,
      seats: [],
    } as any;
    expect(play.resultsTitle.call(play)).toBe("Winner!");
  });

  it("shows a negative score as a minus number", async () => {
    const play = makePlay({
      rulesetVersionKey: "BOBS27_V2",
      configSnapshot: { ...easyConfig(), startScore: -3 },
    });
    await play.init.call(play);
    expect(play.currentScore.call(play)).toBe("-3");
  });

  it("plays again under BOBS27_V2 with the mode resent", async () => {
    const play = makePlay({
      rulesetVersionKey: "BOBS27_V2",
      configSnapshot: easyConfig(),
      turns: priorTurnsThroughBull(),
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
        rulesetVersionKey: "BOBS27_V2",
        config: expect.objectContaining({
          overrides: expect.objectContaining({ mode: "EASY" }),
        }),
      }),
    );
  });
});

describe("timed sessions (BOBS27_V3)", () => {
  function makeTimed(overrides: Partial<GameStub> = {}) {
    return makePlay({
      rulesetVersionKey: "BOBS27_V3",
      configSnapshot: {
        ...defaultConfig(),
        mode: "EASY",
        durationType: "MINUTES",
        durationValue: 10,
      },
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
      ...overrides,
    });
  }

  async function expire(play: Bobs27PlayContext) {
    play.engine!.expireTimer();
    play.$store.game.timerExpired = true;
    await play.finishIfExpired();
  }

  it("starts the clock and shows it", async () => {
    const play = makeTimed();
    await play.init.call(play);
    expect(play.timer).not.toBeNull();
    expect(play.isTimed()).toBe(true);
    expect(play.remainingLabel()).toBe("10:00");
    play.destroy();
  });

  it("starts no clock for an untimed run", async () => {
    const play = makePlay();
    await play.init.call(play);
    expect(play.isTimed()).toBe(false);
    expect(play.timer).toBeNull();
  });

  it("finishes on expiry between visits, keeping the score reached", async () => {
    const play = makeTimed();
    await play.init.call(play);
    const upload = vi
      .spyOn(play, "uploadAndCompleteSession")
      .mockResolvedValue(undefined);
    for (let i = 0; i < 3; i += 1) await play.recordDart(hitAt(1));
    await expire(play);
    expect(play.finished).toBe(true);
    expect(upload).toHaveBeenCalledOnce();
    expect(play.currentScore()).toBe("33");
    play.destroy();
  });

  it("finishes a reloaded run whose clock already ran out", async () => {
    vi.mocked(completeSession).mockClear();
    const play = makeTimed({
      timerExpired: true,
      turns: priorTurnsThroughBull(),
    });
    await play.init.call(play);
    expect(play.finished).toBe(true);
    expect(play.timer).toBeNull();
  });

  it("waits for the open visit after expiry", async () => {
    const play = makeTimed();
    await play.init.call(play);
    const upload = vi
      .spyOn(play, "uploadAndCompleteSession")
      .mockResolvedValue(undefined);
    await play.recordDart(hitAt(1));
    await expire(play);
    expect(play.finished).toBe(false);
    await play.recordDart(missAt(1));
    await play.recordDart(missAt(1));
    expect(play.finished).toBe(true);
    expect(upload).toHaveBeenCalledOnce();
    play.destroy();
  });
});

describe("bobs27 shared play-screen parts", () => {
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

describe("bobs27 active-seat accessors", () => {
  const pairs = [
    ["currentTargetLabel", "currentTargetLabelFor", ""],
    ["currentScore", "currentScoreFor", ""],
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

describe("bobs27 bot dart without a bot seat in state", () => {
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

describe("bobs27 resume", () => {
  it("init builds the engine for its own key and none for another game's", async () => {
    const own = makePlay();
    await own.init.call(own);
    expect(own.engine).not.toBeNull();

    const foreign = makePlay({ rulesetVersionKey: "TUOD_V1" });
    await foreign.init.call(foreign);
    expect(foreign.engine).toBeNull();
  });
});

describe("bobs27 per-seat accessors for an unknown seat", () => {
  it.each([
    ["currentTargetLabelFor", ""],
    ["currentScoreFor", ""],
  ] as const)("%s is its blank value", async (name, blank) => {
    const play = makePlay();
    await play.init.call(play);
    expect(play.state()).not.toBeNull();
    expect(play[name]("nobody")).toBe(blank);
  });
});

describe("bobs27 when the active ref has no seat", () => {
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
    await play.recordTap(false);
    expect(commit).not.toHaveBeenCalled();
  });
});

describe("bobs27Play playAgain", () => {
  it.each([null, "TUOD_V1"])(
    "starts no session for a version this page does not serve (%s)",
    async (rulesetVersionKey) => {
      vi.mocked(createSession).mockClear();
      const game = { rulesetVersionKey, configSnapshot: {}, templateRef: "t" };
      const page = Object.assign(bobs27Play(), { $store: { game } });
      await page.playAgain.call(page as never);
      expect(createSession).not.toHaveBeenCalled();
      expect(page.playAgainLoading).toBe(false);
    },
  );
});

describe("bobs27Play shape", () => {
  it("keeps its keys, in order", () => {
    expect(shapeOf(bobs27Play())).toMatchSnapshot();
  });

  it("shares no per-instance state between two instances", () => {
    expect(sharedStateKeys(bobs27Play(), bobs27Play())).toMatchInlineSnapshot(
      `[]`,
    );
  });
});
