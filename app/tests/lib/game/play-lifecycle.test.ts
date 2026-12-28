import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { Mock } from "vitest";

// F27 Task 1: currentFacts is now exported (was module-private). Confirmed
// these assertions still hold unchanged.
// F27 Task 2: playAbandonAndExit takes an optional onAbandoned callback,
// run on the success path right before store reset/redirect. Confirmed
// these assertions still hold unchanged.
// F27 Task 3: playUploadAndCompleteSession takes an optional
// resolveFinalState callback, defaulting to the exact prior
// context.engine?.state() ?? null behavior. Confirmed these assertions
// still hold unchanged.
// F27 Task 4: runPlayAgain takes optional resetLocalState/afterEngineReady
// callbacks (no context parameter — callers close over their own `this`
// instead, since the generic PlayLifecycleContext type does not carry
// each ruleset's own extra fields). Confirmed these assertions still hold
// unchanged.
// F27 Task 5: currentFacts reverted to module-private — after Tasks 2-4,
// no file outside play-lifecycle.ts calls it directly any more (fallow
// flagged it as a dead export). Confirmed these assertions still hold
// unchanged.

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
  playBotQuickScoreVisit,
  playFoldBotQuickScoreVisit,
  playAnimateBotDarts,
  playRunBotVisualBoardVisit,
} from "@lib/game/play-bot-visit";
import {
  playAbandonAndExit,
  playBack,
  playInit,
  playRetryReconciliation,
  playUploadAndCompleteSession,
  resumeGameEngine,
  replayedVersion,
  resumePlayVersion,
  resumeVersionedEngine,
  runPlayAgain,
  variantsPlayAgain,
} from "@lib/game/play-lifecycle";
import {
  armHiddenTimer,
  clearHiddenTimer,
  holdFinishingDart,
  isInputBlocked,
  playCommitDart,
  playPreviewSegments,
  playToggleTimerPause,
  playUndoVisit,
  playVisitMarkers,
  releaseHeldDart,
  undoBotAwareVisit,
  undoPastBot,
  undoToActiveSeat,
} from "@lib/game/play-visit";
import type {
  DartObservation,
  EngineFacts,
  MultiSeatState,
  TurnFact,
} from "@modules/types";
import type { GameEngine, GameEngineFactory } from "@modules/interfaces";
import { SessionApiError } from "@client/api/session-api-error";
import type {
  BotDartThrower,
  BotFlight,
  BotPacing,
  DartbotSeat,
  PlayLifecycleContext,
  RulesetVersionKey,
  SeatFact,
} from "@lib/types";
import type { SegmentTimer } from "@modules/ui/segment-timer.module";
import { activeSeat } from "@modules/game/seat-rota.module";
import { BOT_PACING } from "@lib/game/play-bot-seat";
import { scoreTrainingEngineFactory } from "@modules/game/score-training.engine.module";
import { singleSlotRecords } from "../../support/single-slot-records";
import { gameStore } from "@stores/game.store";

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

type FakeState = { tally: number };
type FakeConfig = { label: string };

/** Minimal, deliberately ruleset-agnostic `GameEngine` used only to prove
 * `play-lifecycle.ts`'s own plumbing — not any one ruleset's rules. Records
 * one turn per `record()` call; a `hitTargetNumber === 99` observation both
 * completes the session and increments `tally`. */
class FakeEngine implements GameEngine<DartObservation, FakeState> {
  readonly rulesetVersionKey: RulesetVersionKey = "SINGLES_V1";
  readonly stageOwnership = "PER_SEAT" as const;
  private turns: TurnFact[];
  private done = false;

  constructor(prior?: EngineFacts) {
    this.turns = prior ? [...prior.turns] : [];
    this.done = this.turns.some((t) => t.totalScore === 99);
  }

  record(input: DartObservation): FakeState {
    if (this.done) throw new Error("Session already complete");
    const hit = input.hitTargetNumber === 99;
    this.turns.push({
      clientKey: `t${this.turns.length + 1}`,
      stageClientKey: "block-1",
      participantRef: "participant-1",
      sequence: this.turns.length + 1,
      completedAt: "2026-08-14T00:00:00.000Z",
      totalScore: hit ? 99 : 0,
      darts: [
        {
          sequence: 1,
          intendedTargetNumber: 99,
          intendedZoneKey: "DOUBLE",
          hitTargetNumber: input.hitTargetNumber,
          hitZoneKey: input.hitZoneKey,
          score: hit ? 99 : 0,
          locationX: null,
          locationY: null,
        },
      ],
    });
    if (hit) this.done = true;
    return this.state();
  }

  undo(): boolean {
    if (this.turns.length === 0) return false;
    this.turns.pop();
    this.done = false;
    return true;
  }

  wouldComplete(input: DartObservation): boolean {
    return input.hitTargetNumber === 99;
  }

  isComplete(): boolean {
    return this.done;
  }

  state(): FakeState {
    return { tally: this.turns.filter((t) => t.totalScore === 99).length };
  }

  facts(): EngineFacts {
    return {
      stages: [
        {
          clientKey: "block-1",
          stageTypeKey: "EXERCISE_BLOCK",
          parentClientKey: null,
          sequence: 1,
        },
      ],
      turns: [...this.turns],
    };
  }
}

const RULESET_VERSION_KEY: RulesetVersionKey = "SINGLES_V1";
const GAME_TYPE_KEY = "FAKE_GAME";

let lastCreateConfig: unknown = null;

const fakeEngineFactory: GameEngineFactory<
  FakeConfig,
  DartObservation,
  FakeState
> = {
  rulesetVersionKey: RULESET_VERSION_KEY,
  stageOwnership: "PER_SEAT",
  create(config, prior) {
    lastCreateConfig = config;
    return new FakeEngine(prior);
  },
};

function resumeEngine(game: {
  configSnapshot: FakeConfig | null;
  stages: EngineFacts["stages"];
  turns: EngineFacts["turns"];
}): FakeEngine | null {
  if (!game.configSnapshot) return null;
  return new FakeEngine({ stages: game.stages, turns: game.turns });
}

type Ctx = PlayLifecycleContext<FakeConfig, FakeEngine, { tally: number }>;

function makeContext(overrides: Partial<Ctx> = {}): Ctx {
  const context: Ctx = {
    loading: false,
    error: "",
    finished: false,
    hasActiveSession: false,
    loadingReconciliation: false,
    reconciliationFailed: false,
    completionStatus: "pending",
    completionError: "",
    playAgainError: "",
    playAgainLoading: false,
    resultsSnapshot: null,
    hiddenTurnKey: null,
    engine: null,
    $store: {
      game: {
        ...singleSlotRecords(),
        gameTypeKey: GAME_TYPE_KEY,
        rulesetVersionKey: RULESET_VERSION_KEY,
        sessionId: "s1",
        templateRef: "tpl-1",
        configSnapshot: { label: "fake", seats: SEATS },
        get seats() {
          return this.configSnapshot?.seats ?? [];
        },
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
        stages: [],
        turns: [],
        idempotencyKey: null,
        loading: false,
        recordFacts: vi.fn(function (this: Ctx["$store"]["game"], facts) {
          this.stages = [...facts.stages];
          this.turns = [...facts.turns];
        }),
        setSessionModes: vi.fn(function (this: Ctx["$store"]["game"], modes) {
          this.captureModeKey = modes.captureModeKey;
          this.inputModeKey = modes.inputModeKey;
        }),
        reset: vi.fn(),
      },
      settings: {
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
      },
    },
    init: vi.fn(async function (this: Ctx) {
      await playInit(this, GAME_TYPE_KEY, resumeEngine);
    }),
    uploadAndCompleteSession: vi.fn(async function (this: Ctx) {
      await playUploadAndCompleteSession(this, (state) => ({
        tally: state.tally,
      }));
    }),
    ...overrides,
  };
  return context;
}

const ACTIVE_SESSION = {
  sessionId: "s1",
  gameTypeKey: GAME_TYPE_KEY,
  gameTypeName: "Fake Game",
  captureModeKey: "RECREATIONAL",
  inputModeKey: "DETAILED_DARTS",
  rulesetVersionKey: RULESET_VERSION_KEY,
  isRoutineStep: false,
  progress: null,
  startedAt: "now",
} as const;

beforeEach(() => {
  vi.clearAllMocks();
  resetEngineRegistry();
  lastCreateConfig = null;
  registerEngineFactory(
    fakeEngineFactory as GameEngineFactory<unknown, unknown, unknown>,
  );
  vi.mocked(fetchActiveSessions).mockResolvedValue([{ ...ACTIVE_SESSION }]);
});

describe("playInit", () => {
  it("resumes the engine and mirrors its facts on a match", async () => {
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, resumeEngine);
    expect(context.hasActiveSession).toBe(true);
    expect(context.engine).not.toBeNull();
    expect(context.$store.game.recordFacts).toHaveBeenCalled();
  });

  it("resumes this game's record when another game's record is current", async () => {
    const game = gameStore(
      () => ((initial: unknown) => ({ as: () => initial })) as never,
      null,
    );
    game.startSession({
      gameTypeKey: GAME_TYPE_KEY,
      rulesetVersionKey: RULESET_VERSION_KEY,
      sessionId: "s1",
      templateRef: "tpl-1",
      configSnapshot: { label: "fake", seats: SEATS } as never,
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    game.startSession({
      gameTypeKey: "OTHER_GAME",
      rulesetVersionKey: RULESET_VERSION_KEY,
      sessionId: "s2",
      templateRef: null,
      configSnapshot: { label: "other", seats: SEATS } as never,
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    vi.mocked(fetchActiveSessions).mockResolvedValue([
      { ...ACTIVE_SESSION },
      { ...ACTIVE_SESSION, sessionId: "s2", gameTypeKey: "OTHER_GAME" },
    ]);
    const context = makeContext();
    context.$store.game = game as never;

    await playInit(context, GAME_TYPE_KEY, resumeEngine);

    expect(context.hasActiveSession).toBe(true);
    expect(game.sessionId).toBe("s1");
    expect(game.holds("s2")).toBe(true);
  });

  it("leaves hasActiveSession false when there is no server session for this game", async () => {
    vi.mocked(fetchActiveSessions).mockResolvedValue([]);
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, resumeEngine);
    expect(context.hasActiveSession).toBe(false);
    expect(context.engine).toBeNull();
  });

  it("shows no session for a session held elsewhere, never abandoning it", async () => {
    vi.mocked(fetchActiveSessions).mockResolvedValue([
      { ...ACTIVE_SESSION, sessionId: "other-device" },
    ]);
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, resumeEngine);
    expect(completeSession).not.toHaveBeenCalled();
    expect(context.$store.game.reset).not.toHaveBeenCalled();
    expect(context.reconciliationFailed).toBe(false);
    expect(context.hasActiveSession).toBe(false);
    expect(context.engine).toBeNull();
  });

  it("shows this device's own game while the server is still asked", async () => {
    let answer!: (sessions: (typeof ACTIVE_SESSION)[]) => void;
    vi.mocked(fetchActiveSessions).mockReturnValue(
      new Promise((resolve) => (answer = resolve)) as never,
    );
    const context = makeContext();
    const done = playInit(context, GAME_TYPE_KEY, resumeEngine);
    expect(context.loadingReconciliation).toBe(true);
    expect(context.hasActiveSession).toBe(true);
    expect(context.engine).not.toBeNull();
    expect(context.$store.game.recordFacts).not.toHaveBeenCalled();

    answer([]);
    await done;
    expect(context.loadingReconciliation).toBe(false);
    expect(context.hasActiveSession).toBe(false);
    expect(context.engine).toBeNull();
  });

  it("previews nothing for a game that is already complete", async () => {
    vi.mocked(fetchActiveSessions).mockReturnValue(new Promise(() => {}));
    const context = makeContext();
    void playInit(context, GAME_TYPE_KEY, (game) => {
      const engine = resumeEngine(game as never)!;
      vi.spyOn(engine, "isComplete").mockReturnValue(true);
      return engine;
    });
    expect(context.hasActiveSession).toBe(false);
    expect(context.engine).toBeNull();
  });

  it("takes the preview away when the server cannot be asked", async () => {
    vi.mocked(fetchActiveSessions).mockRejectedValue(new Error("offline"));
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, resumeEngine);
    expect(context.reconciliationFailed).toBe(true);
    expect(context.hasActiveSession).toBe(false);
    expect(context.engine).toBeNull();
  });

  it("asks the server even when the stored record cannot be read", async () => {
    vi.mocked(fetchActiveSessions).mockResolvedValue([]);
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, () => {
      throw new Error("corrupt");
    });
    expect(context.reconciliationFailed).toBe(false);
    expect(context.hasActiveSession).toBe(false);
  });

  it("uploads immediately when the resumed engine is already complete", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 1 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const context = makeContext({
      $store: {
        ...makeContext().$store,
        game: {
          ...makeContext().$store.game,
          turns: [
            {
              clientKey: "t1",
              stageClientKey: "block-1",
              participantRef: "participant-1",
              sequence: 1,
              completedAt: "2026-08-14T00:00:00.000Z",
              totalScore: 99,
              darts: [],
            },
          ],
        },
      },
    });

    await playInit(context, GAME_TYPE_KEY, resumeEngine);

    expect(context.finished).toBe(true);
    expect(context.completionStatus).toBe("succeeded");
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
  });

  function completeContext(): Ctx {
    const base = makeContext();
    return makeContext({
      $store: {
        ...base.$store,
        game: {
          ...base.$store.game,
          turns: [
            {
              clientKey: "t1",
              stageClientKey: "block-1",
              participantRef: "participant-1",
              sequence: 1,
              completedAt: "2026-08-14T00:00:00.000Z",
              totalScore: 99,
              darts: [],
            },
          ],
        },
      },
    });
  }

  it("runs onResumed after recordFacts and before hasActiveSession is set", async () => {
    const context = makeContext();
    const seen: { recorded: number; active: boolean; label: string }[] = [];

    await playInit(context, GAME_TYPE_KEY, resumeEngine, {
      onResumed: (engine, config) => {
        expect(engine).toBe(context.engine);
        seen.push({
          recorded: vi.mocked(context.$store.game.recordFacts).mock.calls
            .length,
          active: context.hasActiveSession,
          label: config.label,
        });
      },
    });

    expect(seen).toEqual([{ recorded: 1, active: false, label: "fake" }]);
    expect(context.hasActiveSession).toBe(true);
  });

  it("does not run onResumed when there is no matching session", async () => {
    vi.mocked(fetchActiveSessions).mockResolvedValue([]);
    const context = makeContext();
    const onResumed = vi.fn();

    await playInit(context, GAME_TYPE_KEY, resumeEngine, { onResumed });

    expect(onResumed).not.toHaveBeenCalled();
  });

  it("leaves a complete engine un-uploaded under uploadIfComplete: false", async () => {
    const context = completeContext();

    await playInit(context, GAME_TYPE_KEY, resumeEngine, {
      uploadIfComplete: false,
    });

    expect(context.engine!.isComplete()).toBe(true);
    expect(context.hasActiveSession).toBe(true);
    expect(context.finished).toBe(false);
    expect(context.uploadAndCompleteSession).not.toHaveBeenCalled();
    expect(appendBatch).not.toHaveBeenCalled();
  });

  it("still uploads a complete engine when options omit uploadIfComplete", async () => {
    const context = completeContext();

    await playInit(context, GAME_TYPE_KEY, resumeEngine, {
      onResumed: () => {},
    });

    expect(context.finished).toBe(true);
    expect(context.uploadAndCompleteSession).toHaveBeenCalledTimes(1);
  });
});

describe("playRetryReconciliation", () => {
  it("delegates to context.init()", async () => {
    const context = makeContext();
    await playRetryReconciliation(context);
    expect(context.init).toHaveBeenCalledTimes(1);
  });
});

function makeTimerStub(): SegmentTimer {
  return {
    start: vi.fn(),
    stop: vi.fn(),
    unlockAudio: vi.fn(),
  } as unknown as SegmentTimer;
}

describe("playToggleTimerPause", () => {
  it("stops the timer and marks the store paused when running", async () => {
    const timer = makeTimerStub();
    const context = { ...makeContext(), timer };
    await playInit(context, GAME_TYPE_KEY, resumeEngine);

    playToggleTimerPause(context);

    expect(timer.stop).toHaveBeenCalledTimes(1);
    expect(timer.start).not.toHaveBeenCalled();
    expect(context.$store.game.timerPaused).toBe(true);
  });

  it("starts the timer and clears the paused flag when already paused", async () => {
    const timer = makeTimerStub();
    const context = { ...makeContext(), timer };
    await playInit(context, GAME_TYPE_KEY, resumeEngine);
    context.$store.game.timerPaused = true;

    playToggleTimerPause(context);

    expect(timer.start).toHaveBeenCalledTimes(1);
    expect(timer.stop).not.toHaveBeenCalled();
    expect(context.$store.game.timerPaused).toBe(false);
  });

  it("does nothing without a timer", async () => {
    const context = { ...makeContext(), timer: null };
    await playInit(context, GAME_TYPE_KEY, resumeEngine);

    playToggleTimerPause(context);

    expect(context.$store.game.timerPaused).toBeUndefined();
  });

  it("does nothing once the session has finished", async () => {
    const timer = makeTimerStub();
    const context = { ...makeContext(), timer, finished: true };
    await playInit(context, GAME_TYPE_KEY, resumeEngine);

    playToggleTimerPause(context);

    expect(timer.start).not.toHaveBeenCalled();
    expect(timer.stop).not.toHaveBeenCalled();
  });

  /**
   * init()'s own auto-resume of a MINUTES timer has no preceding user
   * gesture (#307) — the pause toggle is a genuine click, so it unlocks
   * audio itself rather than assuming init() already did.
   */
  it("unlocks the timer's audio synchronously", async () => {
    const timer = makeTimerStub();
    const context = { ...makeContext(), timer };
    await playInit(context, GAME_TYPE_KEY, resumeEngine);

    playToggleTimerPause(context);

    expect(timer.unlockAudio).toHaveBeenCalledTimes(1);
  });
});

describe("playCommitDart", () => {
  it("records the observation, mirrors facts, and schedules hiddenTurnKey once the visit resolves", async () => {
    vi.useFakeTimers();
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, resumeEngine);

    await playCommitDart(context, {
      hitTargetNumber: 1,
      hitZoneKey: "DOUBLE",
      locationX: null,
      locationY: null,
    });

    expect(context.$store.game.turns).toHaveLength(1);
    expect(context.error).toBe("");

    vi.advanceTimersByTime(1500);

    expect(context.hiddenTurnKey).toBe("t1");
    vi.useRealTimers();
  });

  it("surfaces the engine's rejection as context.error without mutating facts", async () => {
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, resumeEngine);
    context.engine!.record({
      hitTargetNumber: 99,
      hitZoneKey: "DOUBLE",
      locationX: null,
      locationY: null,
    });

    await playCommitDart(context, {
      hitTargetNumber: 1,
      hitZoneKey: "DOUBLE",
      locationX: null,
      locationY: null,
    });

    expect(context.error).toBe("Session already complete");
    expect(context.$store.game.turns).toHaveLength(0);
  });

  it("triggers completion when the hit finishes the session", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 1 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, resumeEngine);

    await playCommitDart(context, {
      hitTargetNumber: 99,
      hitZoneKey: "DOUBLE",
      locationX: null,
      locationY: null,
    });

    expect(context.finished).toBe(true);
    expect(context.uploadAndCompleteSession).toHaveBeenCalledTimes(1);
  });

  it("ends the session off wouldComplete alone, without reading isComplete", async () => {
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, resumeEngine);
    const isComplete = vi.spyOn(context.engine!, "isComplete");

    await playCommitDart(
      context,
      {
        hitTargetNumber: 1,
        hitZoneKey: "DOUBLE",
        locationX: null,
        locationY: null,
      },
      () => true,
    );

    expect(isComplete).not.toHaveBeenCalled();
    expect(context.finished).toBe(true);
    expect(context.uploadAndCompleteSession).toHaveBeenCalledTimes(1);
  });

  it("does not end the session when wouldComplete is false, even if isComplete reads true", async () => {
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, resumeEngine);

    await playCommitDart(
      context,
      {
        hitTargetNumber: 99,
        hitZoneKey: "DOUBLE",
        locationX: null,
        locationY: null,
      },
      () => false,
    );

    expect(context.engine!.isComplete()).toBe(true);
    expect(context.finished).toBe(false);
    expect(context.uploadAndCompleteSession).not.toHaveBeenCalled();
  });

  it("asks wouldComplete before the dart is recorded", async () => {
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, resumeEngine);
    const turnsSeen: number[] = [];

    await playCommitDart(
      context,
      {
        hitTargetNumber: 1,
        hitZoneKey: "DOUBLE",
        locationX: null,
        locationY: null,
      },
      () => {
        turnsSeen.push(context.engine!.facts().turns.length);
        return false;
      },
    );

    expect(turnsSeen).toEqual([0]);
  });

  it("does nothing when there is no engine", async () => {
    const context = makeContext();
    await playCommitDart(context, {
      hitTargetNumber: 1,
      hitZoneKey: "DOUBLE",
      locationX: null,
      locationY: null,
    });
    expect(context.$store.game.turns).toHaveLength(0);
  });

  it("does nothing while the session is paused", async () => {
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, resumeEngine);
    context.$store.game.timerPaused = true;

    await playCommitDart(context, {
      hitTargetNumber: 1,
      hitZoneKey: "DOUBLE",
      locationX: null,
      locationY: null,
    });

    expect(context.$store.game.turns).toHaveLength(0);
  });
});

describe("armHiddenTimer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  function resolvedTurn(clientKey: string): TurnFact {
    return {
      clientKey,
      stageClientKey: "block-1",
      participantRef: "participant-1",
      sequence: 1,
      completedAt: "2026-08-26T00:00:00.000Z",
      totalScore: 60,
      darts: [],
    };
  }

  function openTurn(clientKey: string): TurnFact {
    return { ...resolvedTurn(clientKey), completedAt: null };
  }

  it("arms a 1500ms timer once the last turn has resolved", () => {
    const context: {
      hiddenTurnKey: string | null;
      hiddenTimer: ReturnType<typeof setTimeout> | null;
    } = { hiddenTurnKey: null, hiddenTimer: null };

    armHiddenTimer(context, [resolvedTurn("t1")]);

    expect(context.hiddenTurnKey).toBeNull();
    expect(context.hiddenTimer).not.toBeNull();

    vi.advanceTimersByTime(1500);

    expect(context.hiddenTurnKey).toBe("t1");
  });

  it("does nothing while the last turn is still open", () => {
    const context: {
      hiddenTurnKey: string | null;
      hiddenTimer: ReturnType<typeof setTimeout> | null;
    } = { hiddenTurnKey: null, hiddenTimer: null };

    armHiddenTimer(context, [openTurn("t1")]);

    expect(context.hiddenTimer).toBeNull();
  });

  it("does nothing when there are no turns", () => {
    const context: {
      hiddenTurnKey: string | null;
      hiddenTimer: ReturnType<typeof setTimeout> | null;
    } = { hiddenTurnKey: null, hiddenTimer: null };

    armHiddenTimer(context, []);

    expect(context.hiddenTimer).toBeNull();
  });

  it("replaces a still-pending timer rather than stacking two", () => {
    const context: {
      hiddenTurnKey: string | null;
      hiddenTimer: ReturnType<typeof setTimeout> | null;
    } = { hiddenTurnKey: null, hiddenTimer: null };

    armHiddenTimer(context, [resolvedTurn("t1")]);
    const firstTimer = context.hiddenTimer;
    armHiddenTimer(context, [resolvedTurn("t1"), resolvedTurn("t2")]);

    expect(context.hiddenTimer).not.toBe(firstTimer);

    vi.advanceTimersByTime(1500);

    expect(context.hiddenTurnKey).toBe("t2");
  });
});

describe("clearHiddenTimer", () => {
  it("cancels a pending timer and clears the key", () => {
    vi.useFakeTimers();
    const context: {
      hiddenTurnKey: string | null;
      hiddenTimer: ReturnType<typeof setTimeout> | null;
    } = { hiddenTurnKey: null, hiddenTimer: null };
    armHiddenTimer(context, [
      {
        clientKey: "t1",
        stageClientKey: "block-1",
        participantRef: "participant-1",
        sequence: 1,
        completedAt: "2026-08-26T00:00:00.000Z",
        totalScore: 60,
        darts: [],
      },
    ]);

    clearHiddenTimer(context);
    vi.advanceTimersByTime(1500);

    expect(context.hiddenTurnKey).toBeNull();
    expect(context.hiddenTimer).toBeNull();
    vi.useRealTimers();
  });

  it("is a no-op when nothing is pending", () => {
    const context: {
      hiddenTurnKey: string | null;
      hiddenTimer: ReturnType<typeof setTimeout> | null;
    } = { hiddenTurnKey: null, hiddenTimer: null };

    expect(() => clearHiddenTimer(context)).not.toThrow();

    expect(context.hiddenTurnKey).toBeNull();
  });

  it("clears an already-set hiddenTurnKey even with no pending timer", () => {
    const context: {
      hiddenTurnKey: string | null;
      hiddenTimer: ReturnType<typeof setTimeout> | null;
    } = { hiddenTurnKey: "t1", hiddenTimer: null };

    clearHiddenTimer(context);

    expect(context.hiddenTurnKey).toBeNull();
  });
});

describe("playUndoVisit", () => {
  it("reverts the last dart and clears hiddenTurnKey", async () => {
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, resumeEngine);
    await playCommitDart(context, {
      hitTargetNumber: 1,
      hitZoneKey: "DOUBLE",
      locationX: null,
      locationY: null,
    });

    playUndoVisit(context);

    expect(context.$store.game.turns).toHaveLength(0);
    expect(context.hiddenTurnKey).toBeNull();
  });

  it("is a no-op once finished", () => {
    const context = makeContext({ finished: true, engine: new FakeEngine() });
    const undoSpy = vi.spyOn(context.engine!, "undo");
    playUndoVisit(context);
    expect(undoSpy).not.toHaveBeenCalled();
  });
});

describe("holdFinishingDart / releaseHeldDart", () => {
  const DART: DartObservation = {
    hitTargetNumber: 1,
    hitZoneKey: "DOUBLE",
    locationX: null,
    locationY: null,
  };

  it("records and mirrors the dart while holding it", async () => {
    const context = Object.assign(makeContext(), {
      pendingDartObservation: null as DartObservation | null,
    });
    await playInit(context, GAME_TYPE_KEY, resumeEngine);

    holdFinishingDart(context, DART);

    expect(context.pendingDartObservation).toEqual(DART);
    expect(context.$store.game.turns).toHaveLength(1);
    expect(context.finished).toBe(false);
  });

  it("release undoes the held dart and clears it", async () => {
    const context = Object.assign(makeContext(), {
      pendingDartObservation: null as DartObservation | null,
    });
    await playInit(context, GAME_TYPE_KEY, resumeEngine);
    holdFinishingDart(context, DART);

    releaseHeldDart(context);

    expect(context.pendingDartObservation).toBeNull();
    expect(context.$store.game.turns).toHaveLength(0);
  });

  it("release is a no-op when no dart is held", () => {
    const context = Object.assign(makeContext({ engine: new FakeEngine() }), {
      pendingDartObservation: null as DartObservation | null,
    });
    const undoSpy = vi.spyOn(context.engine!, "undo");
    releaseHeldDart(context);
    expect(undoSpy).not.toHaveBeenCalled();
  });
});

/**
 * Derives its active seat through the real `activeSeat()` (`PER_SEAT`,
 * exactly like Bob's 27) rather than a hand-rolled alternation, so a test can
 * reproduce "a completed seat hands every remaining turn to the other one"
 * (`08-DartBot.md` §The Play Loop) via the same `isSeatComplete` predicate a
 * real engine passes, instead of reinventing that logic in a fake.
 */
class BotFakeEngine implements GameEngine<DartObservation, MultiSeatState> {
  readonly rulesetVersionKey: RulesetVersionKey = "BOBS27_V1";
  readonly stageOwnership = "PER_SEAT" as const;
  private turns: TurnFact[];

  constructor(
    private readonly seats: readonly SeatFact[],
    private readonly isSeatComplete: (
      seat: SeatFact,
      turnsSoFar: readonly TurnFact[],
    ) => boolean = () => false,
    prior?: EngineFacts,
  ) {
    this.turns = prior ? [...prior.turns] : [];
  }

  private nextSeat(): SeatFact {
    return activeSeat(this.facts(), this.seats, "PER_SEAT", (seat) =>
      this.isSeatComplete(seat, this.turns),
    );
  }

  record(input: DartObservation): MultiSeatState {
    const seat = this.nextSeat();
    this.turns.push({
      clientKey: `t${this.turns.length + 1}`,
      stageClientKey: "block-1",
      participantRef: seat.participantRef,
      sequence: this.turns.length + 1,
      completedAt: "2026-09-01T00:00:00.000Z",
      totalScore: input.hitTargetNumber ?? 0,
      darts: [
        {
          sequence: 1,
          intendedTargetNumber: null,
          intendedZoneKey: null,
          hitTargetNumber: input.hitTargetNumber,
          hitZoneKey: input.hitZoneKey,
          score: input.hitTargetNumber ?? 0,
          locationX: input.locationX,
          locationY: input.locationY,
        },
      ],
    });
    return this.state();
  }

  undo(): boolean {
    if (this.turns.length === 0) return false;
    this.turns.pop();
    return true;
  }

  wouldComplete(): boolean {
    return false;
  }

  isComplete(): boolean {
    return false;
  }

  state(): MultiSeatState {
    return {
      activeParticipantRef: this.nextSeat().participantRef,
      seats: this.seats,
    };
  }

  facts(): EngineFacts {
    return {
      stages: [
        {
          clientKey: "block-1",
          stageTypeKey: "EXERCISE_BLOCK",
          parentClientKey: null,
          sequence: 1,
        },
      ],
      turns: [...this.turns],
    };
  }
}

const HUMAN_REF = "human-1";
const BOT_REF = "bot-1";
const HUMAN_SEAT: SeatFact = {
  participantRef: HUMAN_REF,
  displayName: "Levi",
  sideKey: "A",
  participantTypeKey: "PLAYER",
};
const BOT_SEAT: SeatFact = {
  participantRef: BOT_REF,
  displayName: "DartBot",
  sideKey: "B",
  participantTypeKey: "DARTBOT",
  dartbot: { level: 8, seed: 1, levelSource: "MANUAL" },
};
const TWO_BOT_SEATS: SeatFact[] = [HUMAN_SEAT, BOT_SEAT];

function dartAt(target: number): DartObservation {
  return {
    hitTargetNumber: target,
    hitZoneKey: "SINGLE",
    locationX: 0,
    locationY: -102,
  };
}

type BotCtx = PlayLifecycleContext<
  { seats: readonly SeatFact[] },
  BotFakeEngine,
  unknown
> & { botThrowing: boolean; botFlight: BotFlight | null };

function makeBotContext(
  engine: BotFakeEngine,
  seats: readonly SeatFact[],
): BotCtx {
  return {
    loading: false,
    error: "",
    finished: false,
    hasActiveSession: true,
    loadingReconciliation: false,
    reconciliationFailed: false,
    completionStatus: "pending",
    completionError: "",
    playAgainError: "",
    playAgainLoading: false,
    resultsSnapshot: null,
    hiddenTurnKey: null,
    hiddenTimer: null,
    botThrowing: false,
    botFlight: null,
    engine,
    $store: {
      game: {
        ...singleSlotRecords(),
        rulesetVersionKey: "BOBS27_V1",
        sessionId: "s1",
        templateRef: "tpl-1",
        configSnapshot: { seats },
        seats,
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
        stages: engine.facts().stages,
        turns: engine.facts().turns,
        idempotencyKey: null,
        loading: false,
        recordFacts: vi.fn(function (
          this: BotCtx["$store"]["game"],
          facts: EngineFacts,
        ) {
          this.stages = [...facts.stages];
          this.turns = [...facts.turns];
        }),
        setSessionModes: vi.fn(),
        reset: vi.fn(),
      },
      settings: {
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
      },
    },
    init: vi.fn(async () => {}),
    uploadAndCompleteSession: vi.fn(async () => {}),
  };
}

describe("undoToActiveSeat", () => {
  it("pops exactly one turn in a solo session, matching playUndoVisit exactly", () => {
    const engine = new BotFakeEngine([HUMAN_SEAT]);
    engine.record(dartAt(20));
    engine.record(dartAt(20));
    const context = makeBotContext(engine, [HUMAN_SEAT]);

    undoToActiveSeat(context, HUMAN_REF);

    expect(engine.facts().turns).toHaveLength(1);
  });

  it("pops until the human's own seat is active again, skipping the bot's turn", () => {
    const engine = new BotFakeEngine(TWO_BOT_SEATS);
    engine.record(dartAt(20)); // human
    engine.record(dartAt(19)); // bot
    const context = makeBotContext(engine, TWO_BOT_SEATS);

    undoToActiveSeat(context, HUMAN_REF);

    expect(engine.facts().turns).toHaveLength(0);
    expect(engine.state().activeParticipantRef).toBe(HUMAN_REF);
  });

  it("pops through consecutive bot turns to reach the human's seat", () => {
    // Once the human's own turn is in the log, treat their seat as "done" —
    // the same shape a real score-compare `isSeatComplete` predicate has —
    // so `activeSeat()`'s PER_SEAT branch hands every turn after to the bot,
    // reproducing "the bot can hold consecutive turns" (`08-DartBot.md`
    // §The Play Loop) without needing a real ruleset's full budget logic.
    const humanHasThrown = (seat: SeatFact, turnsSoFar: readonly TurnFact[]) =>
      seat.participantRef === HUMAN_REF &&
      turnsSoFar.some((turn) => turn.participantRef === HUMAN_REF);
    const engine = new BotFakeEngine(TWO_BOT_SEATS, humanHasThrown);
    engine.record(dartAt(20)); // human's only turn
    engine.record(dartAt(19)); // human's seat now reads complete; bot holds every turn after
    engine.record(dartAt(18)); // bot again — a genuine consecutive bot turn

    const context = makeBotContext(engine, TWO_BOT_SEATS);
    undoToActiveSeat(context, HUMAN_REF);

    // Three pops happen (the mandatory first, then two more): the loop does
    // not stop at the first seat that merely isn't the bot's — with this
    // predicate, that's every state while the human's own turn is still in
    // the log — so it keeps going until the human is genuinely active,
    // which here only happens once their own turn is gone too.
    expect(engine.facts().turns).toHaveLength(0);
    expect(engine.state().activeParticipantRef).toBe(HUMAN_REF);
  });

  it("undoing into an empty log leaves the seat the fact log implies, even when that is the human's", () => {
    const engine = new BotFakeEngine(TWO_BOT_SEATS);
    engine.record(dartAt(20)); // human opened the leg
    const context = makeBotContext(engine, TWO_BOT_SEATS);

    undoToActiveSeat(context, HUMAN_REF);

    expect(engine.facts().turns).toHaveLength(0);
    expect(engine.state().activeParticipantRef).toBe(HUMAN_REF);
  });

  it("does nothing once the session is finished", () => {
    const engine = new BotFakeEngine(TWO_BOT_SEATS);
    engine.record(dartAt(20));
    const context = makeBotContext(engine, TWO_BOT_SEATS);
    context.finished = true;

    undoToActiveSeat(context, HUMAN_REF);

    expect(engine.facts().turns).toHaveLength(1);
  });

  it("clears the hidden-turn timer and mirrors facts into the store, like playUndoVisit", () => {
    const engine = new BotFakeEngine(TWO_BOT_SEATS);
    engine.record(dartAt(20));
    engine.record(dartAt(19));
    const context = makeBotContext(engine, TWO_BOT_SEATS);
    context.hiddenTurnKey = "t2";

    undoToActiveSeat(context, HUMAN_REF);

    expect(context.hiddenTurnKey).toBeNull();
    expect(context.$store.game.recordFacts).toHaveBeenCalledWith(
      engine.facts(),
    );
  });
});

describe("isInputBlocked", () => {
  it("is false when nothing blocks input", () => {
    const context = makeBotContext(new BotFakeEngine([HUMAN_SEAT]), [
      HUMAN_SEAT,
    ]);
    expect(isInputBlocked(context, false, false)).toBe(false);
  });

  it("is true once finished", () => {
    const context = makeBotContext(new BotFakeEngine([HUMAN_SEAT]), [
      HUMAN_SEAT,
    ]);
    context.finished = true;
    expect(isInputBlocked(context)).toBe(true);
  });

  it("is true while the timer is paused", () => {
    const context = makeBotContext(new BotFakeEngine([HUMAN_SEAT]), [
      HUMAN_SEAT,
    ]);
    context.$store.game.timerPaused = true;
    expect(isInputBlocked(context)).toBe(true);
  });

  it("is true when any confirm flag is set", () => {
    const context = makeBotContext(new BotFakeEngine([HUMAN_SEAT]), [
      HUMAN_SEAT,
    ]);
    expect(isInputBlocked(context, false, true)).toBe(true);
    expect(isInputBlocked(context, true, false)).toBe(true);
  });
});

type UndoCtx = BotCtx & {
  scoreInput: { clear: Mock<() => void> };
  maybeRunBotVisit: Mock<() => Promise<void>>;
};

function makeUndoContext(
  engine: BotFakeEngine,
  seats: readonly SeatFact[],
): UndoCtx {
  return {
    ...makeBotContext(engine, seats),
    scoreInput: { clear: vi.fn() },
    maybeRunBotVisit: vi.fn(async () => {}),
  };
}

describe("undoPastBot", () => {
  it("with a bot seated, pops back to the human's turn and reports it handled", () => {
    const engine = new BotFakeEngine(TWO_BOT_SEATS);
    engine.record(dartAt(20));
    engine.record(dartAt(19));
    const context = makeBotContext(engine, TWO_BOT_SEATS);

    expect(undoPastBot(context)).toBe(true);
    expect(engine.facts().turns).toHaveLength(0);
    expect(context.$store.game.turns).toHaveLength(0);
  });

  it("targets the PLAYER seat, not the first seat, when the bot is listed first", () => {
    const seats = [BOT_SEAT, HUMAN_SEAT];
    const engine = new BotFakeEngine(seats);
    engine.record(dartAt(20));
    engine.record(dartAt(19));
    const context = makeBotContext(engine, seats);

    expect(undoPastBot(context)).toBe(true);
    expect(engine.facts().turns).toHaveLength(1);
    expect(engine.state().activeParticipantRef).toBe(HUMAN_REF);
  });

  it("without a bot, does nothing and reports it unhandled", () => {
    const engine = new BotFakeEngine([HUMAN_SEAT]);
    engine.record(dartAt(20));
    const context = makeBotContext(engine, [HUMAN_SEAT]);

    expect(undoPastBot(context)).toBe(false);
    expect(engine.facts().turns).toHaveLength(1);
  });
});

describe("undoBotAwareVisit", () => {
  it("in a bot session, rewinds to the human's seat across the bot's turn", () => {
    const engine = new BotFakeEngine(TWO_BOT_SEATS);
    engine.record(dartAt(20));
    engine.record(dartAt(19));
    const context = makeUndoContext(engine, TWO_BOT_SEATS);

    undoBotAwareVisit(context);

    expect(engine.facts().turns).toHaveLength(0);
    expect(engine.state().activeParticipantRef).toBe(HUMAN_REF);
  });

  it("with no bot, pops one visit and mirrors facts into the store", () => {
    const engine = new BotFakeEngine([HUMAN_SEAT]);
    engine.record(dartAt(20));
    engine.record(dartAt(19));
    const context = makeUndoContext(engine, [HUMAN_SEAT]);
    context.hiddenTurnKey = "t2";

    undoBotAwareVisit(context);

    expect(engine.facts().turns).toHaveLength(1);
    expect(context.hiddenTurnKey).toBeNull();
    expect(context.$store.game.recordFacts).toHaveBeenCalledWith(
      engine.facts(),
    );
  });

  it("clears score input and error, then hands back to the bot loop", () => {
    const engine = new BotFakeEngine([HUMAN_SEAT]);
    engine.record(dartAt(20));
    const context = makeUndoContext(engine, [HUMAN_SEAT]);
    context.error = "stale";

    undoBotAwareVisit(context);

    expect(context.scoreInput.clear).toHaveBeenCalledOnce();
    expect(context.error).toBe("");
    expect(context.maybeRunBotVisit).toHaveBeenCalledOnce();
  });

  it("with no bot, stops on a failed engine.undo() without touching input, error or the bot loop", () => {
    const engine = new BotFakeEngine([HUMAN_SEAT]);
    const context = makeUndoContext(engine, [HUMAN_SEAT]);
    context.error = "stale";

    undoBotAwareVisit(context);

    expect(context.$store.game.recordFacts).not.toHaveBeenCalled();
    expect(context.scoreInput.clear).not.toHaveBeenCalled();
    expect(context.error).toBe("stale");
    expect(context.maybeRunBotVisit).not.toHaveBeenCalled();
  });

  it("does nothing without an engine", () => {
    const context = makeUndoContext(new BotFakeEngine([HUMAN_SEAT]), [
      HUMAN_SEAT,
    ]);
    context.engine = null;

    undoBotAwareVisit(context);

    expect(context.scoreInput.clear).not.toHaveBeenCalled();
    expect(context.maybeRunBotVisit).not.toHaveBeenCalled();
  });
});

function stubThrower(
  targets: readonly number[],
  pacing: BotPacing = { preThrowMs: 10, postThrowMs: 5 },
): BotDartThrower {
  let i = 0;
  return () => ({ observation: dartAt(targets[i++]!), pacing });
}

describe("playRunBotVisualBoardVisit", () => {
  it("throws darts for the bot until the active seat is no longer the bot's", async () => {
    const engine = new BotFakeEngine(TWO_BOT_SEATS);
    engine.record(dartAt(20)); // human's visit ends; bot is now active
    const context = makeBotContext(engine, TWO_BOT_SEATS);
    const wait = vi.fn().mockResolvedValue(undefined);

    await playRunBotVisualBoardVisit(
      context,
      BOT_REF,
      stubThrower([19, 18, 17]),
      wait,
    );

    // Plain PER_SEAT alternation over 2 seats: the bot's own visit here is
    // exactly one dart before the active seat flips back to the human.
    expect(engine.facts().turns).toHaveLength(2);
    expect(engine.facts().turns[1]!.participantRef).toBe(BOT_REF);
    expect(context.botThrowing).toBe(false);
  });

  it("splits preThrowMs into aim, fly and hit beats, then waits postThrowMs", async () => {
    const engine = new BotFakeEngine(TWO_BOT_SEATS);
    engine.record(dartAt(20));
    const context = makeBotContext(engine, TWO_BOT_SEATS);
    const calls: number[] = [];
    const wait = vi.fn().mockImplementation(async (ms: number) => {
      calls.push(ms);
    });

    await playRunBotVisualBoardVisit(
      context,
      BOT_REF,
      stubThrower([19], { preThrowMs: 900, postThrowMs: 250 }),
      wait,
    );

    expect(calls).toEqual([590, 240, 70, 250]);
  });

  it("sets aim, fly, hit, land per dart then clears", async () => {
    const engine = new BotFakeEngine(TWO_BOT_SEATS);
    engine.record(dartAt(20));
    const context = makeBotContext(engine, TWO_BOT_SEATS);
    const seen: (string | undefined)[] = [];
    const landed: string[][] = [];
    const wait = vi.fn().mockImplementation(async () => {
      seen.push(context.botFlight?.phase);
      landed.push(context.botFlight?.landed.map((d) => d.label) ?? []);
    });

    await playRunBotVisualBoardVisit(context, BOT_REF, stubThrower([19]), wait);

    expect(seen).toEqual(["aim", "fly", "hit", "land"]);
    expect(landed).toEqual([[], [], [], ["S19"]]);
    expect(context.botFlight).toBeNull();
  });

  it("aims the flight at the dart's landing point", async () => {
    const engine = new BotFakeEngine(TWO_BOT_SEATS);
    engine.record(dartAt(20));
    const context = makeBotContext(engine, TWO_BOT_SEATS);
    let flight: BotFlight | null = null;
    const wait = vi.fn().mockImplementation(async () => {
      flight ??= context.botFlight && { ...context.botFlight };
    });

    await playRunBotVisualBoardVisit(context, BOT_REF, stubThrower([19]), wait);

    expect(flight).toMatchObject({
      dartIndex: 0,
      leftPercent: 50,
      topPercent: ((-102 + 220) / 440) * 100,
    });
  });

  it("clears flight when the active seat moves away", async () => {
    const engine = new BotFakeEngine(TWO_BOT_SEATS);
    engine.record(dartAt(20));
    const context = makeBotContext(engine, TWO_BOT_SEATS);
    const wait = vi.fn().mockImplementation(async () => {
      undoToActiveSeat(context, HUMAN_REF);
    });

    await playRunBotVisualBoardVisit(context, BOT_REF, stubThrower([19]), wait);

    expect(engine.facts().turns).toHaveLength(0);
    expect(context.botFlight).toBeNull();
  });

  it("does nothing when it is not the bot's turn", async () => {
    const engine = new BotFakeEngine(TWO_BOT_SEATS);
    // No turns yet: seat 0 (human) is active.
    const context = makeBotContext(engine, TWO_BOT_SEATS);
    const wait = vi.fn().mockResolvedValue(undefined);

    await playRunBotVisualBoardVisit(context, BOT_REF, stubThrower([19]), wait);

    expect(engine.facts().turns).toHaveLength(0);
    expect(wait).not.toHaveBeenCalled();
  });

  it("re-entrancy guard 1: a second concurrent call is a no-op while one is already running", async () => {
    const engine = new BotFakeEngine(TWO_BOT_SEATS);
    engine.record(dartAt(20));
    const context = makeBotContext(engine, TWO_BOT_SEATS);
    context.botThrowing = true; // simulates a visit already in flight
    const wait = vi.fn().mockResolvedValue(undefined);

    await playRunBotVisualBoardVisit(context, BOT_REF, stubThrower([19]), wait);

    expect(engine.facts().turns).toHaveLength(1);
    expect(wait).not.toHaveBeenCalled();
  });

  it("re-entrancy guard 2: aborts without recording if the active seat changed during the pre-throw delay", async () => {
    const engine = new BotFakeEngine(TWO_BOT_SEATS);
    engine.record(dartAt(20));
    const context = makeBotContext(engine, TWO_BOT_SEATS);
    const wait = vi.fn().mockImplementation(async () => {
      // Simulates the user pressing undo while the bot is "thinking".
      undoToActiveSeat(context, HUMAN_REF);
    });

    await playRunBotVisualBoardVisit(context, BOT_REF, stubThrower([19]), wait);

    expect(engine.facts().turns).toHaveLength(0);
    expect(context.botThrowing).toBe(false);
  });

  it("two trigger fires for one turn append exactly one turn (guard 1 makes the second a no-op)", async () => {
    const engine = new BotFakeEngine(TWO_BOT_SEATS);
    engine.record(dartAt(20));
    const context = makeBotContext(engine, TWO_BOT_SEATS);
    const wait = vi.fn().mockResolvedValue(undefined);
    const thrower = stubThrower([19]);

    await Promise.all([
      playRunBotVisualBoardVisit(context, BOT_REF, thrower, wait),
      playRunBotVisualBoardVisit(context, BOT_REF, thrower, wait),
    ]);

    expect(engine.facts().turns).toHaveLength(2);
  });

  it("does nothing while the session is paused", async () => {
    const engine = new BotFakeEngine(TWO_BOT_SEATS);
    engine.record(dartAt(20));
    const context = makeBotContext(engine, TWO_BOT_SEATS);
    context.$store.game.timerPaused = true;
    const wait = vi.fn().mockResolvedValue(undefined);

    await playRunBotVisualBoardVisit(context, BOT_REF, stubThrower([19]), wait);

    expect(engine.facts().turns).toHaveLength(1);
    expect(wait).not.toHaveBeenCalled();
  });

  it("forwards wouldComplete so the bot's completing dart ends the session", async () => {
    const engine = new BotFakeEngine(TWO_BOT_SEATS);
    engine.record(dartAt(20));
    const context = makeBotContext(engine, TWO_BOT_SEATS);
    const wait = vi.fn().mockResolvedValue(undefined);

    await playRunBotVisualBoardVisit(
      context,
      BOT_REF,
      stubThrower([19]),
      wait,
      () => true,
    );

    expect(context.finished).toBe(true);
    expect(context.uploadAndCompleteSession).toHaveBeenCalledTimes(1);
  });

  it("stops throwing mid-visit once the session is paused during the pre-throw delay", async () => {
    const engine = new BotFakeEngine(TWO_BOT_SEATS);
    engine.record(dartAt(20));
    const context = makeBotContext(engine, TWO_BOT_SEATS);
    const wait = vi.fn().mockImplementation(async () => {
      context.$store.game.timerPaused = true;
    });

    await playRunBotVisualBoardVisit(context, BOT_REF, stubThrower([19]), wait);

    expect(engine.facts().turns).toHaveLength(1);
    expect(context.botThrowing).toBe(false);
  });
});

const QUICK_SCORE_SEATS = [
  {
    participantRef: HUMAN_REF,
    displayName: "Levi",
    sideKey: "A",
    participantTypeKey: "PLAYER" as const,
  },
  {
    participantRef: BOT_REF,
    displayName: "DartBot",
    sideKey: "B",
    participantTypeKey: "DARTBOT" as const,
    dartbot: { level: 8, seed: 1, levelSource: "MANUAL" as const },
  },
];

const SCORE_TRAINING_CONFIG = {
  durationType: "ROUNDS" as const,
  durationValue: 5,
  maxDartsPerTurn: 3,
  maxVisitScore: 180,
  seats: QUICK_SCORE_SEATS,
};

const TREBLE_TWENTY: DartObservation = {
  hitTargetNumber: 20,
  hitZoneKey: "TREBLE",
  locationX: 0,
  locationY: -102,
};

const MISS_DART: DartObservation = {
  hitTargetNumber: null,
  hitZoneKey: "MISS",
  locationX: 0,
  locationY: -180,
};

type BustableState = { tally: number };

/**
 * A GameEngine whose visit can close on its second dart — like a 501 bust or
 * a non-final-leg checkout — so playFoldBotQuickScoreVisit's early-stop fix
 * (F55) has a case to prove itself against. Score Training's engine, used by
 * this suite's other playFoldBotQuickScoreVisit tests, always takes exactly
 * 3 darts per visit and cannot exercise this path.
 */
class BustableVisitEngine implements GameEngine<
  DartObservation,
  BustableState
> {
  readonly rulesetVersionKey: RulesetVersionKey = "501_V1";
  readonly stageOwnership = "PER_SEAT" as const;
  private turns: TurnFact[];

  constructor(prior?: EngineFacts) {
    this.turns = prior ? [...prior.turns] : [];
  }

  record(input: DartObservation): BustableState {
    const open = this.turns.at(-1);
    const isNewVisit = !open || open.completedAt !== null;
    const darts = isNewVisit ? [] : [...open!.darts];
    darts.push({
      sequence: darts.length + 1,
      intendedTargetNumber: 20,
      intendedZoneKey: "TREBLE",
      hitTargetNumber: input.hitTargetNumber,
      hitZoneKey: input.hitZoneKey,
      score: input.hitTargetNumber === null ? 0 : 60,
      locationX: null,
      locationY: null,
    });
    const busts = input.hitTargetNumber === null;
    const turn: TurnFact = {
      clientKey: isNewVisit ? `t${this.turns.length + 1}` : open!.clientKey,
      stageClientKey: "leg-1",
      participantRef: "bot-1",
      sequence: isNewVisit ? this.turns.length + 1 : open!.sequence,
      completedAt:
        busts || darts.length === 3 ? "2026-09-02T00:00:00.000Z" : null,
      totalScore: darts.reduce((sum, d) => sum + d.score, 0),
      darts,
    };
    if (isNewVisit) {
      this.turns.push(turn);
    } else {
      this.turns[this.turns.length - 1] = turn;
    }
    return this.state();
  }

  undo(): boolean {
    if (this.turns.length === 0) return false;
    this.turns.pop();
    return true;
  }

  wouldComplete(): boolean {
    return false;
  }

  isComplete(): boolean {
    return false;
  }

  state(): BustableState {
    return { tally: this.turns.length };
  }

  facts(): EngineFacts {
    return {
      stages: [
        {
          clientKey: "leg-1",
          stageTypeKey: "EXERCISE_BLOCK",
          parentClientKey: null,
          sequence: 1,
        },
      ],
      turns: [...this.turns],
    };
  }
}

const bustableEngineFactory: GameEngineFactory<
  Record<string, never>,
  DartObservation,
  BustableState
> = {
  rulesetVersionKey: "501_V1",
  stageOwnership: "PER_SEAT",
  create(_config, prior) {
    return new BustableVisitEngine(prior);
  },
};

describe("playFoldBotQuickScoreVisit", () => {
  it("folds three simulated darts into one visit total without touching the real engine", () => {
    const real = scoreTrainingEngineFactory.create(SCORE_TRAINING_CONFIG);
    real.record(20); // human's visit; bot is active next

    const fold = playFoldBotQuickScoreVisit(
      scoreTrainingEngineFactory,
      SCORE_TRAINING_CONFIG,
      real.facts(),
      () => TREBLE_TWENTY,
      3,
    );

    expect(fold).toMatchObject({ totalScore: 180, dartsThrown: 3 });
    expect(real.facts().turns).toHaveLength(1);
  });

  it("returns the scratch darts it threw, for the board to replay", () => {
    const real = scoreTrainingEngineFactory.create(SCORE_TRAINING_CONFIG);
    real.record(20);
    const darts = [TREBLE_TWENTY, TREBLE_TWENTY, MISS_DART];
    let i = 0;

    const fold = playFoldBotQuickScoreVisit(
      scoreTrainingEngineFactory,
      SCORE_TRAINING_CONFIG,
      real.facts(),
      () => darts[i++]!,
      3,
    );

    expect(fold.darts).toEqual(darts);
  });

  it("recording the folded total on the real engine writes one turn with darts: []", () => {
    const real = scoreTrainingEngineFactory.create(SCORE_TRAINING_CONFIG);
    real.record(20);

    const darts = [TREBLE_TWENTY, TREBLE_TWENTY, MISS_DART];
    let i = 0;
    const fold = playFoldBotQuickScoreVisit(
      scoreTrainingEngineFactory,
      SCORE_TRAINING_CONFIG,
      real.facts(),
      () => darts[i++]!,
      3,
    );
    real.record(fold.totalScore);

    const botTurn = real.facts().turns.at(-1)!;
    expect(botTurn.participantRef).toBe(BOT_REF);
    expect(botTurn.darts).toEqual([]);
    expect(botTurn.totalScore).toBe(120);
  });

  it("stops early once the scratch engine reports the visit complete", () => {
    const real = scoreTrainingEngineFactory.create(SCORE_TRAINING_CONFIG);
    real.record(20);
    let calls = 0;

    playFoldBotQuickScoreVisit(
      scoreTrainingEngineFactory,
      SCORE_TRAINING_CONFIG,
      real.facts(),
      () => {
        calls++;
        return TREBLE_TWENTY;
      },
      3,
    );

    // Score Training's own visit always takes exactly DARTS_PER_VISIT (3);
    // this proves the loop asks for no more than that.
    expect(calls).toBe(3);
  });

  it("passes the scratch engine's own live state to throwDart before every dart", () => {
    const real = scoreTrainingEngineFactory.create(SCORE_TRAINING_CONFIG);
    real.record(20); // human's visit; bot is active next

    const seenScores: number[] = [];
    playFoldBotQuickScoreVisit(
      scoreTrainingEngineFactory,
      SCORE_TRAINING_CONFIG,
      real.facts(),
      (state) => {
        seenScores.push(
          state.seats.find((s) => s.participantRef === BOT_REF)!.totalScore,
        );
        return TREBLE_TWENTY;
      },
      3,
    );

    // Score Training's own seat total climbs by 60 (treble 20) after each of
    // the first two darts, proving the third call saw the second dart's effect.
    expect(seenScores).toEqual([0, 60, 120]);
  });

  it("stops recording once the visit it just recorded into closes, even though the match itself is not complete (F55)", () => {
    let calls = 0;
    const darts = [TREBLE_TWENTY, MISS_DART, TREBLE_TWENTY];

    const fold = playFoldBotQuickScoreVisit(
      bustableEngineFactory,
      {},
      { stages: [], turns: [] },
      () => darts[calls++]!,
      3,
    );

    expect(calls).toBe(2);
    expect(fold).toMatchObject({ totalScore: 60, dartsThrown: 2 });
  });
});

describe("playUploadAndCompleteSession", () => {
  it("calls buildResultsSnapshot with the engine's final state and stores the result", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 1, darts: 1 },
    });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, resumeEngine);
    context.engine!.record({
      hitTargetNumber: 99,
      hitZoneKey: "DOUBLE",
      locationX: null,
      locationY: null,
    });

    const buildResultsSnapshot = vi.fn((state: FakeState) => ({
      tally: state.tally * 10,
    }));
    await playUploadAndCompleteSession(context, buildResultsSnapshot);

    expect(buildResultsSnapshot).toHaveBeenCalledWith({ tally: 1 });
    expect(context.resultsSnapshot).toEqual({ tally: 10 });
    expect(context.completionStatus).toBe("succeeded");
  });

  it("marks completionStatus failed on a real upload error", async () => {
    vi.mocked(appendBatch).mockRejectedValue(new Error("network down"));
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, resumeEngine);

    await playUploadAndCompleteSession(context, (state) => ({
      tally: state.tally,
    }));

    expect(context.completionStatus).toBe("failed");
    expect(context.completionError).toBe(
      "Could not save your game. Check your connection and retry.",
    );
  });

  it("names the server's error code and request ref when the upload is refused", async () => {
    vi.mocked(appendBatch).mockRejectedValue(
      new SessionApiError(
        "UNAUTHORIZED",
        "Authentication required",
        "7f3a91c2-0000-4000-8000-000000000000",
      ),
    );
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, resumeEngine);

    await playUploadAndCompleteSession(context, (state) => ({
      tally: state.tally,
    }));

    expect(context.completionStatus).toBe("failed");
    expect(context.completionError).toBe(
      "Could not save your game (UNAUTHORIZED, ref 7f3a91c2). Check your connection and retry.",
    );
  });

  it("names the error code without a ref when the request never reached the server", async () => {
    vi.mocked(appendBatch).mockRejectedValue(
      new SessionApiError("SERVICE_UNAVAILABLE", "Service unavailable", ""),
    );
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, resumeEngine);

    await playUploadAndCompleteSession(context, (state) => ({
      tally: state.tally,
    }));

    expect(context.completionError).toBe(
      "Could not save your game (SERVICE_UNAVAILABLE). Check your connection and retry.",
    );
  });

  it("adds the auth library's own message when getting a login token fails", async () => {
    vi.mocked(appendBatch).mockRejectedValue(
      Object.assign(new Error("HTTP 502 Bad Gateway"), {
        code: "unexpected_failure",
        status: 502,
      }),
    );
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, resumeEngine);

    await playUploadAndCompleteSession(context, (state) => ({
      tally: state.tally,
    }));

    expect(context.completionError).toBe(
      "Could not save your game (unexpected_failure: HTTP 502 Bad Gateway). Check your connection and retry.",
    );
  });

  it("treats SESSION_ALREADY_COMPLETED as success", async () => {
    vi.mocked(appendBatch).mockResolvedValue({
      created: { stages: 1, turns: 0, darts: 0 },
    });
    vi.mocked(completeSession).mockRejectedValue({
      code: "SESSION_ALREADY_COMPLETED",
    });
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, resumeEngine);

    await playUploadAndCompleteSession(context, (state) => ({
      tally: state.tally,
    }));

    expect(context.completionStatus).toBe("succeeded");
  });
});

describe("playBack", () => {
  it("resets the store and navigates to /games", async () => {
    const locationSpy = { href: "" };
    vi.stubGlobal("location", locationSpy);
    const context = makeContext();

    await playBack(context);

    expect(context.$store.game.reset).toHaveBeenCalled();
    expect(locationSpy.href).toBe("/games");
  });
});

describe("playAbandonAndExit", () => {
  it("with turns: appends the batch, then completes ABANDONED, resets, navigates", async () => {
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
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, resumeEngine);
    await playCommitDart(context, {
      hitTargetNumber: 1,
      hitZoneKey: "DOUBLE",
      locationX: null,
      locationY: null,
    });

    await playAbandonAndExit(context);

    expect(appendBatch).toHaveBeenCalledTimes(1);
    expect(completeSession).toHaveBeenCalledWith("s1", "ABANDONED");
    expect(context.$store.game.reset).toHaveBeenCalled();
    expect(locationSpy.href).toBe("/games");
  });

  it("with zero turns: skips the batch call entirely", async () => {
    vi.stubGlobal("location", { href: "" });
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "ABANDONED",
      completedAt: "now",
    });
    const context = makeContext();

    await playAbandonAndExit(context);

    expect(appendBatch).not.toHaveBeenCalled();
    expect(completeSession).toHaveBeenCalledWith("s1", "ABANDONED");
  });

  it("redirects to a caller-supplied path instead of the /games default", async () => {
    const locationSpy = { href: "" };
    vi.stubGlobal("location", locationSpy);
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "ABANDONED",
      completedAt: "now",
    });
    const context = makeContext();

    await playAbandonAndExit(context, undefined, "/training");

    expect(locationSpy.href).toBe("/training");
  });

  it("awaits an async onAbandoned callback before resetting the store and redirecting", async () => {
    const locationSpy = { href: "" };
    vi.stubGlobal("location", locationSpy);
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "ABANDONED",
      completedAt: "now",
    });
    const context = makeContext();
    let resolved = false;
    const onAbandoned = vi.fn(async () => {
      await Promise.resolve();
      resolved = true;
    });

    await playAbandonAndExit(context, onAbandoned);

    expect(onAbandoned).toHaveBeenCalledTimes(1);
    expect(resolved).toBe(true);
    expect(context.$store.game.reset).toHaveBeenCalled();
    expect(locationSpy.href).toBe("/games");
  });
});

describe("runPlayAgain", () => {
  it("starts a fresh session, narrows the engine via the supplied guard, and resets play state", async () => {
    const context = makeContext({
      finished: true,
      completionStatus: "succeeded",
    });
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

    await runPlayAgain(context, GAME_TYPE_KEY, RULESET_VERSION_KEY, (engine) =>
      engine instanceof FakeEngine ? engine : null,
    );

    expect(createSession).toHaveBeenCalledWith({
      gameTypeKey: GAME_TYPE_KEY,
      rulesetVersionKey: RULESET_VERSION_KEY,
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
      config: { source: "template", templateRef: "tpl-1" },
    });
    expect(context.$store.game.sessionId).toBe("new-session");
    expect(context.finished).toBe(false);
    expect(context.completionStatus).toBe("pending");
    expect(context.resultsSnapshot).toBeNull();
    expect(context.engine).toBeInstanceOf(FakeEngine);
  });

  it("plays in the overrides' mode pair instead of the settings' one", async () => {
    const context = makeContext({ finished: true });
    vi.mocked(createSession).mockResolvedValue({
      sessionId: "new-session",
      participants: [],
    } as any);

    await runPlayAgain(
      context,
      GAME_TYPE_KEY,
      RULESET_VERSION_KEY,
      (engine) => (engine instanceof FakeEngine ? engine : null),
      (config) => ({
        snapshot: config,
        wire: {},
        modePair: {
          captureModeKey: "ANALYTICS",
          inputModeKey: "VISUAL_BOARD",
        },
      }),
    );

    expect(createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        captureModeKey: "ANALYTICS",
        inputModeKey: "VISUAL_BOARD",
      }),
    );
    expect(context.$store.game.setSessionModes).toHaveBeenCalledWith({
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    });
  });

  it("surfaces an error and leaves state untouched when session creation fails", async () => {
    const context = makeContext({
      finished: true,
      completionStatus: "succeeded",
    });
    vi.mocked(createSession).mockRejectedValue(new Error("boom"));

    await runPlayAgain(context, GAME_TYPE_KEY, RULESET_VERSION_KEY, (engine) =>
      engine instanceof FakeEngine ? engine : null,
    );

    expect(context.playAgainError).toBe(
      "Could not start a new session. Try again.",
    );
    expect(context.finished).toBe(true);
    expect(context.completionStatus).toBe("succeeded");
    expect(context.playAgainLoading).toBe(false);
  });

  it("names the error code when session creation is rejected with one", async () => {
    const context = makeContext({
      finished: true,
      completionStatus: "succeeded",
    });
    vi.mocked(createSession).mockRejectedValue(
      Object.assign(new Error("active"), { code: "SESSION_ALREADY_ACTIVE" }),
    );

    await runPlayAgain(context, GAME_TYPE_KEY, RULESET_VERSION_KEY, (engine) =>
      engine instanceof FakeEngine ? engine : null,
    );

    expect(context.playAgainError).toBe(
      "Could not start a new session (SESSION_ALREADY_ACTIVE). Try again.",
    );
    expect(context.finished).toBe(true);
  });

  it("sends overrides and adopts the new snapshot when buildOverrides is supplied", async () => {
    const context = makeContext({
      finished: true,
      completionStatus: "succeeded",
    });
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

    await runPlayAgain(
      context,
      GAME_TYPE_KEY,
      RULESET_VERSION_KEY,
      (engine) => (engine instanceof FakeEngine ? engine : null),
      () => ({
        snapshot: { label: "fresh" },
        wire: { some_key: "value" },
      }),
    );

    expect(createSession).toHaveBeenCalledWith({
      gameTypeKey: GAME_TYPE_KEY,
      rulesetVersionKey: RULESET_VERSION_KEY,
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
      config: {
        source: "template",
        templateRef: "tpl-1",
        overrides: { some_key: "value" },
      },
    });
    expect(context.$store.game.configSnapshot).toEqual({
      label: "fresh",
      seats: [
        {
          participantRef: "new-participant",
          displayName: "Player",
          sideKey: "A",
          participantTypeKey: "PLAYER",
        },
      ],
    });
  });

  it("builds a solo replay's engine from the reseated snapshot and requests no participants", async () => {
    const context = makeContext({
      finished: true,
      completionStatus: "succeeded",
    });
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

    await runPlayAgain(context, GAME_TYPE_KEY, RULESET_VERSION_KEY, (engine) =>
      engine instanceof FakeEngine ? engine : null,
    );

    expect(
      vi.mocked(createSession).mock.calls[0][0].participants,
    ).toBeUndefined();
    expect(lastCreateConfig).toEqual({
      label: "fake",
      seats: [
        {
          participantRef: "new-participant",
          displayName: "Levi",
          sideKey: "A",
          participantTypeKey: "PLAYER",
        },
      ],
    });
  });
});

describe("runPlayAgain — a replayed 1v1 match", () => {
  function twoSeatContext() {
    const context = makeContext({
      finished: true,
      completionStatus: "succeeded",
    });
    context.$store.game.configSnapshot = { label: "fake", seats: TWO_SEATS };
    return context;
  }

  function mockTwoSeatSession() {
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
  }

  it("asks the new session for the same seats the finished match played with", async () => {
    const context = twoSeatContext();
    mockTwoSeatSession();

    await runPlayAgain(context, GAME_TYPE_KEY, RULESET_VERSION_KEY, (engine) =>
      engine instanceof FakeEngine ? engine : null,
    );

    expect(vi.mocked(createSession).mock.calls[0][0].participants).toEqual([
      { participantTypeKey: "PLAYER", sideKey: "A" },
      { participantTypeKey: "GUEST", displayName: "Guest", sideKey: "B" },
    ]);
  });

  it("seats the new starter first when the starter step picked seat 1", async () => {
    const context = twoSeatContext();
    context.playAgainStarter = 1;
    mockTwoSeatSession();

    await runPlayAgain(context, GAME_TYPE_KEY, RULESET_VERSION_KEY, (engine) =>
      engine instanceof FakeEngine ? engine : null,
    );

    expect(vi.mocked(createSession).mock.calls[0][0].participants).toEqual([
      { participantTypeKey: "GUEST", displayName: "Guest", sideKey: "A" },
      { participantTypeKey: "PLAYER", sideKey: "B" },
    ]);
    expect(context.playAgainStarter).toBeNull();
  });

  it("builds the replay's engine from the NEW session's participant refs, never the finished session's", async () => {
    const context = twoSeatContext();
    mockTwoSeatSession();

    await runPlayAgain(context, GAME_TYPE_KEY, RULESET_VERSION_KEY, (engine) =>
      engine instanceof FakeEngine ? engine : null,
    );

    expect(lastCreateConfig).toEqual({
      label: "fake",
      seats: [
        {
          participantRef: "new-participant-1",
          displayName: "Levi",
          sideKey: "A",
          participantTypeKey: "PLAYER",
        },
        {
          participantRef: "new-participant-2",
          displayName: "Guest",
          sideKey: "B",
          participantTypeKey: "GUEST",
        },
      ],
    });
    expect(context.$store.game.configSnapshot).toEqual(lastCreateConfig);
  });
});

describe("playCommitDart — reveal-then-clear timer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("schedules hiddenTurnKey 1.5s after a resolving dart under VISUAL_BOARD", async () => {
    vi.mocked(fetchActiveSessions).mockResolvedValue([
      { ...ACTIVE_SESSION, inputModeKey: "VISUAL_BOARD" },
    ]);
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, resumeEngine);

    await playCommitDart(context, {
      hitTargetNumber: 1,
      hitZoneKey: "DOUBLE",
      locationX: null,
      locationY: null,
    });

    expect(context.hiddenTurnKey).toBeNull();
    expect(context.hiddenTimer).not.toBeNull();

    vi.advanceTimersByTime(1500);

    expect(context.hiddenTurnKey).toBe("t1");
  });

  it("schedules the same 1.5s delay under a non-board input mode (tap/keypad)", async () => {
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, resumeEngine);

    await playCommitDart(context, {
      hitTargetNumber: 1,
      hitZoneKey: "DOUBLE",
      locationX: null,
      locationY: null,
    });

    expect(context.hiddenTurnKey).toBeNull();
    expect(context.hiddenTimer).not.toBeNull();

    vi.advanceTimersByTime(1499);
    expect(context.hiddenTurnKey).toBeNull();

    vi.advanceTimersByTime(1);
    expect(context.hiddenTurnKey).toBe("t1");
  });

  it("clears a still-pending hide timer before scheduling a new one", async () => {
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, resumeEngine);

    await playCommitDart(context, {
      hitTargetNumber: 1,
      hitZoneKey: "DOUBLE",
      locationX: null,
      locationY: null,
    });
    const firstTimer = context.hiddenTimer;

    vi.advanceTimersByTime(1400);
    await playCommitDart(context, {
      hitTargetNumber: 2,
      hitZoneKey: "DOUBLE",
      locationX: null,
      locationY: null,
    });

    expect(context.hiddenTimer).not.toBe(firstTimer);

    vi.advanceTimersByTime(200);
    expect(context.hiddenTurnKey).toBeNull();

    vi.advanceTimersByTime(1300);
    expect(context.hiddenTurnKey).toBe("t2");
  });
});

describe("playUndoVisit — cancels a pending hide timer", () => {
  it("clears hiddenTimer so a reopened visit stays visible", async () => {
    vi.useFakeTimers();
    vi.mocked(fetchActiveSessions).mockResolvedValue([
      { ...ACTIVE_SESSION, inputModeKey: "VISUAL_BOARD" },
    ]);
    const context = makeContext();
    await playInit(context, GAME_TYPE_KEY, resumeEngine);
    await playCommitDart(context, {
      hitTargetNumber: 1,
      hitZoneKey: "DOUBLE",
      locationX: null,
      locationY: null,
    });

    vi.advanceTimersByTime(1000);
    playUndoVisit(context);
    vi.advanceTimersByTime(1000);

    expect(context.hiddenTurnKey).toBeNull();
    vi.useRealTimers();
  });
});

describe("playVisitMarkers", () => {
  it("returns the last turn's located darts when not hidden", () => {
    const turns: TurnFact[] = [
      {
        clientKey: "t1",
        stageClientKey: "block-1",
        participantRef: "participant-1",
        sequence: 1,
        completedAt: "2026-08-15T00:00:00.000Z",
        totalScore: 60,
        darts: [
          {
            sequence: 1,
            intendedTargetNumber: null,
            intendedZoneKey: null,
            hitTargetNumber: 20,
            hitZoneKey: "TREBLE",
            score: 60,
            locationX: 0,
            locationY: -102,
          },
        ],
      },
    ];
    const context = makeContext({
      hiddenTurnKey: null,
      $store: {
        ...makeContext().$store,
        game: { ...makeContext().$store.game, turns },
      },
    });

    const markers = playVisitMarkers(context);
    expect(markers).toHaveLength(1);
    expect(markers[0].sequence).toBe(1);
  });

  it("returns empty once the last turn's key matches hiddenTurnKey", () => {
    const turns: TurnFact[] = [
      {
        clientKey: "t1",
        stageClientKey: "block-1",
        participantRef: "participant-1",
        sequence: 1,
        completedAt: "2026-08-15T00:00:00.000Z",
        totalScore: 60,
        darts: [
          {
            sequence: 1,
            intendedTargetNumber: null,
            intendedZoneKey: null,
            hitTargetNumber: 20,
            hitZoneKey: "TREBLE",
            score: 60,
            locationX: 0,
            locationY: -102,
          },
        ],
      },
    ];
    const context = makeContext({
      hiddenTurnKey: "t1",
      $store: {
        ...makeContext().$store,
        game: { ...makeContext().$store.game, turns },
      },
    });

    expect(playVisitMarkers(context)).toEqual([]);
  });
});

describe("playPreviewSegments", () => {
  function turnWithDarts(
    clientKey: string,
    darts: TurnFact["darts"],
  ): TurnFact {
    return {
      clientKey,
      stageClientKey: "block-1",
      participantRef: "participant-1",
      sequence: 1,
      completedAt: "2026-08-14T00:00:00.000Z",
      totalScore: 0,
      darts,
    };
  }

  const DART: TurnFact["darts"][number] = {
    sequence: 1,
    intendedTargetNumber: 5,
    intendedZoneKey: "DOUBLE",
    hitTargetNumber: 5,
    hitZoneKey: "DOUBLE",
    score: 10,
    locationX: null,
    locationY: null,
  };

  it("returns 3 empty placeholders when there are no turns", () => {
    expect(playPreviewSegments([], null, () => "hit")).toEqual([
      { status: "empty" },
      { status: "empty" },
      { status: "empty" },
    ]);
  });

  it("returns 3 empty placeholders when the last turn's key matches hiddenTurnKey", () => {
    const turns = [turnWithDarts("t1", [DART])];
    expect(playPreviewSegments(turns, "t1", () => "hit")).toEqual([
      { status: "empty" },
      { status: "empty" },
      { status: "empty" },
    ]);
  });

  it("is as wide as the game's visit when given fewer slots", () => {
    expect(playPreviewSegments([], null, () => "hit", 2)).toEqual([
      { status: "empty" },
      { status: "empty" },
    ]);
    const turns = [turnWithDarts("t1", [DART, DART])];
    expect(playPreviewSegments(turns, null, () => "miss", 2)).toEqual([
      { status: "miss" },
      { status: "miss" },
    ]);
  });

  it("classifies each thrown dart and pads the remaining slots empty", () => {
    const turns = [turnWithDarts("t1", [DART, DART])];
    const classify = vi.fn((dart: typeof DART) =>
      dart.hitTargetNumber === 5 ? ("hit" as const) : ("miss" as const),
    );
    expect(playPreviewSegments(turns, null, classify)).toEqual([
      { status: "hit" },
      { status: "hit" },
      { status: "empty" },
    ]);
    expect(classify).toHaveBeenCalledTimes(2);
  });

  it("passes each dart's index within the turn to classify", () => {
    const turns = [turnWithDarts("t1", [DART, DART, DART])];
    const seenIndexes: number[] = [];
    playPreviewSegments(turns, null, (_dart, index) => {
      seenIndexes.push(index);
      return "hit";
    });
    expect(seenIndexes).toEqual([0, 1, 2]);
  });

  it("shows a visit longer than three darts by its last three, indexed within the turn", () => {
    const miss = { ...DART, hitTargetNumber: 1 };
    const turns = [turnWithDarts("t1", [DART, DART, miss, DART, miss])];
    const seenIndexes: number[] = [];
    const segments = playPreviewSegments(turns, null, (dart, index) => {
      seenIndexes.push(index);
      return dart.hitTargetNumber === 5 ? "hit" : "miss";
    });
    expect(seenIndexes).toEqual([2, 3, 4]);
    expect(segments.map((segment) => segment.status)).toEqual([
      "miss",
      "hit",
      "miss",
    ]);
  });

  it("keeps the game strip label-free: no segment carries a label or a value status", () => {
    const turns = [turnWithDarts("t1", [DART, DART])];
    const segments = playPreviewSegments(turns, null, () => "hit");
    expect(segments.every((segment) => !("label" in segment))).toBe(true);
    expect(segments.map((segment) => segment.status)).toEqual([
      "hit",
      "hit",
      "empty",
    ]);
  });
});

describe("resumeGameEngine", () => {
  it("returns null when the store holds no config snapshot", () => {
    const game = {
      configSnapshot: null,
      rulesetVersionKey: "SCORE_TRAINING_V1",
      stages: [],
      turns: [],
    } as unknown as Parameters<typeof resumeGameEngine>[0];
    expect(
      resumeGameEngine(game, "SCORE_TRAINING_V1", (_c): _c is object => true),
    ).toBeNull();
  });

  it("returns null when the stored ruleset key is a different game", () => {
    const game = {
      configSnapshot: {},
      rulesetVersionKey: "TUOD_V1",
      stages: [],
      turns: [],
    } as unknown as Parameters<typeof resumeGameEngine>[0];
    expect(
      resumeGameEngine(game, "SCORE_TRAINING_V1", (_c): _c is object => true),
    ).toBeNull();
  });

  it("returns null when the guard rejects the built engine", () => {
    const game = {
      configSnapshot: {},
      rulesetVersionKey: "SCORE_TRAINING_V1",
      stages: [],
      turns: [],
    } as unknown as Parameters<typeof resumeGameEngine>[0];
    expect(
      resumeGameEngine(game, "SCORE_TRAINING_V1", (_c): _c is never => false),
    ).toBeNull();
  });
});

describe("resumeVersionedEngine", () => {
  const isFake = (candidate: unknown): candidate is FakeEngine =>
    candidate instanceof FakeEngine;
  const resumable = new Set([RULESET_VERSION_KEY]);
  const game = (over: object) =>
    ({
      configSnapshot: {},
      rulesetVersionKey: RULESET_VERSION_KEY,
      stages: [],
      turns: [],
      ...over,
    }) as unknown as Parameters<typeof resumeVersionedEngine>[0];

  it("builds the engine with the stored key's own factory", () => {
    expect(resumeVersionedEngine(game({}), resumable, isFake)).toBeInstanceOf(
      FakeEngine,
    );
  });

  it("returns null without a snapshot or a stored key", () => {
    expect(
      resumeVersionedEngine(game({ configSnapshot: null }), resumable, isFake),
    ).toBeNull();
    expect(
      resumeVersionedEngine(
        game({ rulesetVersionKey: null }),
        resumable,
        isFake,
      ),
    ).toBeNull();
  });

  it("returns null for a key outside the resumable set", () => {
    expect(
      resumeVersionedEngine(game({}), new Set(["TUOD_V1"]) as never, isFake),
    ).toBeNull();
  });

  it("returns null when the guard rejects the built engine", () => {
    expect(
      resumeVersionedEngine(game({}), resumable, (_c): _c is never => false),
    ).toBeNull();
  });
});

describe("a play page's versions", () => {
  const isFake = (candidate: unknown): candidate is FakeEngine =>
    candidate instanceof FakeEngine;
  const game = {
    configSnapshot: {},
    rulesetVersionKey: RULESET_VERSION_KEY,
    stages: [],
    turns: [],
  } as unknown as Parameters<typeof resumePlayVersion>[0];

  it("resumes a session of either version, and no other", () => {
    const first = { rulesetVersionKey: RULESET_VERSION_KEY };
    const settings = {
      rulesetVersionKey: "GOTCHA_V1",
      settingsVersionKey: RULESET_VERSION_KEY,
    } as const;
    const neither = { rulesetVersionKey: "GOTCHA_V1" } as const;
    expect(resumePlayVersion(game, first, isFake)).toBeInstanceOf(FakeEngine);
    expect(resumePlayVersion(game, settings, isFake)).toBeInstanceOf(
      FakeEngine,
    );
    expect(resumePlayVersion(game, neither, isFake)).toBeNull();
  });

  it("replays the version that was played", () => {
    const versions = {
      rulesetVersionKey: "GOTCHA_V1",
      settingsVersionKey: "GOTCHA_V2",
    } as const;
    expect(replayedVersion("GOTCHA_V1", versions)).toEqual({
      key: "GOTCHA_V1",
      buildOverrides: undefined,
    });
    expect(replayedVersion("GOTCHA_V2", versions).key).toBe("GOTCHA_V2");
  });
});

describe("playAnimateBotDarts", () => {
  const PACING = { preThrowMs: 900, postThrowMs: 250 };

  it("defaults to the shared BOT_PACING when no pacing is passed", async () => {
    const engine = new BotFakeEngine(TWO_BOT_SEATS);
    engine.record(dartAt(20));
    const context = makeBotContext(engine, TWO_BOT_SEATS);
    const waits: number[] = [];
    const wait = vi.fn().mockImplementation(async (ms: number) => {
      waits.push(ms);
    });

    await playAnimateBotDarts(context, BOT_REF, [dartAt(19)], wait);

    expect(waits.at(-1)).toBe(BOT_PACING.postThrowMs);
    expect(waits.slice(0, 3).reduce((sum, ms) => sum + ms, 0)).toBe(
      BOT_PACING.preThrowMs,
    );
  });

  it("animates every dart through aim, fly, hit, land and returns true", async () => {
    const engine = new BotFakeEngine(TWO_BOT_SEATS);
    engine.record(dartAt(20));
    const context = makeBotContext(engine, TWO_BOT_SEATS);
    const seen: string[] = [];
    const wait = vi.fn().mockImplementation(async () => {
      seen.push(`${context.botFlight?.dartIndex}:${context.botFlight?.phase}`);
    });

    const done = await playAnimateBotDarts(
      context,
      BOT_REF,
      [dartAt(19), dartAt(18), dartAt(17)],
      wait,
      PACING,
    );

    expect(done).toBe(true);
    expect(seen).toEqual([
      "0:aim",
      "0:fly",
      "0:hit",
      "0:land",
      "1:aim",
      "1:fly",
      "1:hit",
      "1:land",
      "2:aim",
      "2:fly",
      "2:hit",
      "2:land",
    ]);
    expect(context.botFlight).toBeNull();
    expect(engine.facts().turns).toHaveLength(1);
  });

  it("returns false and clears flight when paused mid-visit", async () => {
    const engine = new BotFakeEngine(TWO_BOT_SEATS);
    engine.record(dartAt(20));
    const context = makeBotContext(engine, TWO_BOT_SEATS);
    let calls = 0;
    const wait = vi.fn().mockImplementation(async () => {
      if (++calls === 2) context.$store.game.timerPaused = true;
    });

    const done = await playAnimateBotDarts(
      context,
      BOT_REF,
      [dartAt(19), dartAt(18), dartAt(17)],
      wait,
      PACING,
    );

    expect(done).toBe(false);
    expect(wait).toHaveBeenCalledTimes(2);
    expect(context.botFlight).toBeNull();
  });
});

describe("variantsPlayAgain", () => {
  it("strips the seats and wires the rest as snake-case overrides", () => {
    const prior = {
      seats: [],
      pathDirection: "HIGH_TO_LOW",
      oddsFirst: true,
      segmentRule: "ANY",
      difficulty: "EASY",
      durationType: "UNTIMED",
      durationValue: null,
      lives: 3,
    } as any;
    const result = variantsPlayAgain("AROUND_THE_CLOCK_V3")(prior);
    expect(result.snapshot).not.toHaveProperty("seats");
    expect(result.snapshot).toMatchObject({ lives: 3, oddsFirst: true });
    expect(result.wire).toEqual({
      path_direction: "HIGH_TO_LOW",
      odds_first: true,
      segment_rule: "ANY",
      difficulty: "EASY",
      duration_type: "UNTIMED",
      duration_value: null,
      lives: 3,
    });
  });
});

describe("playBotQuickScoreVisit", () => {
  const botFactory = {
    rulesetVersionKey: "BOBS27_V1",
    create: (config: { seats: readonly SeatFact[] }, facts?: EngineFacts) =>
      new BotFakeEngine(config.seats, undefined, facts),
  } as never;

  function botTurnContext() {
    const engine = new BotFakeEngine(TWO_BOT_SEATS);
    engine.record(dartAt(20));
    engine.record(dartAt(19));
    engine.record(dartAt(18));
    return makeBotContext(engine, TWO_BOT_SEATS);
  }

  it("folds the bot's visit from its next QUICK_SCORE dart index, flies it, and returns the total", async () => {
    vi.useFakeTimers();
    const context = botTurnContext();
    const indices: number[] = [];
    const turnsBefore = context.$store.game.turns.length;

    const visit = playBotQuickScoreVisit(
      context,
      BOT_SEAT as DartbotSeat,
      botFactory,
      (state: MultiSeatState, dartIndex: number) => {
        expect(state.activeParticipantRef).toBe(BOT_REF);
        indices.push(dartIndex);
        return dartAt(17);
      },
      3,
    );
    await vi.runAllTimersAsync();

    expect(await visit).toBe(17);
    expect(indices).toEqual([3]);
    expect(context.$store.game.turns).toHaveLength(turnsBefore);
    expect(context.botFlight).toBeNull();
    vi.useRealTimers();
  });

  it("returns null and throws nothing before the engine or config exists", async () => {
    const throwDart = vi.fn(() => dartAt(17));
    const noEngine = botTurnContext();
    noEngine.engine = null;
    const noConfig = botTurnContext();
    noConfig.$store.game.configSnapshot = null;

    for (const context of [noEngine, noConfig]) {
      expect(
        await playBotQuickScoreVisit(
          context,
          BOT_SEAT as DartbotSeat,
          botFactory,
          throwDart,
          3,
        ),
      ).toBeNull();
    }
    expect(throwDart).not.toHaveBeenCalled();
  });

  it("returns null when the flight is cut short", async () => {
    vi.useFakeTimers();
    const context = botTurnContext();
    context.finished = true;

    const visit = playBotQuickScoreVisit(
      context,
      BOT_SEAT as DartbotSeat,
      botFactory,
      () => dartAt(17),
      3,
    );
    await vi.runAllTimersAsync();

    expect(await visit).toBeNull();
    vi.useRealTimers();
  });
});
