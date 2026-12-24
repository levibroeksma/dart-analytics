// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@client/api/training-sessions", () => ({
  abandonTraining: vi.fn(),
}));
vi.mock("@client/api/sessions", () => ({
  appendBatch: vi.fn(),
  completeSession: vi.fn(),
}));

import { abandonTraining } from "@client/api/training-sessions";
import { completeSession } from "@client/api/sessions";
import {
  gameAdapter,
  summariseTuodStep,
  summariseScoreTrainingStep,
  summariseOneTwentyOneStep,
  summariseAroundTheClockStep,
  summariseBaseballStep,
  summariseShanghaiStep,
  summariseBobs27Step,
  summariseFiveOhOneStep,
  summariseSinglesTrainingStep,
  summariseBull500Step,
  summariseDoublesTrainingStep,
} from "@lib/training/routines/adapters/game.adapter";
import type { RoutinePlayContext } from "@lib/types";
import type { StartTrainingStepResponseData } from "@client/api/types";
import { gameStore } from "@stores/game.store";

const TUOD_CONFIGURATION = {
  starting_target: 41,
  finish_bonus: 10,
  miss_penalty: 1,
  duration_type: "MINUTES",
  duration_value: 10,
  max_darts_per_turn: 3,
};

function playFactoryStub() {
  return {
    completionStatus: "pending" as string,
    timer: null,
    resultsSnapshot: null as { seats: unknown[] } | null,
    uploadAndCompleteSession: vi.fn(async function (this: {
      completionStatus: string;
    }) {
      this.completionStatus = "succeeded";
    }),
    abandonAndExit: vi.fn(async () => {}),
    // Alpine injects `$store` identically into every mounted component, so
    // the game store's own `abandonAndExit` (via `gameStep`'s real
    // `playAbandonAndExit` override) reads the same global `$store.game`
    // the routine page's own context does — mirrored here, not shared with
    // `makeContext()`'s `$store`, since this object stands in for whatever
    // Alpine would bind onto the game's own `x-data`.
    $store: {
      game: {
        loading: false,
        sessionId: "gs1",
        stages: [],
        turns: [],
        reset: vi.fn(),
      },
    },
  };
}

function makeContext(): RoutinePlayContext {
  return {
    activityId: "act-1",
    game: null,
    startSessionClock: vi.fn(),
    completeCurrentStep: vi.fn().mockResolvedValue(undefined),
    $store: {
      game: {
        loading: false,
        sessionId: null,
        reset: vi.fn(),
        startSession: vi.fn(),
      },
      trainingSession: { setGameSession: vi.fn() },
    },
  } as unknown as RoutinePlayContext;
}

function resultStub(): StartTrainingStepResponseData {
  return {
    sessionId: "s1",
    exerciseTypeKey: "GAME",
    configuration: TUOD_CONFIGURATION,
    participant: { ref: "pt1", displayName: "Levi" },
    gameTypeKey: "TUOD",
    rulesetVersionKey: "TUOD_V1",
    captureModeKey: "ANALYTICS",
    inputModeKey: "VISUAL_BOARD",
  } as StartTrainingStepResponseData;
}

describe("gameAdapter", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
  });

  const adapter = gameAdapter({
    rulesetVersionKey: "TUOD_V1",
    headerLabel: "finishing",
    title: "Ten Up One Down",
    panel: "tuod",
    playFactory: playFactoryStub,
    summarise: () => null,
  });

  it("declares its key, header label, panel and that it completes its own session", () => {
    expect(adapter.key).toBe("GAME:TUOD_V1");
    expect(adapter.headerLabel).toBe("finishing");
    expect(adapter.title).toBe("Ten Up One Down");
    expect(adapter.panel).toBe("tuod");
    expect(adapter.completesOwnSession).toBe(true);
  });

  it("facts() is always null — the game store uploads itself", () => {
    expect(adapter.facts(makeContext())).toBeNull();
  });

  it("open() seats the start-step response into $store.game and starts the session clock", () => {
    const ctx = makeContext();

    adapter.open(ctx, resultStub(), 600);

    expect(ctx.$store.game.reset).not.toHaveBeenCalled();
    expect(ctx.$store.game.startSession).toHaveBeenCalledWith(
      expect.objectContaining({
        gameTypeKey: "TUOD",
        rulesetVersionKey: "TUOD_V1",
        sessionId: "s1",
        configSnapshot: expect.objectContaining({
          startingTarget: 41,
          seats: [
            {
              participantRef: "pt1",
              displayName: "Levi",
              sideKey: "A",
              participantTypeKey: "PLAYER",
            },
          ],
        }),
      }),
    );
    expect(ctx.startSessionClock).toHaveBeenCalledOnce();
    expect(ctx.game).not.toBeNull();
  });

  it("open() keeps an open single game's record and makes the step's record current", () => {
    const game = gameStore(
      () => ((initial: unknown) => ({ as: () => initial })) as never,
      null,
    );
    game.startSession({
      gameTypeKey: "X01",
      rulesetVersionKey: "501_V2",
      sessionId: "single-501",
      templateRef: null,
      configSnapshot: { seats: [] } as never,
      captureModeKey: "RECREATIONAL",
      inputModeKey: "QUICK_SCORE",
    });
    const ctx = makeContext();
    (ctx.$store as { game: unknown }).game = game;

    adapter.open(ctx, resultStub(), 600);

    expect(game.holds("single-501")).toBe(true);
    expect(game.sessionId).toBe("s1");
    expect(game.gameTypeKey).toBe("TUOD");
  });

  it("open() wraps playFactory so the game's own completion advances the routine", async () => {
    const ctx = makeContext();
    adapter.open(ctx, resultStub(), 600);

    await ctx.game!.uploadAndCompleteSession();

    expect(ctx.completeCurrentStep).toHaveBeenCalledOnce();
  });

  it("open() wraps abandonAndExit so leaving mid-step also abandons the routine", async () => {
    vi.mocked(completeSession).mockResolvedValue({
      sessionId: "gs1",
      statusKey: "ABANDONED",
      completedAt: "now",
    });
    const ctx = makeContext();
    adapter.open(ctx, resultStub(), 600);

    await ctx.game!.abandonAndExit();

    expect(completeSession).toHaveBeenCalledWith("gs1", "ABANDONED");
    expect(abandonTraining).toHaveBeenCalledWith("act-1");
  });

  it("open() records the step session id on trainingSession", () => {
    const ctx = makeContext();

    adapter.open(ctx, resultStub(), 600);

    expect(ctx.$store.trainingSession.setGameSession).toHaveBeenCalledWith(
      "s1",
    );
  });

  it("close() clears the step session id", () => {
    const ctx = makeContext();
    adapter.open(ctx, resultStub(), 600);

    adapter.close(ctx);

    expect(ctx.$store.trainingSession.setGameSession).toHaveBeenLastCalledWith(
      null,
    );
  });

  it("close() nulls the game slot", () => {
    const ctx = makeContext();
    adapter.open(ctx, resultStub(), 600);

    adapter.close(ctx);

    expect(ctx.game).toBeNull();
  });
});

describe("summarise*Step wrappers", () => {
  function ctxWithSeat(seat: unknown): RoutinePlayContext {
    return {
      game: { resultsSnapshot: { seats: [seat] } },
    } as unknown as RoutinePlayContext;
  }

  it("summariseTuodStep reads the game's own results snapshot", () => {
    const summary = summariseTuodStep(
      ctxWithSeat({
        participantRef: "pt1",
        sideKey: "A",
        target: 47,
        checkoutPercentage: "31.25%",
      }),
    );
    expect(summary).toEqual({
      stepKey: "GAME:TUOD_V1",
      label: "Finishing",
      rows: [
        { label: "Target reached", value: "47" },
        { label: "Checkout %", value: "31.25%" },
      ],
    });
  });

  it("summariseScoreTrainingStep reads the game's own results snapshot", () => {
    const summary = summariseScoreTrainingStep(
      ctxWithSeat({
        participantRef: "pt1",
        sideKey: "A",
        total: 180,
        threeDartAverage: "60.00",
      }),
    );
    expect(summary).toEqual({
      stepKey: "GAME:SCORE_TRAINING_V1",
      label: "Scoring",
      rows: [
        { label: "Points", value: "180" },
        { label: "Average", value: "60.00" },
      ],
    });
  });

  it("summariseOneTwentyOneStep reads the game's own results snapshot", () => {
    const summary = summariseOneTwentyOneStep(
      ctxWithSeat({
        participantRef: "pt1",
        sideKey: "A",
        target: 105,
        checkoutPercentage: null,
      }),
    );
    expect(summary).toEqual({
      stepKey: "GAME:121_V2",
      label: "121",
      rows: [
        { label: "Target reached", value: "105" },
        { label: "Checkout %", value: "—" },
      ],
    });
  });

  it("summariseAroundTheClockStep reads the game's own results snapshot", () => {
    const summary = summariseAroundTheClockStep(
      ctxWithSeat({
        participantRef: "pt1",
        sideKey: "A",
        turns: 10,
        accuracy: "50.00%",
        totalDarts: 30,
        laps: 0,
        targetAtEnd: "BULL",
      }),
    );
    expect(summary).toEqual({
      stepKey: "GAME:AROUND_THE_CLOCK_V2",
      label: "Around the Clock",
      rows: [
        { label: "Laps", value: "0" },
        { label: "Reached", value: "BULL" },
        { label: "Accuracy", value: "50.00%" },
      ],
    });
  });

  it("summariseBaseballStep reads the game's own results snapshot", () => {
    const summary = summariseBaseballStep(
      ctxWithSeat({
        participantRef: "pt1",
        sideKey: "A",
        runs: 4,
        accuracy: "40.00%",
        bestInning: 1,
        runsPerInning: [9, 3, 3, 2, 2, 2, 1, 1, 1],
        gamesCompleted: 1,
        bestGame: 20,
        totalRuns: 24,
        totalDarts: 30,
      }),
    );
    expect(summary).toEqual({
      stepKey: "GAME:BASEBALL_V2",
      label: "Baseball Darts",
      rows: [
        { label: "Games completed", value: "1" },
        { label: "Best game", value: "20" },
        { label: "Total runs", value: "24" },
        { label: "Accuracy", value: "40.00%" },
      ],
    });
  });

  it("summariseShanghaiStep reads the game's own results snapshot", () => {
    const summary = summariseShanghaiStep(
      ctxWithSeat({
        participantRef: "pt1",
        sideKey: "A",
        score: 24,
        round: 3,
        accuracy: "50.00%",
        trebles: 0,
        doubles: 0,
        singles: 3,
        runs: 2,
        bestRun: "229",
        targetAtEnd: "3",
      }),
    );
    expect(summary).toEqual({
      stepKey: "GAME:SHANGHAI_V4",
      label: "Shanghai",
      rows: [
        { label: "Runs", value: "2" },
        { label: "Best run", value: "229" },
        { label: "Accuracy", value: "50.00%" },
      ],
    });
  });

  it("summariseBobs27Step reads the game's own results snapshot", () => {
    const summary = summariseBobs27Step(
      ctxWithSeat({
        participantRef: "pt1",
        sideKey: "A",
        score: -12,
        darts: 63,
        doubleHitRate: "14.29%",
        highestNumberReached: "BULL",
      }),
    );
    expect(summary).toEqual({
      stepKey: "GAME:BOBS27_V3",
      label: "Bob's 27",
      rows: [
        { label: "Score", value: "-12" },
        { label: "Reached", value: "BULL" },
        { label: "Doubles hit", value: "14.29%" },
      ],
    });
  });

  it.each([
    ["18", "18 darts"],
    ["—", "—"],
  ])("summariseFiveOhOneStep reads a best leg of %s as %s", (bestLeg, text) => {
    const summary = summariseFiveOhOneStep(
      ctxWithSeat({
        participantRef: "pt1",
        sideKey: "A",
        legsWon: 2,
        threeDartAverage: "61.20",
        checkoutPercentage: null,
        bestLeg,
      }),
    );
    expect(summary).toEqual({
      stepKey: "GAME:501_V3",
      label: "Speed 501",
      rows: [
        { label: "Legs", value: "2" },
        { label: "Average", value: "61.20" },
        { label: "Best leg", value: text },
        { label: "Checkout %", value: "—" },
      ],
    });
  });

  it("summariseSinglesTrainingStep reads the game's own results snapshot", () => {
    const summary = summariseSinglesTrainingStep(
      ctxWithSeat({
        participantRef: "pt1",
        sideKey: "A",
        accuracy: "68.06%",
        timed: {
          runsCompleted: 1,
          bestRun: 62,
          runNumber: 2,
          targetAtEnd: "4",
        },
      }),
    );
    expect(summary).toEqual({
      stepKey: "GAME:SINGLES_V5",
      label: "Singles Training",
      rows: [
        { label: "Runs completed", value: "1" },
        { label: "Best run", value: "62" },
        { label: "Accuracy", value: "68.06%" },
      ],
    });
  });

  it("summariseBull500Step reads the game's own results snapshot", () => {
    const summary = summariseBull500Step(
      ctxWithSeat({
        participantRef: "pt1",
        sideKey: "A",
        usefulUnlockRate: "58%",
        runs: 2,
        bestRun: "7 visits",
      }),
    );
    expect(summary).toEqual({
      stepKey: "GAME:BULL_500_V2",
      label: "Bull 500",
      rows: [
        { label: "Runs completed", value: "2" },
        { label: "Best run", value: "7 visits" },
        { label: "Useful unlocks", value: "58%" },
      ],
    });
  });

  it("summariseDoublesTrainingStep reads the game's own results snapshot", () => {
    const summary = summariseDoublesTrainingStep(
      ctxWithSeat({
        participantRef: "pt1",
        sideKey: "A",
        hits: 29,
        on1st: 10,
        on2nd: 10,
        on3rd: 9,
        accuracy: "32.22%",
        misses: 12,
        runs: 1,
        bestRun: "64 darts",
        reached: "D9",
        dartsThrown: 90,
      }),
    );
    expect(summary).toEqual({
      stepKey: "GAME:DOUBLES_TRAINING_V3",
      label: "Doubles Training",
      rows: [
        { label: "Runs completed", value: "1" },
        { label: "Best run", value: "64 darts" },
        { label: "Reached", value: "D9" },
        { label: "Darts", value: "90" },
        { label: "Hit rate", value: "32.22%" },
      ],
    });
  });

  it("every wrapper returns null when the game recorded no finished seat", () => {
    const ctx = { game: null } as unknown as RoutinePlayContext;
    expect(summariseTuodStep(ctx)).toBeNull();
    expect(summariseScoreTrainingStep(ctx)).toBeNull();
    expect(summariseOneTwentyOneStep(ctx)).toBeNull();
    expect(summariseAroundTheClockStep(ctx)).toBeNull();
    expect(summariseBaseballStep(ctx)).toBeNull();
    expect(summariseShanghaiStep(ctx)).toBeNull();
    expect(summariseBobs27Step(ctx)).toBeNull();
    expect(summariseFiveOhOneStep(ctx)).toBeNull();
    expect(summariseSinglesTrainingStep(ctx)).toBeNull();
    expect(summariseBull500Step(ctx)).toBeNull();
    expect(summariseDoublesTrainingStep(ctx)).toBeNull();
  });
});
