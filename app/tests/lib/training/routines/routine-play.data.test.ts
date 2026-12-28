// @vitest-environment jsdom
// Confirmed after #297: routinePlay's engine imports now resolve
// under @modules/training/exercises/ and @lib/training/exercises/ (moved
// from @modules/exercise/ and @lib/exercise/); import specifiers only, so
// this file's assertions are unaffected.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const boardCommit = vi.hoisted(() => ({
  onCommit: null as null | ((observation: unknown) => void),
}));

import { playExerciseKind } from "../../stats/replay-step-games";
import { getDartExerciseEngineFactory } from "@modules/training/exercises/dart-engine.registry";
import type { ExerciseRulesetVersionKey } from "@lib/types";

vi.mock("@lib/game/board-input.data", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@lib/game/board-input.data")>();
  return {
    ...actual,
    boardInputData: (
      onCommit: Parameters<typeof actual.boardInputData>[0],
      getTurns: Parameters<typeof actual.boardInputData>[1],
    ) => {
      boardCommit.onCommit = onCommit as (observation: unknown) => void;
      return actual.boardInputData(onCommit, getTurns);
    },
  };
});

vi.mock("@client/api/training-sessions", () => ({
  startTraining: vi.fn(),
  startTrainingStep: vi.fn(),
  completeTraining: vi.fn(),
  abandonTraining: vi.fn(),
  resumeTraining: vi.fn(),
}));
vi.mock("@client/api/sessions", () => ({
  completeSession: vi.fn(),
  appendBatch: vi.fn(),
}));
vi.mock("@modules/ui/audio-cue.module", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@modules/ui/audio-cue.module")>()),
  playAudioCue: vi.fn(),
}));
vi.mock("@lib/game/play-lifecycle", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@lib/game/play-lifecycle")>()),
  playAbandonAndExit: vi.fn(),
}));
// This file's `location` mock below is a bare `{ href: "" }` object (needed
// so the many `globalThis.location.href` write-assertions stay observable —
// real jsdom Location silently no-ops a `.href` assignment instead of
// updating it), which is not a parseable URL. routineIdFromLocation() is
// mocked directly rather than driven through that `href` so every existing
// test keeps a routine id without disturbing those assertions.
vi.mock("@lib/training/routines/routine-route", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@lib/training/routines/routine-route")
  >()),
  routineIdFromLocation: vi.fn(() => "rt-1"),
}));

import * as audioCue from "@modules/ui/audio-cue.module";
import * as trainingApi from "@client/api/training-sessions";
import { routinePlay } from "@lib/training/routines/routine-play.data";
import { warmUpAdapter } from "@lib/training/routines/adapters/warm-up.adapter";
import { routineIdFromLocation } from "@lib/training/routines/routine-route";
import { trainingSessionStore } from "@stores/training-session.store";
import { playAbandonAndExit } from "@lib/game/play-lifecycle";
import { playAudioCue } from "@modules/ui/audio-cue.module";
import { foldTuodState } from "@modules/game/tuod.engine.module";
import type { RoutinePlayContext, Seated, TuodSnapshot } from "@lib/types";
import { shapeOf, sharedStateKeys } from "../../../support/factory-shape";

function makeStore(): RoutinePlayContext {
  return {
    ...routinePlay(),
    $store: {
      game: {
        loading: false,
        reset: vi.fn(),
        startSession: vi.fn(),
        contextRow: vi.fn(() => null),
      },
      trainingSession: trainingSessionStore(),
    },
  };
}

async function startRoutine(store: RoutinePlayContext) {
  await store.init();
  await store.confirmRoutineReady();
}

const STEPS = [
  {
    sequenceNumber: 1,
    exerciseTypeKey: "WARM_UP",
    exerciseRulesetVersionKey: "WARM_UP_V1",
    gameTypeKey: null,
    durationSeconds: 600,
    configuration: {
      stepDurationSeconds: 600,
      phases: [{ name: "Upper", targets: [5], weight: 1 }],
    },
  },
];

function twoStepRoutine() {
  return {
    activityId: "act-1",
    routineTemplateId: "rt-1",
    routineName: "Balanced Training",
    steps: [STEPS[0], { ...STEPS[0], sequenceNumber: 2 }] as never,
  };
}

function warmUpStepResponse() {
  return {
    sessionId: "s1",
    exerciseTypeKey: "WARM_UP" as const,
    configuration: STEPS[0].configuration,
    participant: { ref: "pt1", displayName: "Levi" },
  };
}

describe("routinePlay", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.stubGlobal(
      "AudioContext",
      vi.fn().mockImplementation(function () {
        return {
          createOscillator: () => ({
            connect: vi.fn(),
            frequency: {},
            start: vi.fn(),
            stop: vi.fn(),
          }),
          createGain: () => ({
            connect: vi.fn(),
            gain: {
              setValueAtTime: vi.fn(),
              exponentialRampToValueAtTime: vi.fn(),
            },
          }),
          destination: {},
          currentTime: 0,
        };
      }),
    );
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("init() starts the routine and builds the training engine from the returned steps", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: STEPS as never,
    });
    const store = makeStore();
    await store.init();
    expect(trainingApi.startTraining).toHaveBeenCalledWith({
      routineTemplateId: "rt-1",
    });
    expect(store.activityId).toBe("act-1");
    expect(store.routineName).toBe("Balanced Training");
    expect(store.currentStep()?.exerciseTypeKey).toBe("WARM_UP");
  });

  it("reports an error and does not start when the URL names no routine", async () => {
    vi.mocked(routineIdFromLocation).mockReturnValueOnce(null);
    const store = makeStore();
    await store.init();
    expect(trainingApi.startTraining).not.toHaveBeenCalled();
    expect(store.error).toContain("No routine");
  });

  it("init() names the API error code and request id when the routine cannot be opened", async () => {
    vi.mocked(trainingApi.startTraining).mockRejectedValue(
      Object.assign(new Error("rejected"), {
        code: "INTERNAL_ERROR",
        requestId: "req-42",
      }),
    );
    const store = makeStore();
    await store.init();
    expect(store.error).toBe(
      "Could not start this routine (INTERNAL_ERROR, req-42). Try again.",
    );
    expect(store.loading).toBe(false);
  });

  it("init() keeps the connection wording when the start never reached the API", async () => {
    vi.mocked(trainingApi.startTraining).mockRejectedValue(
      new TypeError("Failed to fetch"),
    );
    const store = makeStore();
    await store.init();
    expect(store.error).toBe(
      "Could not start this routine. Check your connection and retry.",
    );
  });

  it("startCurrentStep() calls startTrainingStep with the current sequenceNumber and builds the Warm-Up engine", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: STEPS as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "WARM_UP",
      configuration: STEPS[0].configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const store = makeStore();
    await startRoutine(store);
    expect(trainingApi.startTrainingStep).toHaveBeenCalledWith("act-1", 1);
    expect(store.warmUpEngine).not.toBeNull();
    expect(store.warmUpEngine!.state().phaseIndex).toBe(0);
  });

  it("surfaces an unsupported-step error instead of opening a step whose adapter key resolves to nothing", async () => {
    const unsupportedStep = {
      sequenceNumber: 1,
      exerciseTypeKey: "GAME",
      exerciseRulesetVersionKey: null,
      gameTypeKey: "FIVE_OH_ONE",
      gameRulesetVersionKey: "FIVE_OH_ONE_V1",
      durationSeconds: 600,
      configuration: {},
    };
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [unsupportedStep] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "GAME",
      configuration: unsupportedStep.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
      gameTypeKey: "FIVE_OH_ONE",
      rulesetVersionKey: "FIVE_OH_ONE_V1",
    });
    const store = makeStore();
    await startRoutine(store);
    expect(store.error).toBe("This step kind is not supported on this device.");
    expect(store.adapter).toBeNull();
  });

  it("init() builds the routine but starts no step until the gate is confirmed", async () => {
    const store = makeStore();
    vi.mocked(trainingApi.startTraining).mockResolvedValue(twoStepRoutine());
    await store.init();
    expect(store.routineReady).toBe(false);
    expect(trainingApi.startTrainingStep).not.toHaveBeenCalled();
    expect(store.warmUpTimer).toBeNull();
  });

  it("confirmRoutineReady() unlocks audio before it starts the first step", async () => {
    const order: string[] = [];
    vi.spyOn(audioCue, "unlockAudioCues").mockImplementation(() => {
      order.push("unlock");
    });
    vi.mocked(trainingApi.startTrainingStep).mockImplementation(async () => {
      order.push("start");
      return warmUpStepResponse();
    });
    const store = makeStore();
    vi.mocked(trainingApi.startTraining).mockResolvedValue(twoStepRoutine());
    await startRoutine(store);
    expect(order.slice(0, 2)).toEqual(["unlock", "start"]);
    expect(store.routineReady).toBe(true);
  });

  it("a Warm-Up step opened after the gate starts its timer at once", async () => {
    const store = makeStore();
    vi.mocked(trainingApi.startTraining).mockResolvedValue(twoStepRoutine());
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue(
      warmUpStepResponse(),
    );
    await startRoutine(store);
    expect(store.warmUpTimer).not.toBeNull();
  });

  it("a second confirm while the first is in flight starts the step once", async () => {
    const store = makeStore();
    vi.mocked(trainingApi.startTraining).mockResolvedValue(twoStepRoutine());
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue(
      warmUpStepResponse(),
    );
    await store.init();
    await Promise.all([
      store.confirmRoutineReady(),
      store.confirmRoutineReady(),
    ]);
    expect(trainingApi.startTrainingStep).toHaveBeenCalledTimes(1);
  });

  it("a failed first step after the gate surfaces the error", async () => {
    const store = makeStore();
    vi.mocked(trainingApi.startTraining).mockResolvedValue(twoStepRoutine());
    vi.mocked(trainingApi.startTrainingStep).mockRejectedValue(
      new Error("offline"),
    );
    await startRoutine(store);
    expect(store.error).not.toBe("");
    expect(store.confirmingReady).toBe(false);
  });

  it("a failed first step keeps the gate up, and a second confirm retries it", async () => {
    const store = makeStore();
    vi.mocked(trainingApi.startTraining).mockResolvedValue(twoStepRoutine());
    vi.mocked(trainingApi.startTrainingStep)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(warmUpStepResponse());
    await startRoutine(store);
    expect(store.routineReady).toBe(false);
    expect(store.error).not.toBe("");
    await store.confirmRoutineReady();
    expect(trainingApi.startTrainingStep).toHaveBeenCalledTimes(2);
    expect(store.routineReady).toBe(true);
    expect(store.error).toBe("");
  });

  it("the gate stays up while the first step is starting", async () => {
    const store = makeStore();
    vi.mocked(trainingApi.startTraining).mockResolvedValue(twoStepRoutine());
    let resolveStart: (
      value: ReturnType<typeof warmUpStepResponse>,
    ) => void = () => {};
    vi.mocked(trainingApi.startTrainingStep).mockReturnValue(
      new Promise((resolve) => {
        resolveStart = resolve;
      }),
    );
    await store.init();
    const confirming = store.confirmRoutineReady();
    expect(store.routineReady).toBe(false);
    expect(store.confirmingReady).toBe(true);
    resolveStart(warmUpStepResponse());
    await confirming;
    expect(store.routineReady).toBe(true);
    expect(store.warmUpEngine).not.toBeNull();
  });

  it("a resumed routine shows the gate, then starts the step it stands on", async () => {
    const store = makeStore();
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue(
      warmUpStepResponse(),
    );
    await store.beginRoutine(twoStepRoutine(), 1);
    expect(trainingApi.startTrainingStep).not.toHaveBeenCalled();
    await store.confirmRoutineReady();
    expect(trainingApi.startTrainingStep).toHaveBeenCalledWith("act-1", 2);
  });

  it("readyGateView() lists every step with its title and duration", async () => {
    const store = makeStore();
    vi.mocked(trainingApi.startTraining).mockResolvedValue(twoStepRoutine());
    await store.init();
    expect(store.readyGateView()).toEqual({
      eyebrow: "2 STEPS · 20 MIN",
      rows: [
        { number: "01", title: "Warm-Up", duration: "10:00" },
        { number: "02", title: "Warm-Up", duration: "10:00" },
      ],
    });
  });

  it("the ready gate and the header stand in with five steps while the routine loads", async () => {
    const store = makeStore();
    store.loading = true;
    expect(store.readyGateView().rows).toHaveLength(5);
    expect(store.headerTitle()).toBe("Routine");
    vi.mocked(trainingApi.startTraining).mockResolvedValue(twoStepRoutine());
    await store.init();
    expect(store.readyGateView().rows).toHaveLength(2);
    expect(store.headerTitle()).toBe("Balanced Training");
  });

  it("stepLoading() is true only between two steps, and ends when the next one opens", async () => {
    const store = makeStore();
    vi.mocked(trainingApi.startTraining).mockResolvedValue(twoStepRoutine());
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue(
      warmUpStepResponse(),
    );
    await store.init();
    expect(store.stepLoading()).toBe(false);
    await store.confirmRoutineReady();
    expect(store.stepLoading()).toBe(false);

    let openNext: (
      value: ReturnType<typeof warmUpStepResponse>,
    ) => void = () => {};
    vi.mocked(trainingApi.startTrainingStep).mockReturnValue(
      new Promise((resolve) => {
        openNext = resolve;
      }),
    );
    store.stepDetail = "LEG 1";
    const advancing = store.completeCurrentStep();
    await vi.waitFor(() => expect(store.stepLoading()).toBe(true));
    expect(store.stepDetail).toBe("");
    openNext(warmUpStepResponse());
    await advancing;
    expect(store.stepLoading()).toBe(false);
  });

  it("stepLoading() gives way to an error, a blocking game and the results", () => {
    const store = makeStore();
    store.routineReady = true;
    expect(store.stepLoading()).toBe(true);
    store.error = "offline";
    expect(store.stepLoading()).toBe(false);
    store.error = "";
    store.blockingSession = { sessionId: "s", startedAt: null };
    expect(store.stepLoading()).toBe(false);
    store.blockingSession = null;
    store.routineFinished = true;
    expect(store.stepLoading()).toBe(false);
  });

  it("the header clock is empty before the gate and shows Warm-Up elapsed time after it", async () => {
    const store = makeStore();
    vi.mocked(trainingApi.startTraining).mockResolvedValue(twoStepRoutine());
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue(
      warmUpStepResponse(),
    );
    await store.init();
    expect(store.headerClock()).toBe("");
    await store.confirmRoutineReady();
    expect(store.headerClockLabel()).toBe("Elapsed");
    expect(store.headerClock()).toBe(store.formattedWarmUpElapsed());
  });

  it("the Warm-Up adapter builds the Warm-Up engine directly from a start-step response", () => {
    const store = makeStore();
    warmUpAdapter.open(
      store,
      { configuration: STEPS[0].configuration } as never,
      0,
    );
    expect(store.warmUpEngine).not.toBeNull();
    expect(store.warmUpEngine!.state().phaseIndex).toBe(0);
    expect(store.warmUpConfiguration).toBe(STEPS[0].configuration);
    expect(store.warmUpTimer).not.toBeNull();
  });

  it("the Warm-Up timer advances the engine through its phase and completes the step at the end", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: STEPS as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "WARM_UP",
      configuration: STEPS[0].configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-09-12T12:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);
    expect(store.warmUpEngine!.state().phaseIndex).toBe(0);
    expect(store.warmUpTimer).not.toBeNull();

    vi.advanceTimersByTime(600_000);
    await vi.runAllTimersAsync();

    expect(globalThis.location.href).toBe("");
    expect(store.routineFinished).toBe(true);
    expect(store.warmUpTimer).toBeNull();
  });

  it("formattedWarmUpElapsed() reports mm:ss as the timer ticks", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: STEPS as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "WARM_UP",
      configuration: STEPS[0].configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const store = makeStore();
    await startRoutine(store);
    vi.advanceTimersByTime(65_000);
    expect(store.formattedWarmUpElapsed()).toBe("1:05");
  });

  it("warmUpDimPath() and the ring follow the running Warm-Up", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: STEPS as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "WARM_UP",
      configuration: STEPS[0].configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const store = makeStore();
    expect(store.warmUpDimPath()).toBe("");
    expect(store.warmUpRingTrack()).toBe("");
    await startRoutine(store);
    vi.advanceTimersByTime(1_000);
    expect(store.warmUpDimPath()).toContain(store.warmUpHighlightPath());
    expect(store.warmUpRingTrack()).not.toBe("");
    expect(store.warmUpRingFill()).not.toBe("");
  });

  it("warmUpSection() reads the running section, what comes after it and the time it has left", async () => {
    const configuration = {
      stepDurationSeconds: 300,
      phases: [
        { name: "Upper", targets: [5, 20, 1], weight: 1 },
        { name: "Bull", targets: [25], weight: 2 },
      ],
    };
    const store = makeStore();
    expect(store.warmUpSection()).toEqual({
      name: "",
      position: "",
      targets: "",
      next: "",
      remaining: "",
    });
    warmUpAdapter.open(store, { configuration } as never, 0);
    vi.advanceTimersByTime(35_000);
    expect(store.warmUpSection()).toEqual({
      name: "Upper",
      position: "SECTION 1 OF 2",
      targets: "5 20 1",
      next: "Bull",
      remaining: "1:05",
    });
    vi.advanceTimersByTime(65_000);
    expect(store.warmUpSection()).toEqual({
      name: "Bull",
      position: "SECTION 2 OF 2",
      targets: "BULL",
      next: "Done",
      remaining: "3:20",
    });
  });

  it("warmUpHighlightPath() reflects the current phase's targets and is empty once there is no engine", () => {
    const store = makeStore();
    expect(store.warmUpHighlightPath()).toBe("");
    warmUpAdapter.open(
      store,
      { configuration: STEPS[0].configuration } as never,
      0,
    );
    expect(store.warmUpHighlightPath()).not.toBe("");
  });

  it("the Warm-Up timer completing advances a multi-step routine into the next step's engine", async () => {
    const nextStep = {
      sequenceNumber: 2,
      exerciseTypeKey: "SWITCHING",
      exerciseRulesetVersionKey: "SWITCHING_V1",
      gameTypeKey: null,
      durationSeconds: 300,
      configuration: {
        targets: [20, 19, 18],
        scoring: { single: 1, double: 2, treble: 3 },
      },
    };
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [STEPS[0], nextStep] as never,
    });
    vi.mocked(trainingApi.startTrainingStep)
      .mockResolvedValueOnce({
        sessionId: "s1",
        exerciseTypeKey: "WARM_UP",
        configuration: STEPS[0].configuration,
        participant: { ref: "pt1", displayName: "Levi" },
      })
      .mockResolvedValueOnce({
        sessionId: "s2",
        exerciseTypeKey: "SWITCHING",
        configuration: nextStep.configuration,
        participant: { ref: "pt2", displayName: "Levi" },
      });
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const store = makeStore();
    await startRoutine(store);

    await vi.advanceTimersByTimeAsync(600_000);

    expect(trainingApi.startTrainingStep).toHaveBeenCalledWith("act-1", 2);
    expect(store.currentStep()?.exerciseTypeKey).toBe("SWITCHING");
    expect(store.switchingEngine).not.toBeNull();
    expect(store.warmUpEngine).toBeNull();
    expect(store.error).toBe("");
  });

  it("completing the Warm-Up step uploads its EXERCISE_SECTION stages", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: STEPS as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "WARM_UP",
      configuration: STEPS[0].configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-09-15T12:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);

    await vi.advanceTimersByTimeAsync(600_000);

    expect(sessionApi.appendBatch).toHaveBeenCalledWith(
      "s1",
      expect.any(String),
      {
        stages: [
          expect.objectContaining({
            stageTypeKey: "EXERCISE_SECTION",
            turns: [],
          }),
        ],
      },
    );
  });

  it("the routine clock starts with the Warm-Up and reports the running step in the header", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: STEPS as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "WARM_UP",
      configuration: STEPS[0].configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const store = makeStore();
    await store.init();
    expect(store.$store.trainingSession.elapsedSeconds).toBe(0);
    expect(store.sessionClock).toBeNull();

    await store.confirmRoutineReady();
    expect(store.headerTitle()).toBe("Warm-Up");
    expect(store.headerSubtitle()).toBe("STEP 1 OF 1");
    vi.advanceTimersByTime(38_000);

    expect(store.sessionClock).not.toBeNull();
    expect(store.$store.trainingSession.elapsedSeconds).toBe(38);
    expect(store.headerTitle()).toBe("Warm-Up");
  });

  it("the routine clock keeps running across a step change, and the header names the new step", async () => {
    const nextStep = {
      sequenceNumber: 2,
      exerciseTypeKey: "SWITCHING",
      exerciseRulesetVersionKey: "SWITCHING_V1",
      gameTypeKey: null,
      durationSeconds: 300,
      configuration: {
        targets: [20, 19, 18],
        scoring: { single: 1, double: 2, treble: 3 },
      },
    };
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [STEPS[0], nextStep] as never,
    });
    vi.mocked(trainingApi.startTrainingStep)
      .mockResolvedValueOnce({
        sessionId: "s1",
        exerciseTypeKey: "WARM_UP",
        configuration: STEPS[0].configuration,
        participant: { ref: "pt1", displayName: "Levi" },
      })
      .mockResolvedValueOnce({
        sessionId: "s2",
        exerciseTypeKey: "SWITCHING",
        configuration: nextStep.configuration,
        participant: { ref: "pt2", displayName: "Levi" },
      });
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const store = makeStore();
    await startRoutine(store);

    await vi.advanceTimersByTimeAsync(601_000);

    expect(store.$store.trainingSession.elapsedSeconds).toBe(601);
    expect(store.headerTitle()).toBe("Switching");
    expect(store.headerSubtitle()).toBe("STEP 2 OF 2");
    store.stopSessionClock();
  });

  it("the header names the next step while that step is still starting", async () => {
    const nextStep = {
      sequenceNumber: 2,
      exerciseTypeKey: "SWITCHING",
      exerciseRulesetVersionKey: "SWITCHING_V1",
      gameTypeKey: null,
      durationSeconds: 300,
      configuration: {
        targets: [20, 19, 18],
        scoring: { single: 1, double: 2, treble: 3 },
      },
    };
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [STEPS[0], nextStep] as never,
    });
    vi.mocked(trainingApi.startTrainingStep)
      .mockResolvedValueOnce(warmUpStepResponse())
      .mockReturnValueOnce(new Promise(() => {}));
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const store = makeStore();
    await startRoutine(store);

    await vi.advanceTimersByTimeAsync(600_000);

    expect(store.adapter).toBeNull();
    expect(store.headerTitle()).toBe("Switching");
    expect(store.headerSubtitle()).toBe("STEP 2 OF 2");
    store.stopSessionClock();
  });

  it("plays a cue on every step change, and none when the first step opens", async () => {
    const nextStep = {
      sequenceNumber: 2,
      exerciseTypeKey: "SWITCHING",
      exerciseRulesetVersionKey: "SWITCHING_V1",
      gameTypeKey: null,
      durationSeconds: 300,
      configuration: {
        targets: [20, 19, 18],
        scoring: { single: 1, double: 2, treble: 3 },
      },
    };
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [STEPS[0], nextStep] as never,
    });
    vi.mocked(trainingApi.startTrainingStep)
      .mockResolvedValueOnce({
        sessionId: "s1",
        exerciseTypeKey: "WARM_UP",
        configuration: STEPS[0].configuration,
        participant: { ref: "pt1", displayName: "Levi" },
      })
      .mockResolvedValueOnce({
        sessionId: "s2",
        exerciseTypeKey: "SWITCHING",
        configuration: nextStep.configuration,
        participant: { ref: "pt2", displayName: "Levi" },
      });
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const store = makeStore();
    await startRoutine(store);
    expect(playAudioCue).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(600_000);

    const stepChangeCues = vi
      .mocked(playAudioCue)
      .mock.calls.filter(([frequency]) => frequency === 660);
    expect(stepChangeCues).toHaveLength(1);
    store.stopSessionClock();
  });

  it("stops the routine clock and marks the header complete once the last step completes", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: STEPS as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "WARM_UP",
      configuration: STEPS[0].configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-09-12T12:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);

    await vi.advanceTimersByTimeAsync(600_000);

    expect(store.sessionClock).toBeNull();
    expect(store.$store.trainingSession.elapsedSeconds).toBe(599);
    expect(store.headerTitle()).toBe("Balanced Training");
    expect(store.headerSubtitle()).toBe("COMPLETE");
  });

  it("surfaces an error instead of freezing on the Warm-Up screen when advancing to the next step fails", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: STEPS as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValueOnce({
      sessionId: "s1",
      exerciseTypeKey: "WARM_UP",
      configuration: STEPS[0].configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.completeSession).mockRejectedValue(
      new Error("network down"),
    );
    const store = makeStore();
    await startRoutine(store);

    await vi.advanceTimersByTimeAsync(600_000);

    expect(store.error).not.toBe("");
  });
});

const SWITCHING_STEP = {
  sequenceNumber: 2,
  exerciseTypeKey: "SWITCHING",
  exerciseRulesetVersionKey: "SWITCHING_V1",
  gameTypeKey: null,
  durationSeconds: 300,
  configuration: {
    targets: [20, 19, 18],
    scoring: { single: 1, double: 2, treble: 3 },
  },
};

function stubAudioContext(): void {
  vi.stubGlobal(
    "AudioContext",
    vi.fn().mockImplementation(function () {
      return {
        createOscillator: () => ({
          connect: vi.fn(),
          frequency: {},
          start: vi.fn(),
          stop: vi.fn(),
        }),
        createGain: () => ({
          connect: vi.fn(),
          gain: {
            setValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn(),
          },
        }),
        destination: {},
        currentTime: 0,
      };
    }),
  );
}

describe("routinePlay — Switching", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("startCurrentStep() for SWITCHING builds the dart engine and starts the countdown", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [SWITCHING_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "SWITCHING",
      configuration: SWITCHING_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const store = makeStore();
    await startRoutine(store);
    expect(store.switchingEngine).not.toBeNull();
    expect(store.switchingEngine!.state().currentTargetNumber).toBe(20);
  });

  it("recordSwitchingDart() folds the dart into the engine", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [SWITCHING_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "SWITCHING",
      configuration: SWITCHING_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const store = makeStore();
    await startRoutine(store);
    store.recordSwitchingDart({
      hitTargetNumber: 20,
      hitZoneKey: "SINGLE",
      locationX: 0,
      locationY: 0,
    });
    expect(store.switchingEngine!.state().dartsThrown).toBe(1);
  });

  it("startCurrentStep() for SWITCHING starts a countdown that ticks stepRemainingSeconds", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [SWITCHING_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "SWITCHING",
      configuration: SWITCHING_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const store = makeStore();
    await startRoutine(store);
    expect(store.stepRemainingSeconds).toBe(300);
    vi.advanceTimersByTime(5_000);
    expect(store.stepRemainingSeconds).toBe(295);
  });

  it("formattedStepRemaining() renders m:ss", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [SWITCHING_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "SWITCHING",
      configuration: SWITCHING_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const store = makeStore();
    await startRoutine(store);
    vi.advanceTimersByTime(19_000);
    expect(store.formattedStepRemaining()).toBe("4:41");
    vi.advanceTimersByTime(281_000);
    expect(store.formattedStepRemaining()).toBe("0:00");
  });

  it("the header clock counts the scored step down", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [SWITCHING_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "SWITCHING",
      configuration: SWITCHING_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const store = makeStore();
    await startRoutine(store);
    vi.advanceTimersByTime(19_000);
    expect(store.headerClockLabel()).toBe("Step time remaining");
    expect(store.headerClock()).toBe(store.formattedStepRemaining());
    expect(store.headerClock()).toBe("4:41");
  });

  it("completeCurrentStep() stops the step timer", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [SWITCHING_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "SWITCHING",
      configuration: SWITCHING_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-09-14T12:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);
    await store.completeCurrentStep();
    expect(store.stepTimer).toBeNull();
    const afterStop = store.stepRemainingSeconds;
    vi.advanceTimersByTime(10_000);
    expect(store.stepRemainingSeconds).toBe(afterStop);
  });

  it("the armed deadline expires the engine and completes the step", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [SWITCHING_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "SWITCHING",
      configuration: SWITCHING_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-09-12T12:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);
    await vi.advanceTimersByTimeAsync(300_000);
    expect(sessionApi.appendBatch).toHaveBeenCalled();
  });

  it("names the API error code when the step's upload fails", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [SWITCHING_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "SWITCHING",
      configuration: SWITCHING_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const store = makeStore();
    await startRoutine(store);
    vi.mocked(sessionApi.appendBatch).mockRejectedValueOnce(
      Object.assign(new Error("Batch rejected"), { code: "INTERNAL_ERROR" }),
    );
    store.recordSwitchingDart({
      hitTargetNumber: 20,
      hitZoneKey: "TREBLE",
      locationX: 0,
      locationY: -103,
    });
    await store.completeCurrentStep();
    expect(store.error).toBe(
      "Could not continue to the next step (INTERNAL_ERROR). Try again.",
    );
  });

  it("includes the request id when the API error carries one, so a generically-classified INTERNAL_ERROR can be traced in server logs", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [SWITCHING_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "SWITCHING",
      configuration: SWITCHING_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const store = makeStore();
    await startRoutine(store);
    vi.mocked(sessionApi.appendBatch).mockRejectedValueOnce(
      Object.assign(new Error("Batch rejected"), {
        code: "INTERNAL_ERROR",
        requestId: "req-77",
      }),
    );
    store.recordSwitchingDart({
      hitTargetNumber: 20,
      hitZoneKey: "TREBLE",
      locationX: 0,
      locationY: -103,
    });
    await store.completeCurrentStep();
    expect(store.error).toBe(
      "Could not continue to the next step (INTERNAL_ERROR, req-77). Try again.",
    );
  });

  it("switchingPoints() and switchingTargetLabel() read the engine's derived state", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [SWITCHING_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "SWITCHING",
      configuration: SWITCHING_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const store = makeStore();
    await startRoutine(store);
    expect(store.switchingPoints()).toBe(0);
    expect(store.switchingTargetLabel()).toBe("20");
    store.recordSwitchingDart({
      hitTargetNumber: 20,
      hitZoneKey: "TREBLE",
      locationX: 0,
      locationY: -103,
    });
    expect(store.switchingPoints()).toBe(3);
    expect(store.switchingTargetLabel()).toBe("19");
    expect(store.dartsThrown()).toBe(1);
  });

  it("switchingSequence() lists the step's targets in order", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [SWITCHING_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "SWITCHING",
      configuration: SWITCHING_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const store = makeStore();
    expect(store.switchingSequence()).toBe("");
    await startRoutine(store);
    expect(store.switchingSequence()).toBe("20 19 18");
  });

  it("switchingSequence() shows the six-target page holding the current target", async () => {
    const configuration = {
      ...SWITCHING_STEP.configuration,
      targets: [20, 19, 18, 17, 16, 15, 14, 13],
    };
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [{ ...SWITCHING_STEP, configuration }] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "SWITCHING",
      configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const store = makeStore();
    await startRoutine(store);
    expect(store.switchingSequence()).toBe("20 19 18 17 16 15");
    expect(store.switchingChipIndex()).toBe(0);
    for (let i = 0; i < 6; i++) {
      store.recordSwitchingDart({
        hitTargetNumber: 20,
        hitZoneKey: "SINGLE",
        locationX: 0,
        locationY: -120,
      });
    }
    expect(store.switchingSequence()).toBe("14 13");
    expect(store.switchingChipIndex()).toBe(0);
    store.recordSwitchingDart({
      hitTargetNumber: 20,
      hitZoneKey: "SINGLE",
      locationX: 0,
      locationY: -120,
    });
    expect(store.switchingChipIndex()).toBe(1);
  });

  it("previewSegments() marks an on-target dart hit and an off-target dart miss", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [SWITCHING_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "SWITCHING",
      configuration: SWITCHING_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const store = makeStore();
    await startRoutine(store);
    expect(store.previewSegments()).toEqual([
      { status: "empty", label: "20" },
      { status: "empty", label: "19" },
      { status: "empty", label: "18" },
    ]);
    store.recordSwitchingDart({
      hitTargetNumber: 20,
      hitZoneKey: "SINGLE",
      locationX: 0,
      locationY: -120,
    });
    store.recordSwitchingDart({
      hitTargetNumber: 7,
      hitZoneKey: "SINGLE",
      locationX: 0,
      locationY: 120,
    });
    expect(store.previewSegments()).toEqual([
      { status: "hit", label: "20" },
      { status: "miss" },
      { status: "empty", label: "18" },
    ]);
  });
});

const DOUBLE_PATTERN_STEP = {
  sequenceNumber: 3,
  exerciseTypeKey: "DOUBLE_PATTERN",
  exerciseRulesetVersionKey: "DOUBLE_PATTERN_V1",
  gameTypeKey: null,
  durationSeconds: 300,
  configuration: { patterns: [[20, 10, 5]] },
};

describe("routinePlay — Double Pattern", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("startCurrentStep() for DOUBLE_PATTERN builds the dart engine and starts the countdown", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [DOUBLE_PATTERN_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "DOUBLE_PATTERN",
      configuration: DOUBLE_PATTERN_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const store = makeStore();
    await startRoutine(store);
    expect(store.doublePatternEngine).not.toBeNull();
    expect(store.doublePatternEngine).toBeDefined();
    expect(store.doublePatternEngine!.state().currentDoubleNumber).toBe(20);
  });

  it("visitMarkers() reads from doublePatternEngine when that is the active step", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [DOUBLE_PATTERN_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "DOUBLE_PATTERN",
      configuration: DOUBLE_PATTERN_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const store = makeStore();
    await startRoutine(store);
    store.recordDoublePatternDart({
      hitTargetNumber: 20,
      hitZoneKey: "DOUBLE",
      locationX: 0,
      locationY: 0,
    });
    expect(store.visitMarkers()).toHaveLength(1);
    expect(store.doublePatternEngine!.state().totalPoints).toBe(1);
  });

  it("doublePatternPoints() and doublePatternLabel() read the engine's derived state", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [DOUBLE_PATTERN_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "DOUBLE_PATTERN",
      configuration: DOUBLE_PATTERN_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const store = makeStore();
    await startRoutine(store);
    expect(store.doublePatternLabel()).toBe("D20");
    expect(store.doublePatternChipIndex()).toBe(0);
    expect(store.doublePatternPoints()).toBe(0);
    store.recordDoublePatternDart({
      hitTargetNumber: 20,
      hitZoneKey: "DOUBLE",
      locationX: 0,
      locationY: -166,
    });
    expect(store.doublePatternPoints()).toBe(1);
    expect(store.doublePatternLabel()).toBe("D10");
    expect(store.doublePatternChipIndex()).toBe(1);
    expect(store.dartsThrown()).toBe(1);
  });

  it("doublePatternSequence() lists the current pattern's doubles", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [DOUBLE_PATTERN_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "DOUBLE_PATTERN",
      configuration: DOUBLE_PATTERN_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const store = makeStore();
    expect(store.doublePatternSequence()).toBe("");
    await startRoutine(store);
    expect(store.doublePatternSequence()).toBe("D20 D10 D5");
  });

  it("previewSegments() and doublePatternSequence() follow the pattern across visits", async () => {
    const twoPatterns = {
      patterns: [
        [16, 8],
        [20, 10, 5],
      ],
    };
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [{ ...DOUBLE_PATTERN_STEP, configuration: twoPatterns }] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "DOUBLE_PATTERN",
      configuration: twoPatterns,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const store = makeStore();
    await startRoutine(store);
    expect(store.doublePatternSequence()).toBe("D16 D8");
    expect(store.previewSegments()).toEqual([
      { status: "empty", label: "D16" },
      { status: "empty", label: "D8" },
    ]);

    store.recordDoublePatternDart({
      hitTargetNumber: 16,
      hitZoneKey: "DOUBLE",
      locationX: 0,
      locationY: -166,
    });
    store.recordDoublePatternDart({
      hitTargetNumber: 8,
      hitZoneKey: "DOUBLE",
      locationX: 0,
      locationY: -166,
    });
    expect(store.previewSegments()).toEqual([
      { status: "hit", label: "D16" },
      { status: "hit", label: "D8" },
    ]);
    expect(store.doublePatternSequence()).toBe("D20 D10 D5");

    store.recordDoublePatternDart({
      hitTargetNumber: 20,
      hitZoneKey: "DOUBLE",
      locationX: 0,
      locationY: -166,
    });
    expect(store.previewSegments()).toEqual([
      { status: "hit", label: "D20" },
      { status: "empty", label: "D10" },
      { status: "empty", label: "D5" },
    ]);
    expect(store.doublePatternSequence()).toBe("D20 D10 D5");
  });

  it("previewSegments() counts only the double as a hit", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [DOUBLE_PATTERN_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "DOUBLE_PATTERN",
      configuration: DOUBLE_PATTERN_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const store = makeStore();
    await startRoutine(store);
    store.recordDoublePatternDart({
      hitTargetNumber: 20,
      hitZoneKey: "DOUBLE",
      locationX: 0,
      locationY: -166,
    });
    store.recordDoublePatternDart({
      hitTargetNumber: 10,
      hitZoneKey: "SINGLE",
      locationX: 120,
      locationY: 40,
    });
    expect(store.previewSegments()).toEqual([
      { status: "hit", label: "D20" },
      { status: "miss" },
      { status: "empty", label: "D5" },
    ]);
  });
});

const TARGET_SCORING_STEP = {
  sequenceNumber: 1,
  exerciseTypeKey: "TARGET_SCORING",
  exerciseRulesetVersionKey: "TARGET_SCORING_V1",
  gameTypeKey: null,
  gameRulesetVersionKey: null,
  durationSeconds: 600,
  configuration: { targets: [20, 25] },
};

describe("routinePlay — Target Scoring", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [TARGET_SCORING_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "TARGET_SCORING",
      configuration: TARGET_SCORING_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("startCurrentStep() builds the engine and its readouts start empty", async () => {
    const store = makeStore();
    await startRoutine(store);

    expect(store.targetScoringEngine).not.toBeNull();
    expect(store.targetScoringTargetLabel()).toBe("20");
    expect(store.targetScoringChain()).toBe(0);
    expect(store.targetScoringBestChain()).toBe(0);
    expect(store.targetScoringMarkToBeat()).toBeNull();
    expect(store.stepRemainingSeconds).toBe(600);
  });

  it("the readouts follow the chain, the target change and the mark to beat", async () => {
    const store = makeStore();
    await startRoutine(store);

    store.recordTargetScoringDart({
      hitTargetNumber: 20,
      hitZoneKey: "TREBLE",
      locationX: 0,
      locationY: -100,
    });
    expect(store.targetScoringChain()).toBe(3);
    expect(store.dartsThrown()).toBe(1);

    store.recordTargetScoringDart({
      hitTargetNumber: null,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });
    expect(store.targetScoringTargetLabel()).toBe("Bull");
    expect(store.targetScoringChain()).toBe(0);
    expect(store.targetScoringBestChain()).toBe(3);

    store.recordTargetScoringDart({
      hitTargetNumber: 25,
      hitZoneKey: "OUTER_BULL",
      locationX: 0,
      locationY: 0,
    });
    store.recordTargetScoringDart({
      hitTargetNumber: null,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });
    expect(store.targetScoringTargetLabel()).toBe("20");
    expect(store.targetScoringMarkToBeat()).toBe(3);
  });

  it("previewSegments() marks a double on the target as a miss", async () => {
    const store = makeStore();
    await startRoutine(store);

    store.recordTargetScoringDart({
      hitTargetNumber: 20,
      hitZoneKey: "SINGLE",
      locationX: 0,
      locationY: -120,
    });
    store.recordTargetScoringDart({
      hitTargetNumber: 20,
      hitZoneKey: "DOUBLE",
      locationX: 0,
      locationY: -166,
    });

    expect(store.previewSegments()).toEqual([
      { status: "hit", label: "20" },
      { status: "miss" },
      { status: "empty", label: "Bull" },
    ]);
  });

  it("the step deadline expires the engine and uploads its darts", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockResolvedValue(undefined as never);
    vi.mocked(sessionApi.completeSession).mockResolvedValue(undefined as never);
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-09-23T12:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);
    store.recordTargetScoringDart({
      hitTargetNumber: 20,
      hitZoneKey: "TREBLE",
      locationX: 0,
      locationY: -100,
    });

    await vi.advanceTimersByTimeAsync(600_000);

    expect(sessionApi.appendBatch).toHaveBeenCalled();
    expect(store.stepSummaries[0]).toMatchObject({
      stepKey: "TARGET_SCORING",
    });
  });
});

const SWITCHING_CHAIN_STEP = {
  sequenceNumber: 1,
  exerciseTypeKey: "SWITCHING",
  exerciseRulesetVersionKey: "SWITCHING_CHAIN_V1",
  gameTypeKey: null,
  gameRulesetVersionKey: null,
  durationSeconds: 600,
  configuration: { targets: [20, 19, 25] },
};

describe("routinePlay — Switching Chain", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [SWITCHING_CHAIN_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "SWITCHING",
      configuration: SWITCHING_CHAIN_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("resolves the Chain adapter off the step's ruleset, not the Switching type", async () => {
    const store = makeStore();
    await startRoutine(store);

    expect(store.adapter?.panel).toBe("switching-chain");
    expect(store.switchingEngine).toBeNull();
  });

  it("startCurrentStep() builds the engine and its readouts start empty", async () => {
    const store = makeStore();
    await startRoutine(store);

    expect(store.switchingChainEngine).not.toBeNull();
    expect(store.switchingChainTargetLabel()).toBe("20");
    expect(store.switchingChainChipIndex()).toBe(0);
    expect(store.switchingChainChain()).toBe(0);
    expect(store.switchingChainBestChain()).toBe(0);
    expect(store.switchingChainMarkToBeat()).toBeNull();
    expect(store.stepRemainingSeconds).toBe(600);
  });

  it("the readouts follow each hit's switch, the restart and the mark to beat", async () => {
    const store = makeStore();
    await startRoutine(store);

    store.recordSwitchingChainDart({
      hitTargetNumber: 20,
      hitZoneKey: "TREBLE",
      locationX: 0,
      locationY: -100,
    });
    store.recordSwitchingChainDart({
      hitTargetNumber: 19,
      hitZoneKey: "SINGLE",
      locationX: 0,
      locationY: 120,
    });
    expect(store.switchingChainTargetLabel()).toBe("Bull");
    expect(store.switchingChainChipIndex()).toBe(2);
    expect(store.switchingChainChain()).toBe(4);
    expect(store.dartsThrown()).toBe(2);

    store.recordSwitchingChainDart({
      hitTargetNumber: null,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });
    expect(store.switchingChainTargetLabel()).toBe("20");
    expect(store.switchingChainChipIndex()).toBe(0);
    expect(store.switchingChainChain()).toBe(0);
    expect(store.switchingChainBestChain()).toBe(4);
    expect(store.switchingChainMarkToBeat()).toBe(4);
  });

  it("exerciseVisitLabels() re-aims the open visit's empty slot after a mid-visit miss", async () => {
    const store = makeStore();
    await startRoutine(store);
    expect(store.exerciseVisitLabels(0)).toEqual(["20", "19", "Bull"]);

    store.recordSwitchingChainDart({
      hitTargetNumber: 20,
      hitZoneKey: "TREBLE",
      locationX: 0,
      locationY: -100,
    });
    store.recordSwitchingChainDart({
      hitTargetNumber: null,
      hitZoneKey: "MISS",
      locationX: null,
      locationY: null,
    });

    expect(store.exerciseVisitLabels(0)[2]).toBe("20");
    expect(
      store.judgeExerciseDart(
        store.activeDartEngine()!.facts().turns[0].darts[0],
      ),
    ).toBe("hit");
  });

  it("switchingChainSequence() lists the step's targets, the bull as Bull", async () => {
    const store = makeStore();
    expect(store.switchingChainSequence()).toBe("");
    await startRoutine(store);

    expect(store.switchingChainSequence()).toBe("20 19 Bull");
  });

  it("previewSegments() marks each dart against its own target", async () => {
    const store = makeStore();
    await startRoutine(store);

    store.recordSwitchingChainDart({
      hitTargetNumber: 20,
      hitZoneKey: "SINGLE",
      locationX: 0,
      locationY: -120,
    });
    store.recordSwitchingChainDart({
      hitTargetNumber: 19,
      hitZoneKey: "DOUBLE",
      locationX: 0,
      locationY: 166,
    });

    expect(store.previewSegments()).toEqual([
      { status: "hit", label: "20" },
      { status: "miss" },
      { status: "empty", label: "20" },
    ]);
  });

  it("the step deadline expires the engine and uploads its darts", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockResolvedValue(undefined as never);
    vi.mocked(sessionApi.completeSession).mockResolvedValue(undefined as never);
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-09-23T12:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);
    store.recordSwitchingChainDart({
      hitTargetNumber: 20,
      hitZoneKey: "TREBLE",
      locationX: 0,
      locationY: -100,
    });

    await vi.advanceTimersByTimeAsync(600_000);

    expect(sessionApi.appendBatch).toHaveBeenCalled();
    expect(store.stepSummaries[0]).toMatchObject({
      stepKey: "SWITCHING:CHAIN",
    });
  });
});

const SCORE_THRESHOLD_STEP = {
  sequenceNumber: 1,
  exerciseTypeKey: "SCORE_THRESHOLD",
  exerciseRulesetVersionKey: "SCORE_THRESHOLD_V1",
  gameTypeKey: null,
  gameRulesetVersionKey: null,
  durationSeconds: 600,
  configuration: { threshold: 65 },
};

describe("routinePlay — 65 or More", () => {
  const T20 = {
    hitTargetNumber: 20,
    hitZoneKey: "TREBLE" as const,
    locationX: 0,
    locationY: -100,
  };
  const MISS = {
    hitTargetNumber: null,
    hitZoneKey: "MISS" as const,
    locationX: null,
    locationY: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [SCORE_THRESHOLD_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "SCORE_THRESHOLD",
      configuration: SCORE_THRESHOLD_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("startCurrentStep() builds the engine and its readouts start empty", async () => {
    const store = makeStore();
    await startRoutine(store);

    expect(store.scoreThresholdEngine).not.toBeNull();
    expect(store.scoreThresholdBeats()).toBe(0);
    expect(store.scoreThresholdVisits()).toBe(0);
    expect(store.scoreThresholdVisitTotal()).toBe(0);
    expect(store.scoreThresholdLastVisitTotal()).toBeNull();
    expect(store.scoreThresholdBeatRate()).toBe("—");
    expect(store.stepRemainingSeconds).toBe(600);
  });

  it("the readouts follow the running visit and each judged visit", async () => {
    const store = makeStore();
    await startRoutine(store);

    store.recordScoreThresholdDart(T20);
    store.recordScoreThresholdDart(T20);
    expect(store.scoreThresholdVisitTotal()).toBe(120);
    expect(store.scoreThresholdVisits()).toBe(0);

    store.recordScoreThresholdDart(MISS);
    expect(store.scoreThresholdBeats()).toBe(1);
    expect(store.scoreThresholdVisits()).toBe(1);
    expect(store.scoreThresholdLastVisitTotal()).toBe(120);
    expect(store.scoreThresholdVisitTotal()).toBe(0);
    expect(store.scoreThresholdBeatRate()).toBe("100.00%");
    expect(store.dartsThrown()).toBe(3);
  });

  it("previewSegments() captions a single with its number as a value", async () => {
    const store = makeStore();
    await startRoutine(store);

    store.recordScoreThresholdDart({
      hitTargetNumber: 20,
      hitZoneKey: "SINGLE",
      locationX: 0,
      locationY: -120,
    });

    expect(store.previewSegments()[0]).toEqual({
      status: "value",
      label: "20",
    });
  });

  it("previewSegments() marks a dart on the board as a value and off it as miss", async () => {
    const store = makeStore();
    await startRoutine(store);

    store.recordScoreThresholdDart(T20);
    store.recordScoreThresholdDart(MISS);

    expect(store.previewSegments()).toEqual([
      { status: "value", label: "T20" },
      { status: "miss" },
      { status: "empty" },
    ]);
  });

  it("the step deadline expires the engine and uploads its darts", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockResolvedValue(undefined as never);
    vi.mocked(sessionApi.completeSession).mockResolvedValue(undefined as never);
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-09-23T12:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);
    store.recordScoreThresholdDart(T20);

    await vi.advanceTimersByTimeAsync(600_000);

    expect(sessionApi.appendBatch).toHaveBeenCalled();
    expect(store.stepSummaries[0]).toMatchObject({
      stepKey: "SCORE_THRESHOLD",
    });
  });
});

const GAME_STEP = {
  sequenceNumber: 4,
  exerciseTypeKey: "GAME",
  exerciseRulesetVersionKey: null,
  gameTypeKey: "TUOD",
  gameRulesetVersionKey: "TUOD_V1",
  durationSeconds: 600,
  configuration: {
    starting_target: 41,
    finish_bonus: 10,
    miss_penalty: 1,
    duration_type: "MINUTES",
    duration_value: 10,
    max_darts_per_turn: 3,
  },
};

const BULLSEYE_CHECKOUT_STEP = {
  sequenceNumber: 1,
  exerciseTypeKey: "BULLSEYE_CHECKOUT",
  exerciseRulesetVersionKey: "BULLSEYE_CHECKOUT_V1",
  gameTypeKey: null,
  gameRulesetVersionKey: null,
  durationSeconds: 600,
  configuration: { startScore: 81 },
};

describe("routinePlay — Bullseye Checkouts", () => {
  const S19 = {
    hitTargetNumber: 19,
    hitZoneKey: "SINGLE" as const,
    locationX: 0,
    locationY: -100,
  };
  const S12 = {
    hitTargetNumber: 12,
    hitZoneKey: "SINGLE" as const,
    locationX: 0,
    locationY: -100,
  };
  const BULL = {
    hitTargetNumber: 25,
    hitZoneKey: "INNER_BULL" as const,
    locationX: 0,
    locationY: 0,
  };
  const OUTER = {
    hitTargetNumber: 25,
    hitZoneKey: "OUTER_BULL" as const,
    locationX: 0,
    locationY: 10,
  };
  const MISS = {
    hitTargetNumber: null,
    hitZoneKey: "MISS" as const,
    locationX: null,
    locationY: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [BULLSEYE_CHECKOUT_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "BULLSEYE_CHECKOUT",
      configuration: BULLSEYE_CHECKOUT_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("startCurrentStep() builds the engine and its readouts start empty", async () => {
    const store = makeStore();
    await startRoutine(store);

    expect(store.bullseyeCheckoutEngine).not.toBeNull();
    expect(store.bullseyeCheckoutCheckouts()).toBe(0);
    expect(store.bullseyeCheckoutVisits()).toBe(0);
    expect(store.bullseyeCheckoutLeft()).toBe(81);
    expect(store.bullseyeCheckoutLastResult()).toBe("—");
    expect(store.bullseyeCheckoutRate()).toBe("—");
    expect(store.stepRemainingSeconds).toBe(600);
  });

  it("the readouts follow the setup and each judged visit", async () => {
    const store = makeStore();
    await startRoutine(store);

    store.recordBullseyeCheckoutDart(S19);
    store.recordBullseyeCheckoutDart(S12);
    expect(store.bullseyeCheckoutLeft()).toBe(50);
    expect(store.bullseyeCheckoutVisits()).toBe(0);

    store.recordBullseyeCheckoutDart(BULL);
    expect(store.bullseyeCheckoutCheckouts()).toBe(1);
    expect(store.bullseyeCheckoutVisits()).toBe(1);
    expect(store.bullseyeCheckoutLastResult()).toBe("✓");
    expect(store.bullseyeCheckoutLeft()).toBe(81);
    expect(store.bullseyeCheckoutRate()).toBe("100.00%");

    [S19, S12, OUTER].forEach((d) => store.recordBullseyeCheckoutDart(d));
    expect(store.bullseyeCheckoutLastResult()).toBe("✗");
    expect(store.dartsThrown()).toBe(6);
  });

  it("previewSegments() marks setup darts on the board as values and dart 3 hit only on the bullseye", async () => {
    const store = makeStore();
    await startRoutine(store);

    store.recordBullseyeCheckoutDart(S19);
    store.recordBullseyeCheckoutDart(MISS);
    expect(store.previewSegments()).toEqual([
      { status: "value", label: "19" },
      { status: "miss" },
      { status: "empty" },
    ]);

    store.recordBullseyeCheckoutDart(OUTER);
    expect(store.previewSegments()[2]).toEqual({ status: "miss" });
  });

  it("previewSegments() marks the bullseye on dart 3 as hit", async () => {
    const store = makeStore();
    await startRoutine(store);

    [S19, S12, BULL].forEach((d) => store.recordBullseyeCheckoutDart(d));

    expect(store.previewSegments()[2]).toEqual({
      status: "hit",
      label: "BULL",
    });
  });

  it("the step deadline expires the engine and uploads its darts", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockResolvedValue(undefined as never);
    vi.mocked(sessionApi.completeSession).mockResolvedValue(undefined as never);
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-09-24T12:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);
    store.recordBullseyeCheckoutDart(S19);

    await vi.advanceTimersByTimeAsync(600_000);

    expect(sessionApi.appendBatch).toHaveBeenCalled();
    expect(store.stepSummaries[0]).toMatchObject({
      stepKey: "BULLSEYE_CHECKOUT",
    });
  });
});

const BULL_UP_STEP = {
  sequenceNumber: 1,
  exerciseTypeKey: "BULL_UP",
  exerciseRulesetVersionKey: "BULL_UP_V1",
  gameTypeKey: null,
  gameRulesetVersionKey: null,
  durationSeconds: 300,
  configuration: {},
};

describe("routinePlay — Bull Up Practice", () => {
  const S20 = {
    hitTargetNumber: 20,
    hitZoneKey: "SINGLE" as const,
    locationX: 0,
    locationY: -100,
  };
  const BULL = {
    hitTargetNumber: 25,
    hitZoneKey: "INNER_BULL" as const,
    locationX: 0,
    locationY: 0,
  };
  const OUTER = {
    hitTargetNumber: 25,
    hitZoneKey: "OUTER_BULL" as const,
    locationX: 0,
    locationY: 10,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [BULL_UP_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "BULL_UP",
      configuration: BULL_UP_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("startCurrentStep() builds the engine and its readouts start empty", async () => {
    const store = makeStore();
    await startRoutine(store);

    expect(store.bullUpEngine).not.toBeNull();
    expect(store.bullUpThrows()).toBe(0);
    expect(store.bullUpBullseyes()).toBe(0);
    expect(store.bullUpBulls()).toBe(0);
    expect(store.bullUpLastResult()).toBe("—");
    expect(store.bullUpBullseyeRate()).toBe("—");
    expect(store.bullUpBullRate()).toBe("—");
    expect(store.stepRemainingSeconds).toBe(300);
  });

  it("the readouts follow each throw", async () => {
    const store = makeStore();
    await startRoutine(store);

    store.recordBullUpDart(BULL);
    expect(store.bullUpBullseyes()).toBe(1);
    expect(store.bullUpBulls()).toBe(1);
    expect(store.bullUpLastResult()).toBe("Bullseye");
    expect(store.bullUpBullseyeRate()).toBe("100%");

    store.recordBullUpDart(OUTER);
    expect(store.bullUpBulls()).toBe(2);
    expect(store.bullUpLastResult()).toBe("Outer bull");
    expect(store.bullUpBullRate()).toBe("100%");

    store.recordBullUpDart(S20);
    expect(store.bullUpLastResult()).toBe("Miss");
    expect(store.bullUpThrows()).toBe(3);
    expect(store.bullUpBullseyeRate()).toBe("33%");
    expect(store.dartsThrown()).toBe(3);
  });

  it("previewSegments() is one slot naming the next throw", async () => {
    const store = makeStore();
    await startRoutine(store);

    expect(store.previewSegments()).toEqual([
      { status: "empty", label: "THROW 1" },
    ]);
    store.recordBullUpDart(BULL);
    expect(store.previewSegments()).toEqual([
      { status: "empty", label: "THROW 2" },
    ]);
    store.recordBullUpDart(OUTER);
    store.recordBullUpDart(S20);
    expect(store.previewSegments()).toEqual([
      { status: "empty", label: "THROW 4" },
    ]);
  });

  it("the step deadline expires the engine and uploads its darts", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockResolvedValue(undefined as never);
    vi.mocked(sessionApi.completeSession).mockResolvedValue(undefined as never);
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-09-24T12:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);
    store.recordBullUpDart(BULL);

    await vi.advanceTimersByTimeAsync(300_000);

    expect(sessionApi.appendBatch).toHaveBeenCalled();
    expect(store.stepSummaries[0]).toMatchObject({ stepKey: "BULL_UP" });
  });
});

const CHECKOUT_SEQUENCE_STEP = {
  sequenceNumber: 1,
  exerciseTypeKey: "CHECKOUT_SEQUENCE",
  exerciseRulesetVersionKey: "CHECKOUT_SEQUENCE_V1",
  gameTypeKey: null,
  gameRulesetVersionKey: null,
  durationSeconds: 1800,
  configuration: { firstOutshot: 61, lastOutshot: 100, dartLimit: 6 },
};

describe("routinePlay — Catch 40", () => {
  const S20 = {
    hitTargetNumber: 20,
    hitZoneKey: "SINGLE" as const,
    locationX: 0,
    locationY: -100,
  };
  const T15 = {
    hitTargetNumber: 15,
    hitZoneKey: "TREBLE" as const,
    locationX: 0,
    locationY: -100,
  };
  const D8 = {
    hitTargetNumber: 8,
    hitZoneKey: "DOUBLE" as const,
    locationX: 0,
    locationY: -100,
  };
  const MISS = {
    hitTargetNumber: null,
    hitZoneKey: "MISS" as const,
    locationX: null,
    locationY: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [CHECKOUT_SEQUENCE_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "CHECKOUT_SEQUENCE",
      configuration: CHECKOUT_SEQUENCE_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("startCurrentStep() builds the engine and its readouts start at 61", async () => {
    const store = makeStore();
    await startRoutine(store);

    expect(store.checkoutSequenceEngine).not.toBeNull();
    expect(store.checkoutSequencePoints()).toBe(0);
    expect(store.checkoutSequenceOutshot()).toBe("61");
    expect(store.checkoutSequenceLeft()).toBe(61);
    expect(store.checkoutSequenceAttemptDart()).toBe(0);
    expect(store.checkoutSequenceLastResult()).toBe("—");
    expect(store.checkoutSequenceCheckouts()).toBe(0);
    expect(store.stepRemainingSeconds).toBe(1800);
  });

  it("the readouts follow each dart and each resolved attempt", async () => {
    const store = makeStore();
    await startRoutine(store);

    store.recordCheckoutSequenceDart(T15);
    expect(store.checkoutSequenceLeft()).toBe(16);
    expect(store.checkoutSequenceAttemptDart()).toBe(1);

    store.recordCheckoutSequenceDart(D8);
    expect(store.checkoutSequencePoints()).toBe(3);
    expect(store.checkoutSequenceLastResult()).toBe("+3");
    expect(store.checkoutSequenceCheckouts()).toBe(1);
    expect(store.checkoutSequenceOutshot()).toBe("62");
    expect(store.checkoutSequenceLeft()).toBe(62);

    Array.from({ length: 6 }, () => MISS).forEach((d) =>
      store.recordCheckoutSequenceDart(d),
    );
    expect(store.checkoutSequenceLastResult()).toBe("0");
    expect(store.dartsThrown()).toBe(8);
  });

  it("previewSegments() marks a dart on the board as a value and off it as miss", async () => {
    const store = makeStore();
    await startRoutine(store);

    store.recordCheckoutSequenceDart(S20);
    store.recordCheckoutSequenceDart(MISS);
    expect(store.previewSegments()).toEqual([
      { status: "value", label: "20" },
      { status: "miss" },
      { status: "empty" },
    ]);
  });

  it("completes the step once the last outshot is attempted, before the deadline", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockResolvedValue(undefined as never);
    vi.mocked(sessionApi.completeSession).mockResolvedValue(undefined as never);
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-10-06T12:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);

    Array.from({ length: 240 }, () => MISS).forEach((d) =>
      store.recordCheckoutSequenceDart(d),
    );
    await vi.advanceTimersByTimeAsync(0);

    expect(sessionApi.appendBatch).toHaveBeenCalled();
    expect(store.stepSummaries[0]).toMatchObject({
      stepKey: "CHECKOUT_SEQUENCE",
    });
  });

  it("the step deadline expires the engine and uploads its darts", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockResolvedValue(undefined as never);
    vi.mocked(sessionApi.completeSession).mockResolvedValue(undefined as never);
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-10-06T12:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);
    store.recordCheckoutSequenceDart(S20);

    await vi.advanceTimersByTimeAsync(1_800_000);

    expect(sessionApi.appendBatch).toHaveBeenCalled();
    expect(store.stepSummaries[0]).toMatchObject({
      stepKey: "CHECKOUT_SEQUENCE",
    });
  });
});

const RANDOM_CHECKOUT_STEP = {
  sequenceNumber: 1,
  exerciseTypeKey: "RANDOM_CHECKOUT",
  exerciseRulesetVersionKey: "RANDOM_CHECKOUT_V1",
  gameTypeKey: null,
  gameRulesetVersionKey: null,
  durationSeconds: 600,
  configuration: { minStart: 40, maxStart: 170, drawSeed: 774 },
};

describe("routinePlay — Random Checkout", () => {
  const S20 = {
    hitTargetNumber: 20,
    hitZoneKey: "SINGLE" as const,
    locationX: 0,
    locationY: -100,
  };
  const D20 = {
    hitTargetNumber: 20,
    hitZoneKey: "DOUBLE" as const,
    locationX: 0,
    locationY: -100,
  };
  const D10 = {
    hitTargetNumber: 10,
    hitZoneKey: "DOUBLE" as const,
    locationX: 0,
    locationY: -100,
  };
  const MISS = {
    hitTargetNumber: null,
    hitZoneKey: "MISS" as const,
    locationX: null,
    locationY: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [RANDOM_CHECKOUT_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "RANDOM_CHECKOUT",
      configuration: RANDOM_CHECKOUT_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("startCurrentStep() builds the engine and its readouts start at the first draw", async () => {
    const store = makeStore();
    await startRoutine(store);

    expect(store.randomCheckoutEngine).not.toBeNull();
    expect(store.randomCheckoutCheckouts()).toBe(0);
    expect(store.randomCheckoutStart()).toBe(40);
    expect(store.randomCheckoutLeft()).toBe(40);
    expect(store.randomCheckoutAttemptDart()).toBe(0);
    expect(store.randomCheckoutLastResult()).toBe("—");
    expect(store.randomCheckoutRate()).toBe("—");
    expect(store.stepRemainingSeconds).toBe(600);
  });

  it("the readouts follow each dart and each resolved attempt", async () => {
    const store = makeStore();
    await startRoutine(store);

    store.recordRandomCheckoutDart(S20);
    expect(store.randomCheckoutLeft()).toBe(20);
    expect(store.randomCheckoutAttemptDart()).toBe(1);

    store.recordRandomCheckoutDart(D10);
    expect(store.randomCheckoutCheckouts()).toBe(1);
    expect(store.randomCheckoutLastResult()).toBe("✓");
    expect(store.randomCheckoutStart()).toBe(50);
    expect(store.randomCheckoutRate()).toBe("100.00%");

    [MISS, MISS, MISS].forEach((d) => store.recordRandomCheckoutDart(d));
    expect(store.randomCheckoutLastResult()).toBe("✗");
    expect(store.randomCheckoutRate()).toBe("50.00%");
    expect(store.dartsThrown()).toBe(5);
  });

  it("previewSegments() marks a dart on the board as a value and off it as miss", async () => {
    const store = makeStore();
    await startRoutine(store);

    store.recordRandomCheckoutDart(S20);
    store.recordRandomCheckoutDart(MISS);
    expect(store.previewSegments()).toEqual([
      { status: "value", label: "20" },
      { status: "miss" },
      { status: "empty" },
    ]);
  });

  it("routes a committed board dart to the Random Checkout engine", async () => {
    const store = makeStore();
    await startRoutine(store);

    boardCommit.onCommit!(S20);

    expect(store.randomCheckoutEngine!.state().dartsThrown).toBe(1);
    expect(store.randomCheckoutLeft()).toBe(20);
  });

  it("never completes the step on a dart, however many attempts", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockReset();
    const store = makeStore();
    await startRoutine(store);

    Array.from({ length: 60 }, () => D20).forEach((d) =>
      store.recordRandomCheckoutDart(d),
    );
    await vi.advanceTimersByTimeAsync(0);

    expect(sessionApi.appendBatch).not.toHaveBeenCalled();
    expect(store.randomCheckoutEngine!.isComplete()).toBe(false);
  });

  it("the step deadline expires the engine and uploads its darts", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockResolvedValue(undefined as never);
    vi.mocked(sessionApi.completeSession).mockResolvedValue(undefined as never);
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-10-07T12:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);
    store.recordRandomCheckoutDart(S20);

    await vi.advanceTimersByTimeAsync(600_000);

    expect(sessionApi.appendBatch).toHaveBeenCalled();
    expect(store.stepSummaries[0]).toMatchObject({
      stepKey: "RANDOM_CHECKOUT",
    });
  });
});

describe("routinePlay — Finishing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it("offers the blocking TUOD game for resolution instead of dead-ending the Finishing step", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockReset();
    vi.mocked(sessionApi.completeSession).mockReset();
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [DOUBLE_PATTERN_STEP, GAME_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep)
      .mockResolvedValueOnce({
        sessionId: "s1",
        exerciseTypeKey: "DOUBLE_PATTERN",
        configuration: DOUBLE_PATTERN_STEP.configuration,
        participant: { ref: "pt1", displayName: "Levi" },
      })
      .mockRejectedValueOnce(
        Object.assign(new Error("Session already active"), {
          code: "SESSION_ALREADY_ACTIVE",
          requestId: "req-88",
          details: {
            sessionId: "blocker-1",
            startedAt: "2026-09-14T19:05:00Z",
          },
        }),
      );
    const store = makeStore();
    await startRoutine(store);
    store.recordDoublePatternDart({
      hitTargetNumber: 20,
      hitZoneKey: "DOUBLE",
      locationX: 0,
      locationY: -160,
    });
    await store.completeCurrentStep();
    expect(store.blockingSession).toEqual({
      sessionId: "blocker-1",
      startedAt: "2026-09-14T19:05:00Z",
    });
    expect(store.error).toBe("");
    expect(store.currentStep()?.exerciseTypeKey).toBe("GAME");
  });

  it("a blocked first step passes the gate so the blocking modal shows", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [GAME_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockRejectedValueOnce(
      Object.assign(new Error("Session already active"), {
        code: "SESSION_ALREADY_ACTIVE",
        details: {
          sessionId: "blocker-1",
          startedAt: "2026-09-14T19:05:00Z",
        },
      }),
    );
    const store = makeStore();
    await startRoutine(store);
    expect(store.blockingSession?.sessionId).toBe("blocker-1");
    expect(store.routineReady).toBe(true);
    expect(store.error).toBe("");
  });

  describe("an open routine already exists", () => {
    const OPEN_CONFLICT = Object.assign(new Error("Session already active"), {
      code: "SESSION_ALREADY_ACTIVE",
      requestId: "req-7",
      details: {
        activityId: "act-old",
        startedAt: "2026-09-30T10:00:00.000Z",
        routineName: "Balanced Training",
      },
    });
    const TWO_STEPS = [STEPS[0], { ...STEPS[0], sequenceNumber: 2 }];

    function warmUpSession(sessionId: string) {
      return {
        sessionId,
        exerciseTypeKey: "WARM_UP" as const,
        configuration: STEPS[0].configuration,
        participant: { ref: "pt1", displayName: "Levi" },
      };
    }

    it("init() offers resume or abandon instead of failing or starting a second routine", async () => {
      vi.mocked(trainingApi.startTraining).mockRejectedValue(OPEN_CONFLICT);
      const store = makeStore();
      await store.init();
      expect(store.openRoutine).toEqual({
        activityId: "act-old",
        startedAt: "2026-09-30T10:00:00.000Z",
        routineName: "Balanced Training",
      });
      expect(store.error).toBe("");
      expect(store.loading).toBe(false);
      expect(store.training).toBeNull();
      expect(trainingApi.startTrainingStep).not.toHaveBeenCalled();
    });

    it("openRoutineStartedLabel() dates the open routine, and is empty without a usable start time", async () => {
      const store = makeStore();
      store.openRoutine = {
        activityId: "act-old",
        startedAt: "2026-09-30T10:00:00.000Z",
        routineName: "Balanced Training",
      };
      expect(store.openRoutineStartedLabel()).toBe(
        new Date("2026-09-30T10:00:00.000Z").toLocaleDateString(undefined, {
          day: "numeric",
          month: "short",
        }),
      );
      store.openRoutine = {
        activityId: "act-old",
        startedAt: "nonsense",
        routineName: "Balanced Training",
      };
      expect(store.openRoutineStartedLabel()).toBe("");
      store.openRoutine = null;
      expect(store.openRoutineStartedLabel()).toBe("");
    });

    it("resumeOpenRoutine() continues the open routine at its first unfinished step", async () => {
      vi.mocked(trainingApi.startTraining).mockRejectedValue(OPEN_CONFLICT);
      vi.mocked(trainingApi.resumeTraining).mockResolvedValue({
        activityId: "act-old",
        routineTemplateId: "rt-1",
        routineName: "Balanced Training",
        steps: TWO_STEPS as never,
        completedStepCount: 1,
      });
      vi.mocked(trainingApi.startTrainingStep).mockResolvedValue(
        warmUpSession("s2"),
      );
      const store = makeStore();
      await store.init();
      await store.resumeOpenRoutine();
      expect(trainingApi.resumeTraining).toHaveBeenCalledWith("act-old");
      expect(store.openRoutine).toBeNull();
      expect(store.activityId).toBe("act-old");
      expect(store.currentStep()?.sequenceNumber).toBe(2);
      expect(store.routineReady).toBe(false);
      await store.confirmRoutineReady();
      expect(trainingApi.startTrainingStep).toHaveBeenCalledWith("act-old", 2);
      expect(store.resolvingOpenRoutine).toBe(false);
    });

    it("resumeOpenRoutine() starts a fresh routine when every step had already finished", async () => {
      vi.mocked(trainingApi.startTraining)
        .mockRejectedValueOnce(OPEN_CONFLICT)
        .mockResolvedValueOnce({
          activityId: "act-new",
          routineTemplateId: "rt-1",
          routineName: "Balanced Training",
          steps: STEPS as never,
        });
      vi.mocked(trainingApi.resumeTraining).mockResolvedValue({
        activityId: "act-old",
        routineTemplateId: "rt-1",
        routineName: "Balanced Training",
        steps: TWO_STEPS as never,
        completedStepCount: 2,
      });
      vi.mocked(trainingApi.startTrainingStep).mockResolvedValue(
        warmUpSession("s1"),
      );
      const store = makeStore();
      await store.init();
      await store.resumeOpenRoutine();
      expect(trainingApi.startTraining).toHaveBeenCalledTimes(2);
      expect(store.activityId).toBe("act-new");
      expect(store.openRoutine).toBeNull();
    });

    it("resumeOpenRoutine() keeps the offer and says so when the resume fails", async () => {
      vi.mocked(trainingApi.startTraining).mockRejectedValue(OPEN_CONFLICT);
      vi.mocked(trainingApi.resumeTraining).mockRejectedValue(
        new Error("offline"),
      );
      const store = makeStore();
      await store.init();
      await store.resumeOpenRoutine();
      expect(store.openRoutine).not.toBeNull();
      expect(store.openRoutineError).toBe(
        "Could not resume that routine. Check your connection and try again.",
      );
      expect(store.resolvingOpenRoutine).toBe(false);
    });

    it("abandonOpenRoutine() abandons the open routine, then starts the requested one", async () => {
      vi.mocked(trainingApi.startTraining)
        .mockRejectedValueOnce(OPEN_CONFLICT)
        .mockResolvedValueOnce({
          activityId: "act-new",
          routineTemplateId: "rt-1",
          routineName: "Balanced Training",
          steps: STEPS as never,
        });
      vi.mocked(trainingApi.abandonTraining).mockResolvedValue({
        activityId: "act-old",
        completedAt: "2026-09-30T12:00:00.000Z",
      });
      vi.mocked(trainingApi.startTrainingStep).mockResolvedValue(
        warmUpSession("s1"),
      );
      const store = makeStore();
      await store.init();
      await store.abandonOpenRoutine();
      expect(trainingApi.abandonTraining).toHaveBeenCalledWith("act-old");
      expect(store.openRoutine).toBeNull();
      expect(store.activityId).toBe("act-new");
      await store.confirmRoutineReady();
      expect(trainingApi.startTrainingStep).toHaveBeenCalledWith("act-new", 1);
    });

    it("abandonOpenRoutine() keeps the offer and says so when the abandon fails", async () => {
      vi.mocked(trainingApi.startTraining).mockRejectedValue(OPEN_CONFLICT);
      vi.mocked(trainingApi.abandonTraining).mockRejectedValue(
        new Error("offline"),
      );
      const store = makeStore();
      await store.init();
      await store.abandonOpenRoutine();
      expect(trainingApi.startTraining).toHaveBeenCalledTimes(1);
      expect(store.openRoutine).not.toBeNull();
      expect(store.openRoutineError).toBe(
        "Could not abandon that routine. Check your connection and try again.",
      );
    });

    it("resumeOpenRoutine() starts the requested routine when the open one already ended elsewhere", async () => {
      vi.mocked(trainingApi.startTraining)
        .mockRejectedValueOnce(OPEN_CONFLICT)
        .mockResolvedValueOnce({
          activityId: "act-new",
          routineTemplateId: "rt-1",
          routineName: "Balanced Training",
          steps: STEPS as never,
        });
      vi.mocked(trainingApi.resumeTraining).mockRejectedValue(
        Object.assign(new Error("done"), { code: "SESSION_ALREADY_COMPLETED" }),
      );
      vi.mocked(trainingApi.startTrainingStep).mockResolvedValue(
        warmUpSession("s1"),
      );
      const store = makeStore();
      await store.init();
      await store.resumeOpenRoutine();
      expect(store.openRoutine).toBeNull();
      expect(store.openRoutineError).toBe("");
      expect(store.activityId).toBe("act-new");
    });

    it("abandonOpenRoutine() carries on when the open routine already ended elsewhere", async () => {
      vi.mocked(trainingApi.startTraining)
        .mockRejectedValueOnce(OPEN_CONFLICT)
        .mockResolvedValueOnce({
          activityId: "act-new",
          routineTemplateId: "rt-1",
          routineName: "Balanced Training",
          steps: STEPS as never,
        });
      vi.mocked(trainingApi.abandonTraining).mockRejectedValue(
        Object.assign(new Error("done"), { code: "SESSION_ALREADY_COMPLETED" }),
      );
      vi.mocked(trainingApi.startTrainingStep).mockResolvedValue(
        warmUpSession("s1"),
      );
      const store = makeStore();
      await store.init();
      await store.abandonOpenRoutine();
      expect(store.openRoutine).toBeNull();
      expect(store.activityId).toBe("act-new");
    });

    it("ignores a second resolve while one is in flight", async () => {
      vi.mocked(trainingApi.startTraining).mockRejectedValue(OPEN_CONFLICT);
      const store = makeStore();
      await store.init();
      store.resolvingOpenRoutine = true;
      await store.resumeOpenRoutine();
      await store.abandonOpenRoutine();
      expect(trainingApi.resumeTraining).not.toHaveBeenCalled();
      expect(trainingApi.abandonTraining).not.toHaveBeenCalled();
    });
  });

  it("blockingStartedLabel() dates the blocking game, and is empty when the server named no start time", async () => {
    const store = makeStore();
    store.blockingSession = {
      sessionId: "blocker-1",
      startedAt: "2026-09-14T19:05:00Z",
    };
    expect(store.blockingStartedLabel()).toBe(
      new Date("2026-09-14T19:05:00Z").toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
      }),
    );
    store.blockingSession = { sessionId: "blocker-1", startedAt: null };
    expect(store.blockingStartedLabel()).toBe("");
    store.blockingSession = { sessionId: "blocker-1", startedAt: "nonsense" };
    expect(store.blockingStartedLabel()).toBe("");
    store.blockingSession = null;
    expect(store.blockingStartedLabel()).toBe("");
  });

  it("resolveBlockingSession() abandons that game and resumes the routine on its Finishing step", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockReset();
    vi.mocked(sessionApi.completeSession).mockReset();
    vi.mocked(sessionApi.completeSession).mockResolvedValue({
      sessionId: "blocker-1",
      statusKey: "ABANDONED",
      completedAt: "2026-09-16T10:00:00Z",
    });
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [GAME_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep)
      .mockRejectedValueOnce(
        Object.assign(new Error("Session already active"), {
          code: "SESSION_ALREADY_ACTIVE",
          details: { sessionId: "blocker-1", startedAt: null },
        }),
      )
      .mockResolvedValueOnce({
        sessionId: "s-finishing",
        exerciseTypeKey: "GAME",
        configuration: GAME_STEP.configuration,
        participant: { ref: "pt1", displayName: "Levi" },
        gameTypeKey: "TUOD",
        rulesetVersionKey: "TUOD_V1",
        captureModeKey: "ANALYTICS",
        inputModeKey: "VISUAL_BOARD",
      });
    const store = makeStore();
    await startRoutine(store);
    expect(store.blockingSession).not.toBeNull();
    await store.resolveBlockingSession();
    expect(sessionApi.completeSession).toHaveBeenCalledWith(
      "blocker-1",
      "ABANDONED",
    );
    expect(store.blockingSession).toBeNull();
    expect(store.blockingError).toBe("");
    expect(store.currentSessionId).toBe("s-finishing");
    expect(store.game).not.toBeNull();
  });

  it("resolveBlockingSession() keeps the choice open with an error when the abandon fails", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockReset();
    vi.mocked(sessionApi.completeSession).mockReset();
    vi.mocked(sessionApi.completeSession).mockRejectedValue(
      new Error("offline"),
    );
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [GAME_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockRejectedValue(
      Object.assign(new Error("Session already active"), {
        code: "SESSION_ALREADY_ACTIVE",
        details: { sessionId: "blocker-1", startedAt: null },
      }),
    );
    const store = makeStore();
    await startRoutine(store);
    await store.resolveBlockingSession();
    expect(store.blockingSession).toEqual({
      sessionId: "blocker-1",
      startedAt: null,
    });
    expect(store.blockingError).toBe(
      "Could not abandon that game. Check your connection and try again.",
    );
    expect(store.resolvingBlockingSession).toBe(false);
  });

  it("re-blocks rather than resuming when the retried step start hits the conflict again", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockReset();
    vi.mocked(sessionApi.completeSession).mockReset();
    vi.mocked(sessionApi.completeSession).mockResolvedValue({
      sessionId: "blocker-1",
      statusKey: "ABANDONED",
      completedAt: "2026-09-16T10:00:00Z",
    });
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [GAME_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockRejectedValue(
      Object.assign(new Error("Session already active"), {
        code: "SESSION_ALREADY_ACTIVE",
        details: { sessionId: "blocker-2", startedAt: null },
      }),
    );
    const store = makeStore();
    await startRoutine(store);
    await store.resolveBlockingSession();
    expect(store.blockingSession).toEqual({
      sessionId: "blocker-2",
      startedAt: null,
    });
    expect(store.error).toBe("");
  });

  it("still names an already-active conflict the server sent no session id for", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockReset();
    vi.mocked(sessionApi.completeSession).mockReset();
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [DOUBLE_PATTERN_STEP, GAME_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep)
      .mockResolvedValueOnce({
        sessionId: "s1",
        exerciseTypeKey: "DOUBLE_PATTERN",
        configuration: DOUBLE_PATTERN_STEP.configuration,
        participant: { ref: "pt1", displayName: "Levi" },
      })
      .mockRejectedValueOnce(
        Object.assign(new Error("Session already active"), {
          code: "SESSION_ALREADY_ACTIVE",
          requestId: "req-88",
        }),
      );
    const store = makeStore();
    await startRoutine(store);
    store.recordDoublePatternDart({
      hitTargetNumber: 20,
      hitZoneKey: "DOUBLE",
      locationX: 0,
      locationY: -160,
    });
    await store.completeCurrentStep();
    expect(store.blockingSession).toBeNull();
    expect(store.error).toBe(
      "Could not continue to the next step (SESSION_ALREADY_ACTIVE, req-88). Try again.",
    );
  });

  it("startCurrentStep() for GAME populates the global game store and builds the game step", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [GAME_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "GAME",
      configuration: GAME_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
      gameTypeKey: "TUOD",
      rulesetVersionKey: "TUOD_V1",
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    });
    const store = makeStore();
    await startRoutine(store);
    expect(store.$store.game.reset).not.toHaveBeenCalled();
    expect(store.$store.game.startSession).toHaveBeenCalledWith(
      expect.objectContaining({
        gameTypeKey: "TUOD",
        rulesetVersionKey: "TUOD_V1",
        sessionId: "s1",
      }),
    );
    expect(store.game).not.toBeNull();
  });

  it("hands TUOD a camelCase snapshot seated on the step's own participant, so the play screen can derive its state", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [GAME_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "GAME",
      configuration: GAME_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
      gameTypeKey: "TUOD",
      rulesetVersionKey: "TUOD_V1",
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    });
    const store = makeStore();
    await startRoutine(store);

    const input = vi.mocked(store.$store.game.startSession).mock
      .calls[0]![0] as {
      configSnapshot: Seated<TuodSnapshot>;
    };
    expect(input.configSnapshot).toMatchObject({
      startingTarget: 41,
      finishBonus: 10,
      missPenalty: 1,
      durationType: "MINUTES",
      durationValue: 10,
      maxDartsPerTurn: 3,
    });
    expect(input.configSnapshot.seats).toEqual([
      {
        participantRef: "pt1",
        displayName: "Levi",
        sideKey: "A",
        participantTypeKey: "PLAYER",
      },
    ]);
  });

  it("the seated snapshot folds into a live TUOD state instead of throwing", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [GAME_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "GAME",
      configuration: GAME_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
      gameTypeKey: "TUOD",
      rulesetVersionKey: "TUOD_V1",
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    });
    const store = makeStore();
    await startRoutine(store);

    const input = vi.mocked(store.$store.game.startSession).mock
      .calls[0]![0] as {
      configSnapshot: Seated<TuodSnapshot>;
    };
    const state = foldTuodState(
      { stages: [], turns: [] },
      input.configSnapshot,
      false,
    );
    expect(state.seats).toHaveLength(1);
    expect(state.seats[0]!.currentTarget).toBe(41);
    expect(state.activeParticipantRef).toBe("pt1");
  });
});

describe("routinePlay — abandonAndExit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it("during a non-GAME step: abandons the current step's session and the routine, then redirects to /training", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: STEPS as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "WARM_UP",
      configuration: STEPS[0].configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    vi.mocked(sessionApi.completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "ABANDONED",
      completedAt: "now",
    });
    vi.mocked(trainingApi.abandonTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-09-13T00:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);

    await store.abandonAndExit();

    expect(sessionApi.completeSession).toHaveBeenCalledWith("s1", "ABANDONED");
    expect(trainingApi.abandonTraining).toHaveBeenCalledWith("act-1");
    expect(globalThis.location.href).toBe("/training");
    expect(playAbandonAndExit).not.toHaveBeenCalled();
  });

  it("surfaces an error and clears the loading flag when abandoning the step session fails", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: STEPS as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "WARM_UP",
      configuration: STEPS[0].configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    vi.mocked(sessionApi.completeSession).mockRejectedValue(
      new Error("network down"),
    );
    const store = makeStore();
    await startRoutine(store);

    await store.abandonAndExit();

    expect(store.error).toBe("Could not leave. Try again.");
    expect(store.$store.game.loading).toBe(false);
    expect(globalThis.location.href).toBe("");
  });

  it("is a no-op re-entrant call while a previous abandon is already in flight", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: STEPS as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "WARM_UP",
      configuration: STEPS[0].configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const store = makeStore();
    await startRoutine(store);
    store.$store.game.loading = true;

    await store.abandonAndExit();

    const sessionApi = await import("@client/api/sessions");
    expect(sessionApi.completeSession).not.toHaveBeenCalled();
  });

  it("during the GAME step: delegates to playAbandonAndExit on the game controller, redirecting to /training and abandoning the routine", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [GAME_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "GAME",
      configuration: GAME_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
      gameTypeKey: "TUOD",
      rulesetVersionKey: "TUOD_V1",
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    });
    vi.mocked(trainingApi.abandonTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-09-13T00:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);

    await store.abandonAndExit();

    expect(playAbandonAndExit).toHaveBeenCalledWith(
      store.game,
      expect.any(Function),
      "/training",
    );
    const onAbandoned = vi.mocked(playAbandonAndExit).mock.calls[0]![1]!;
    await onAbandoned();
    expect(trainingApi.abandonTraining).toHaveBeenCalledWith("act-1");
  });
});

describe("routinePlay — routine summary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  async function runSwitchingRoutine(): Promise<RoutinePlayContext> {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: [SWITCHING_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "SWITCHING",
      configuration: SWITCHING_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockResolvedValue({
      accepted: 1,
    } as never);
    vi.mocked(sessionApi.completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    const store = makeStore();
    await startRoutine(store);
    store.recordSwitchingDart({
      hitTargetNumber: 20,
      hitZoneKey: "SINGLE",
      locationX: 0,
      locationY: 0,
    });
    store.recordSwitchingDart({
      hitTargetNumber: 5,
      hitZoneKey: "SINGLE",
      locationX: 0,
      locationY: 0,
    });
    await store.completeCurrentStep();
    return store;
  }

  it("starts with no summary, no save attempt and the modal hidden", () => {
    const store = makeStore();

    expect(store.stepSummaries).toEqual([]);
    expect(store.routineFinished).toBe(false);
    expect(store.completionStatus).toBe("pending");
    expect(store.completionError).toBe("");
  });

  it("captures one summary card for the exercise that just finished", async () => {
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-09-14T12:00:00.000Z",
    });

    const store = await runSwitchingRoutine();

    expect(store.stepSummaries).toEqual([
      {
        stepKey: "SWITCHING:STANDARD",
        label: "Switching",
        rows: [
          { label: "Points", value: "1" },
          { label: "Darts", value: "2" },
          { label: "Hit rate", value: "50.00%" },
        ],
      },
    ]);
  });

  it("captures nothing for the Warm-Up", async () => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Balanced Training",
      steps: STEPS as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "WARM_UP",
      configuration: STEPS[0].configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.completeSession).mockResolvedValue({
      sessionId: "s1",
      statusKey: "COMPLETED",
      completedAt: "now",
    });
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-09-14T12:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);

    await vi.advanceTimersByTimeAsync(600_000);

    expect(store.stepSummaries).toEqual([]);
    expect(store.routineFinished).toBe(true);
  });

  it("marks the routine saved once completeTraining resolves", async () => {
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-09-14T12:00:00.000Z",
    });

    const store = await runSwitchingRoutine();

    expect(trainingApi.completeTraining).toHaveBeenCalledWith("act-1");
    expect(store.completionStatus).toBe("succeeded");
    expect(store.completionError).toBe("");
  });

  it("shows the summary with a retryable error when completeTraining fails, and clears it on a successful retry", async () => {
    vi.mocked(trainingApi.completeTraining).mockRejectedValueOnce(
      new Error("offline"),
    );

    const store = await runSwitchingRoutine();

    expect(store.routineFinished).toBe(true);
    expect(store.completionStatus).toBe("failed");
    expect(store.completionError).not.toBe("");
    expect(globalThis.location.href).toBe("");

    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-09-14T12:00:00.000Z",
    });
    await store.completeRoutine();

    expect(store.completionStatus).toBe("succeeded");
    expect(store.completionError).toBe("");
  });

  it("dismissSummary() clears the header store and leaves for the training page", async () => {
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-09-14T12:00:00.000Z",
    });
    const store = await runSwitchingRoutine();

    store.dismissSummary();

    expect(store.$store.trainingSession.stepLabel).toBe("");
    expect(globalThis.location.href).toBe("/training");
  });

  describe("stepContextRow", () => {
    function atStep(stepIndex: number) {
      const store = makeStore();
      store.routineName = "Evening";
      store.steps = Array.from({ length: 5 }, () => STEPS[0]) as never;
      store.training = { state: () => ({ stepIndex }) } as never;
      return store;
    }

    it("composes routine name, step and the game round", () => {
      const store = atStep(1);
      store.$store.trainingSession.setGameSession("gs-1");
      vi.mocked(store.$store.game.contextRow).mockReturnValue({
        title: "TUOD",
        stage: null,
        round: "Round 3 of 10",
        value: "44",
      });

      expect(store.stepContextRow()).toEqual({
        title: "Evening",
        stage: "Step 2 of 5",
        round: "Round 3 of 10",
        value: "44",
      });
      expect(store.$store.game.contextRow).toHaveBeenCalledWith("gs-1");
    });

    it("keeps name and step when the game row is null", () => {
      const store = atStep(0);

      expect(store.stepContextRow()).toEqual({
        title: "Evening",
        stage: "Step 1 of 5",
        round: null,
        value: null,
      });
    });

    it("is null before the routine has started", () => {
      expect(makeStore().stepContextRow()).toBeNull();
    });
  });
});

describe("routinePlay — Hit Count", () => {
  it("starts with no Hit Count engine", () => {
    expect(makeStore().hitCountEngine).toBeNull();
  });
});

const HIT_COUNT_STEP = {
  sequenceNumber: 1,
  exerciseTypeKey: "HIT_COUNT",
  exerciseRulesetVersionKey: "HIT_COUNT_V1",
  gameTypeKey: null,
  gameRulesetVersionKey: null,
  durationSeconds: 600,
  configuration: {
    targets: [{ kind: "TREBLE", number: 20 }, { kind: "BULL" }],
    dartsPerTarget: 3,
  },
};

describe("routinePlay — Hit Count play", () => {
  const T20 = {
    hitTargetNumber: 20,
    hitZoneKey: "TREBLE" as const,
    locationX: 0,
    locationY: -100,
  };
  const S20 = {
    hitTargetNumber: 20,
    hitZoneKey: "SINGLE" as const,
    locationX: 0,
    locationY: -100,
  };
  const BULLSEYE = {
    hitTargetNumber: 25,
    hitZoneKey: "INNER_BULL" as const,
    locationX: 0,
    locationY: 0,
  };
  const MISS = {
    hitTargetNumber: null,
    hitZoneKey: "MISS" as const,
    locationX: null,
    locationY: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [HIT_COUNT_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "HIT_COUNT",
      configuration: HIT_COUNT_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("startCurrentStep() builds the engine and its readouts start on the first target", async () => {
    const store = makeStore();
    await startRoutine(store);

    expect(store.hitCountEngine).not.toBeNull();
    expect(store.hitCountHits()).toBe(0);
    expect(store.hitCountTargetLabel()).toBe("T20");
    expect(store.hitCountDartsLeft()).toBe(3);
    expect(store.hitCountPasses()).toBe(0);
    expect(store.hitCountRate()).toBe("—");
  });

  it("the readouts follow each dart, target and pass", async () => {
    const store = makeStore();
    await startRoutine(store);

    [T20, S20, T20].forEach((d) => store.recordHitCountDart(d));
    expect(store.hitCountHits()).toBe(2);
    expect(store.hitCountTargetLabel()).toBe("BULL");
    expect(store.hitCountDartsLeft()).toBe(3);
    expect(store.hitCountRate()).toBe("66.67%");

    [BULLSEYE, MISS, MISS].forEach((d) => store.recordHitCountDart(d));
    expect(store.hitCountPasses()).toBe(1);
    expect(store.hitCountTargetLabel()).toBe("T20");
  });

  it("previewSegments() marks the named bed hit and anything else miss, captioned with the target", async () => {
    const store = makeStore();
    await startRoutine(store);

    store.recordHitCountDart(T20);
    store.recordHitCountDart(S20);
    expect(store.previewSegments()).toEqual([
      { status: "hit", label: "T20" },
      { status: "miss" },
      { status: "empty", label: "T20" },
    ]);
  });

  it("routes a committed board dart to the Hit Count engine", async () => {
    const store = makeStore();
    await startRoutine(store);

    boardCommit.onCommit!(T20);

    expect(store.hitCountEngine!.state().dartsThrown).toBe(1);
  });

  it("never completes the step on a dart", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockReset();
    const store = makeStore();
    await startRoutine(store);

    Array.from({ length: 60 }, () => T20).forEach((d) =>
      store.recordHitCountDart(d),
    );
    await vi.advanceTimersByTimeAsync(0);

    expect(sessionApi.appendBatch).not.toHaveBeenCalled();
    expect(store.hitCountEngine!.isComplete()).toBe(false);
  });

  it("the step deadline expires the engine and uploads its darts", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockResolvedValue(undefined as never);
    vi.mocked(sessionApi.completeSession).mockResolvedValue(undefined as never);
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-10-07T12:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);
    store.recordHitCountDart(T20);

    await vi.advanceTimersByTimeAsync(600_000);

    expect(sessionApi.appendBatch).toHaveBeenCalled();
    expect(store.stepSummaries[0]).toMatchObject({ stepKey: "HIT_COUNT" });
  });
});

describe("routinePlay — board dispatch", () => {
  const MISS = {
    hitTargetNumber: null,
    hitZoneKey: "MISS" as const,
    locationX: null,
    locationY: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [HIT_COUNT_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "HIT_COUNT",
      configuration: HIT_COUNT_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it.each([
    ["SWITCHING:STANDARD", "switchingEngine"],
    ["SWITCHING:CHAIN", "switchingChainEngine"],
    ["DOUBLE_PATTERN", "doublePatternEngine"],
    ["TARGET_SCORING", "targetScoringEngine"],
    ["SCORE_THRESHOLD", "scoreThresholdEngine"],
    ["BULLSEYE_CHECKOUT", "bullseyeCheckoutEngine"],
    ["BULL_UP", "bullUpEngine"],
    ["CHECKOUT_SEQUENCE", "checkoutSequenceEngine"],
    ["RANDOM_CHECKOUT", "randomCheckoutEngine"],
    ["HIT_COUNT", "hitCountEngine"],
    ["SWITCHBLADE", "switchbladeEngine"],
    ["DOUBLES_LOCK", "doublesLockEngine"],
    ["HALVE_IT", "halveItEngine"],
    ["DOUBLES_SNAKES_LADDERS", "snakesLaddersEngine"],
  ] as const)(
    "routes a committed board dart to the open %s engine (%s)",
    async (kind, slot) => {
      const { header } = playExerciseKind(kind);
      const engine = getDartExerciseEngineFactory(
        header.exerciseRulesetVersionKey as ExerciseRulesetVersionKey,
      )!.create(header.configuration);
      const store = makeStore();
      await startRoutine(store);
      Object.assign(store, { hitCountEngine: null, [slot]: engine });

      boardCommit.onCommit!(MISS);

      expect(engine.facts().turns.flatMap((turn) => turn.darts)).toHaveLength(
        1,
      );
      expect(store.activeDartEngine()).toBe(engine);
    },
  );

  it("activeDartEngine() is null and a committed dart records nothing with no exercise engine open", async () => {
    const store = makeStore();
    await startRoutine(store);
    store.hitCountEngine = null;

    boardCommit.onCommit!(MISS);

    expect(store.activeDartEngine()).toBeNull();
    expect(store.dartsThrown()).toBe(0);
  });
});

describe("routinePlay — SwitchBlade", () => {
  it("starts with no SwitchBlade engine", () => {
    expect(makeStore().switchbladeEngine).toBeNull();
  });
});

describe("routinePlay — Doubles Lock", () => {
  it("starts with no Doubles Lock engine", () => {
    expect(makeStore().doublesLockEngine).toBeNull();
  });
});

const SWITCHBLADE_STEP = {
  sequenceNumber: 1,
  exerciseTypeKey: "SWITCHBLADE",
  exerciseRulesetVersionKey: "SWITCHBLADE_V1",
  gameTypeKey: null,
  gameRulesetVersionKey: null,
  durationSeconds: 600,
  configuration: {},
};

describe("routinePlay — SwitchBlade play", () => {
  const T20 = {
    hitTargetNumber: 20,
    hitZoneKey: "TREBLE" as const,
    locationX: 0,
    locationY: -100,
  };
  const S20 = {
    hitTargetNumber: 20,
    hitZoneKey: "SINGLE" as const,
    locationX: 0,
    locationY: -100,
  };
  const MISS = {
    hitTargetNumber: null,
    hitZoneKey: "MISS" as const,
    locationX: null,
    locationY: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [SWITCHBLADE_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "SWITCHBLADE",
      configuration: SWITCHBLADE_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("startCurrentStep() builds the engine and its readouts start on round one's first slot", async () => {
    const store = makeStore();
    await startRoutine(store);

    expect(store.switchbladeEngine).not.toBeNull();
    expect(store.switchbladeTotal()).toBe(0);
    expect(store.switchbladeSlotLabel()).toBe("T20");
    expect(store.switchbladeRound()).toBe(1);
    expect(store.switchbladePasses()).toBe(0);
  });

  it("the readouts follow each dart, slot and round", async () => {
    const store = makeStore();
    await startRoutine(store);

    [T20, S20, MISS, T20, MISS].forEach((d) => store.recordSwitchbladeDart(d));
    expect(store.switchbladeTotal()).toBe(140);
    expect(store.switchbladeRound()).toBe(2);
    expect(store.switchbladeSlotLabel()).toBe("T19");
  });

  it("previewSegments() judges each dart on its own slot and captions the switch", async () => {
    const store = makeStore();
    await startRoutine(store);

    [T20, S20, MISS, T20, MISS].forEach((d) => store.recordSwitchbladeDart(d));
    expect(store.previewSegments()).toEqual([
      { status: "hit", label: "T20" },
      { status: "miss" },
      { status: "empty", label: "T19" },
    ]);
  });

  it("routes a committed board dart to the SwitchBlade engine", async () => {
    const store = makeStore();
    await startRoutine(store);

    boardCommit.onCommit!(T20);

    expect(store.switchbladeEngine!.state().dartsThrown).toBe(1);
  });

  it("never completes the step on a dart", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockReset();
    const store = makeStore();
    await startRoutine(store);

    Array.from({ length: 60 }, () => T20).forEach((d) =>
      store.recordSwitchbladeDart(d),
    );
    await vi.advanceTimersByTimeAsync(0);

    expect(sessionApi.appendBatch).not.toHaveBeenCalled();
    expect(store.switchbladeEngine!.isComplete()).toBe(false);
  });

  it("the step deadline expires the engine and uploads its darts", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockResolvedValue(undefined as never);
    vi.mocked(sessionApi.completeSession).mockResolvedValue(undefined as never);
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-10-07T12:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);
    store.recordSwitchbladeDart(T20);

    await vi.advanceTimersByTimeAsync(600_000);

    expect(sessionApi.appendBatch).toHaveBeenCalled();
    expect(store.stepSummaries[0]).toMatchObject({ stepKey: "SWITCHBLADE" });
  });
});

const DOUBLES_LOCK_STEP = {
  sequenceNumber: 1,
  exerciseTypeKey: "DOUBLES_LOCK",
  exerciseRulesetVersionKey: "DOUBLES_LOCK_V1",
  gameTypeKey: null,
  gameRulesetVersionKey: null,
  durationSeconds: 600,
  configuration: {},
};

describe("routinePlay — Doubles Lock play", () => {
  const D = (n: number) => ({
    hitTargetNumber: n,
    hitZoneKey: "DOUBLE" as const,
    locationX: 0,
    locationY: -165,
  });
  const MISS = {
    hitTargetNumber: null,
    hitZoneKey: "MISS" as const,
    locationX: null,
    locationY: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [DOUBLES_LOCK_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "DOUBLES_LOCK",
      configuration: DOUBLES_LOCK_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("startCurrentStep() builds the engine and its readouts start on D20 with no lock", async () => {
    const store = makeStore();
    await startRoutine(store);

    expect(store.doublesLockEngine).not.toBeNull();
    expect(store.doublesLockBonus()).toBe(0);
    expect(store.doublesLockTargetLabel()).toBe("D20");
    expect(store.doublesLockLastLockLabel()).toBe("—");
    expect(store.doublesLockPasses()).toBe(0);
    expect(store.doublesLockBestPass()).toBe("—");
  });

  it("the readouts follow a lock and the next double", async () => {
    const store = makeStore();
    await startRoutine(store);

    [D(20), D(20), MISS, D(19)].forEach((d) => store.recordDoublesLockDart(d));
    expect(store.doublesLockBonus()).toBe(50);
    expect(store.doublesLockTargetLabel()).toBe("D19");
    expect(store.doublesLockLastLockLabel()).toBe("D20");
  });

  it("previewSegments() judges the open visit against the current double", async () => {
    const store = makeStore();
    await startRoutine(store);

    [D(20), D(20), MISS, D(19)].forEach((d) => store.recordDoublesLockDart(d));
    expect(store.previewSegments()).toEqual([
      { status: "hit", label: "D19" },
      { status: "empty", label: "D19" },
      { status: "empty", label: "D19" },
    ]);
  });

  it("routes a committed board dart to the Doubles Lock engine", async () => {
    const store = makeStore();
    await startRoutine(store);

    boardCommit.onCommit!(D(20));

    expect(store.doublesLockEngine!.state().dartsThrown).toBe(1);
  });

  it("never completes the step on a dart", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockReset();
    const store = makeStore();
    await startRoutine(store);

    Array.from({ length: 20 }, (_, i) => 20 - i)
      .flatMap((n) => [D(n), D(n), D(n)])
      .forEach((d) => store.recordDoublesLockDart(d));
    await vi.advanceTimersByTimeAsync(0);

    expect(sessionApi.appendBatch).not.toHaveBeenCalled();
    expect(store.doublesLockEngine!.isComplete()).toBe(false);
    expect(store.doublesLockBestPass()).toBe("60 darts");
  });

  it("the step deadline expires the engine and uploads its darts", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockResolvedValue(undefined as never);
    vi.mocked(sessionApi.completeSession).mockResolvedValue(undefined as never);
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-10-07T12:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);
    store.recordDoublesLockDart(D(20));

    await vi.advanceTimersByTimeAsync(600_000);

    expect(sessionApi.appendBatch).toHaveBeenCalled();
    expect(store.stepSummaries[0]).toMatchObject({ stepKey: "DOUBLES_LOCK" });
  });
});

describe("routinePlay — dart recorders", () => {
  const MISS = {
    hitTargetNumber: null,
    hitZoneKey: "MISS" as const,
    locationX: null,
    locationY: null,
  };

  it("a recorder whose slot is empty records nothing", () => {
    const store = makeStore();
    store.recordHitCountDart(MISS);
    store.recordCheckoutSequenceDart(MISS);
    expect(store.activeDartEngine()).toBeNull();
  });

  it("every dart engine slot has a recorder", () => {
    const store = makeStore() as unknown as Record<string, unknown>;
    for (const name of [
      "recordSwitchingDart",
      "recordDoublePatternDart",
      "recordTargetScoringDart",
      "recordSwitchingChainDart",
      "recordScoreThresholdDart",
      "recordBullseyeCheckoutDart",
      "recordBullUpDart",
      "recordCheckoutSequenceDart",
      "recordRandomCheckoutDart",
      "recordHitCountDart",
      "recordSwitchbladeDart",
      "recordDoublesLockDart",
    ])
      expect(typeof store[name]).toBe("function");
  });
});

const HALVE_IT_STEP = {
  sequenceNumber: 1,
  exerciseTypeKey: "HALVE_IT",
  exerciseRulesetVersionKey: "HALVE_IT_V1",
  gameTypeKey: null,
  gameRulesetVersionKey: null,
  durationSeconds: 600,
  configuration: {},
};

describe("routinePlay — Halve-It", () => {
  it("starts with no Halve-It engine", () => {
    expect(makeStore().halveItEngine).toBeNull();
  });
});

describe("routinePlay — Halve-It play", () => {
  const S = (n: number) => ({
    hitTargetNumber: n,
    hitZoneKey: "SINGLE" as const,
    locationX: 0,
    locationY: -100,
  });
  const MISS = {
    hitTargetNumber: null,
    hitZoneKey: "MISS" as const,
    locationX: null,
    locationY: null,
  };
  const BLANK = [MISS, MISS, MISS];

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [HALVE_IT_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "HALVE_IT",
      configuration: HALVE_IT_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("startCurrentStep() builds the engine and its readouts start at round 1 with total 0", async () => {
    const store = makeStore();
    await startRoutine(store);

    expect(store.halveItEngine).not.toBeNull();
    expect(store.halveItTotal()).toBe(0);
    expect(store.halveItRound()).toBe(1);
    expect(store.halveItPasses()).toBe(0);
    expect(store.halveItRate()).toBe("—");
    expect(store.halveItRoute()).toBe("20 16 Any\u00a0double");
    expect(store.halveItChipIndex()).toBe(0);
  });

  it("the readouts follow the total, the round and the rate", async () => {
    const store = makeStore();
    await startRoutine(store);

    [S(20), S(20), MISS, S(16)].forEach((d) => store.recordHalveItDart(d));
    expect(store.halveItTotal()).toBe(56);
    expect(store.halveItRound()).toBe(2);
    expect(store.halveItRate()).toBe("75.00%");
    expect(store.halveItChipIndex()).toBe(1);
  });

  it("the shared rate and route getters read Halve-It's hits, darts and index", async () => {
    const store = makeStore();
    await startRoutine(store);

    [S(20), MISS, MISS, ...BLANK].forEach((d) => store.recordHalveItDart(d));
    expect(store.halveItRate()).toBe("16.67%");
    expect(store.halveItRoute()).toBe("20 16 Any\u00a0double");
  });

  it("a blank visit halves the total the readout shows", async () => {
    const store = makeStore();
    await startRoutine(store);

    [S(20), MISS, MISS, ...BLANK].forEach((d) => store.recordHalveItDart(d));
    expect(store.halveItTotal()).toBe(10);
    expect(store.halveItRound()).toBe(3);
  });

  it("the route pages to the last three rounds", async () => {
    const store = makeStore();
    await startRoutine(store);

    Array.from({ length: 6 }, () => BLANK)
      .flat()
      .forEach((d) => store.recordHalveItDart(d));
    expect(store.halveItRoute()).toBe("19 20 BULL");
    expect(store.halveItChipIndex()).toBe(0);
  });

  it("previewSegments() judges the open visit against the current round", async () => {
    const store = makeStore();
    await startRoutine(store);

    [S(20), MISS, MISS, S(16)].forEach((d) => store.recordHalveItDart(d));
    expect(store.previewSegments()).toEqual([
      { status: "hit", label: "16" },
      { status: "empty", label: "16" },
      { status: "empty", label: "16" },
    ]);
  });

  it("routes a committed board dart to the Halve-It engine", async () => {
    const store = makeStore();
    await startRoutine(store);

    boardCommit.onCommit!(S(20));

    expect(store.halveItEngine!.state().dartsThrown).toBe(1);
  });

  it("never completes the step on a dart", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockReset();
    const store = makeStore();
    await startRoutine(store);

    Array.from({ length: 27 }, () => MISS).forEach((d) =>
      store.recordHalveItDart(d),
    );
    await vi.advanceTimersByTimeAsync(0);

    expect(sessionApi.appendBatch).not.toHaveBeenCalled();
    expect(store.halveItEngine!.isComplete()).toBe(false);
  });

  it("the step deadline expires the engine and uploads its darts", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockResolvedValue(undefined as never);
    vi.mocked(sessionApi.completeSession).mockResolvedValue(undefined as never);
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-10-07T12:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);
    store.recordHalveItDart(S(20));

    await vi.advanceTimersByTimeAsync(600_000);

    expect(sessionApi.appendBatch).toHaveBeenCalled();
    expect(store.stepSummaries[0]).toMatchObject({ stepKey: "HALVE_IT" });
  });
});

const SNAKES_LADDERS_STEP = {
  sequenceNumber: 1,
  exerciseTypeKey: "DOUBLES_SNAKES_LADDERS",
  exerciseRulesetVersionKey: "DOUBLES_SNAKES_LADDERS_V1",
  gameTypeKey: null,
  gameRulesetVersionKey: null,
  durationSeconds: 600,
  configuration: {},
};

describe("routinePlay — Doubles Snakes & Ladders", () => {
  it("starts with no Snakes & Ladders engine", () => {
    expect(makeStore().snakesLaddersEngine).toBeNull();
  });
});

describe("routinePlay — Doubles Snakes & Ladders play", () => {
  const D = (n: number) => ({
    hitTargetNumber: n,
    hitZoneKey: "DOUBLE" as const,
    locationX: 0,
    locationY: -100,
  });
  const MISS = {
    hitTargetNumber: null,
    hitZoneKey: "MISS" as const,
    locationX: null,
    locationY: null,
  };
  const BULLSEYE = {
    hitTargetNumber: 25,
    hitZoneKey: "INNER_BULL" as const,
    locationX: 0,
    locationY: 0,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [SNAKES_LADDERS_STEP] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: "DOUBLES_SNAKES_LADDERS",
      configuration: SNAKES_LADDERS_STEP.configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("startCurrentStep() builds the engine", async () => {
    const store = makeStore();
    await startRoutine(store);

    expect(store.snakesLaddersEngine).not.toBeNull();
    expect(store.activeDartEngine()).toBe(store.snakesLaddersEngine);
  });

  it("the readouts start at level 1 with the first five levels as chips", async () => {
    const store = makeStore();
    await startRoutine(store);

    expect(store.snakesLaddersLevel()).toBe(1);
    expect(store.snakesLaddersTargetLabel()).toBe("D1");
    expect(store.snakesLaddersHighest()).toBe("D1");
    expect(store.snakesLaddersRounds()).toBe(0);
    expect(store.snakesLaddersRate()).toBe("—");
    expect(store.snakesLaddersRoute()).toBe("D1 D2 D3 D4 D5");
    expect(store.snakesLaddersChipIndex()).toBe(0);
  });

  it("the readouts follow a climb and a slide", async () => {
    const store = makeStore();
    await startRoutine(store);

    [D(1), D(1), D(1)].forEach((d) => store.recordSnakesLaddersDart(d));
    expect(store.snakesLaddersLevel()).toBe(2);
    expect(store.snakesLaddersTargetLabel()).toBe("D2");
    expect(store.snakesLaddersRounds()).toBe(1);
    expect(store.snakesLaddersRate()).toBe("100.00%");

    [MISS, MISS, MISS].forEach((d) => store.recordSnakesLaddersDart(d));
    expect(store.snakesLaddersTargetLabel()).toBe("D1");
    expect(store.snakesLaddersHighest()).toBe("D2");
  });

  it("the preview captions the open visit with the current level", async () => {
    const store = makeStore();
    await startRoutine(store);

    expect(store.exerciseVisitLabels(0)).toEqual(["D1", "D1", "D1"]);
  });

  it("completes the step on the finishing dart, and the deadline does not upload again", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockResolvedValue(undefined as never);
    vi.mocked(sessionApi.completeSession).mockResolvedValue(undefined as never);
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-10-22T12:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);

    for (let level = 1; level <= 20; level += 1)
      [0, 1, 2].forEach(() => store.recordSnakesLaddersDart(D(level)));
    expect(store.snakesLaddersEngine?.isComplete()).toBe(false);
    [0, 1, 2].forEach(() => store.recordSnakesLaddersDart(BULLSEYE));
    await vi.advanceTimersByTimeAsync(0);

    expect(sessionApi.appendBatch).toHaveBeenCalledTimes(1);
    expect(store.stepSummaries[0]).toMatchObject({
      stepKey: "DOUBLES_SNAKES_LADDERS",
    });

    await vi.advanceTimersByTimeAsync(900_000);
    expect(sessionApi.appendBatch).toHaveBeenCalledTimes(1);
  });
});

const VISIT_PATH_STEP = {
  ...SNAKES_LADDERS_STEP,
  exerciseTypeKey: "VISIT_PATH",
  exerciseRulesetVersionKey: "VISIT_PATH_V1",
};

describe("routinePlay — 170 Practice play", () => {
  const T20 = {
    hitTargetNumber: 20,
    hitZoneKey: "TREBLE" as const,
    locationX: 0,
    locationY: -103,
  };
  const MISS = {
    hitTargetNumber: null,
    hitZoneKey: "MISS" as const,
    locationX: null,
    locationY: null,
  };
  const BULLSEYE = {
    hitTargetNumber: 25,
    hitZoneKey: "INNER_BULL" as const,
    locationX: 0,
    locationY: 0,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [VISIT_PATH_STEP] as never,
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("builds the engine and starts with blank readouts", async () => {
    const store = makeStore();
    await startRoutine(store);

    expect(store.activeDartEngine()).toBe(store.visitPathEngine);
    expect(store.visitPathCheckouts()).toBe(0);
    expect(store.visitPathAttempts()).toBe(0);
    expect(store.visitPathLastResult()).toBe("—");
    expect(store.visitPathTrebleRate()).toBe("—");
    expect(store.visitPathBullRate()).toBe("—");
  });

  it("the readouts follow a checkout and a two-of-three", async () => {
    const store = makeStore();
    await startRoutine(store);

    [T20, T20, BULLSEYE, T20, MISS, BULLSEYE].forEach((d) =>
      store.recordVisitPathDart(d),
    );
    expect(store.visitPathCheckouts()).toBe(1);
    expect(store.visitPathAttempts()).toBe(2);
    expect(store.visitPathLastResult()).toBe("2/3");
    expect(store.visitPathTrebleRate()).toBe("75.00%");
    expect(store.visitPathBullRate()).toBe("100.00%");
  });
});

const COUNTDOWN_STEP = {
  ...SNAKES_LADDERS_STEP,
  exerciseTypeKey: "DOUBLES_COUNTDOWN",
  exerciseRulesetVersionKey: "DOUBLES_COUNTDOWN_V1",
};

describe("routinePlay — 420 play", () => {
  const D1 = {
    hitTargetNumber: 1,
    hitZoneKey: "DOUBLE" as const,
    locationX: 52,
    locationY: -158,
  };
  const MISS = {
    hitTargetNumber: null,
    hitZoneKey: "MISS" as const,
    locationX: null,
    locationY: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [COUNTDOWN_STEP] as never,
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("builds the engine and starts at 420 on D1", async () => {
    const store = makeStore();
    await startRoutine(store);

    expect(store.activeDartEngine()).toBe(store.doublesCountdownEngine);
    expect(store.doublesCountdownRemaining()).toBe(420);
    expect(store.doublesCountdownRound()).toBe("1/21");
    expect(store.doublesCountdownRoute()).toBe("D1 D2 D3 D4 D5");
    expect(store.doublesCountdownChipIndex()).toBe(0);
    expect(store.doublesCountdownHits()).toBe(0);
    expect(store.doublesCountdownRate()).toBe("—");
  });

  it("the readouts count down a hit and move to the next round", async () => {
    const store = makeStore();
    await startRoutine(store);

    [D1, D1, MISS].forEach((d) => store.recordDoublesCountdownDart(d));
    expect(store.doublesCountdownRemaining()).toBe(416);
    expect(store.doublesCountdownRound()).toBe("2/21");
    expect(store.doublesCountdownChipIndex()).toBe(1);
    expect(store.doublesCountdownHits()).toBe(2);
    expect(store.doublesCountdownRate()).toBe("66.67%");
  });

  it("completes the step after round 21's last dart", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockResolvedValue(undefined as never);
    vi.mocked(sessionApi.completeSession).mockResolvedValue(undefined as never);
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-12-23T12:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);

    for (let round = 1; round <= 21; round += 1)
      [0, 1, 2].forEach(() => store.recordDoublesCountdownDart(MISS));
    await vi.advanceTimersByTimeAsync(0);

    expect(sessionApi.appendBatch).toHaveBeenCalledTimes(1);
    expect(store.stepSummaries[0]).toMatchObject({
      stepKey: "DOUBLES_COUNTDOWN",
    });
  });
});

const A1_STEP = {
  ...SNAKES_LADDERS_STEP,
  exerciseTypeKey: "MARKS_TO_CLOSE",
  exerciseRulesetVersionKey: "MARKS_TO_CLOSE_V1",
};
const A1_ROUTE = "20 19 18 17 16";

describe("routinePlay — A1 Routine play", () => {
  const S20 = {
    hitTargetNumber: 20,
    hitZoneKey: "SINGLE" as const,
    locationX: 0,
    locationY: -130,
  };
  const MISS = {
    hitTargetNumber: null,
    hitZoneKey: "MISS" as const,
    locationX: null,
    locationY: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [A1_STEP] as never,
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("builds the engine on 20 with nothing marked", async () => {
    const store = makeStore();
    await startRoutine(store);

    expect(store.activeDartEngine()).toBe(store.marksToCloseEngine);
    expect(store.marksToCloseMarks()).toBe(0);
    expect(store.marksToCloseRoute()).toBe(A1_ROUTE);
    expect(store.marksToCloseChipIndex()).toBe(0);
    expect(store.marksToCloseTargetMarks()).toBe("0/5");
    expect(store.marksToCloseClosed()).toBe("0/9");
    expect(store.marksToCloseRound()).toBe(1);
  });

  it("two hits mark the target, then the run moves to 19", async () => {
    const store = makeStore();
    await startRoutine(store);

    [S20, S20, MISS].forEach((d) => store.recordMarksToCloseDart(d));
    expect(store.marksToCloseMarks()).toBe(2);
    expect(store.marksToCloseChipIndex()).toBe(1);
    expect(store.marksToCloseTargetMarks()).toBe("0/5");
    expect(store.marksToCloseTargetLabel()).toBe("19");
  });

  it("judges a dart on the target's number and captions the slots with it", async () => {
    const store = makeStore();
    await startRoutine(store);

    store.recordMarksToCloseDart(S20);
    expect(store.marksToCloseTargetLabel()).toBe("20");
    expect(store.previewSegments()[0]).toMatchObject({ status: "hit" });
  });

  it("completes the step once all nine targets are closed", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockResolvedValue(undefined as never);
    vi.mocked(sessionApi.completeSession).mockResolvedValue(undefined as never);
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-12-23T12:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);

    const hitOn = (n: number) => ({
      ...S20,
      hitTargetNumber: n,
      hitZoneKey: n === 25 ? ("OUTER_BULL" as const) : ("SINGLE" as const),
    });
    for (let round = 0; round < 2; round += 1)
      for (const n of [20, 19, 18, 17, 16, 15, 14, 13, 25])
        [0, 1, 2].forEach(() => store.recordMarksToCloseDart(hitOn(n)));
    await vi.advanceTimersByTimeAsync(0);

    expect(sessionApi.appendBatch).toHaveBeenCalledTimes(1);
    expect(store.stepSummaries[0]).toMatchObject({ stepKey: "MARKS_TO_CLOSE" });
  });
});

const BULL_RUN_STEP = {
  ...SNAKES_LADDERS_STEP,
  exerciseTypeKey: "BULL_RUN",
  exerciseRulesetVersionKey: "BULL_RUN_V1",
};

describe("routinePlay — Bullseye 500 play", () => {
  const BULLSEYE = {
    hitTargetNumber: 25,
    hitZoneKey: "INNER_BULL" as const,
    locationX: 0,
    locationY: 0,
  };
  const OUTER = { ...BULLSEYE, hitZoneKey: "OUTER_BULL" as const };
  const MISS = {
    hitTargetNumber: null,
    hitZoneKey: "MISS" as const,
    locationX: null,
    locationY: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [BULL_RUN_STEP] as never,
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("reads zeros and no target label before the step opens", () => {
    const store = makeStore();
    expect(store.bullRunTotal()).toBe(0);
    expect(store.bullRunBest()).toBe(0);
    expect(store.bullRunResets()).toBe(0);
    expect(store.bullRunTargetLabel()).toBe("");
  });

  it("builds the total and resets it on a miss, keeping the best", async () => {
    const store = makeStore();
    await startRoutine(store);
    expect(store.activeDartEngine()).toBe(store.bullRunEngine);

    [BULLSEYE, OUTER].forEach((d) => store.recordBullRunDart(d));
    expect(store.bullRunTotal()).toBe(75);
    store.recordBullRunDart(MISS);
    expect(store.bullRunTotal()).toBe(0);
    expect(store.bullRunBest()).toBe(75);
    expect(store.bullRunResets()).toBe(1);
    expect(store.bullRunRate()).toBe("66.67%");
  });

  it("previews either bull as a hit and the empty slots as the bull", async () => {
    const store = makeStore();
    await startRoutine(store);

    store.recordBullRunDart(OUTER);
    store.recordBullRunDart(MISS);
    expect(store.previewSegments()).toMatchObject([
      { status: "hit" },
      { status: "miss" },
      { status: "empty", label: "BULL" },
    ]);
  });

  it("completes the step on the dart that reaches 500, mid-visit", async () => {
    const sessionApi = await import("@client/api/sessions");
    vi.mocked(sessionApi.appendBatch).mockResolvedValue(undefined as never);
    vi.mocked(sessionApi.completeSession).mockResolvedValue(undefined as never);
    vi.mocked(trainingApi.completeTraining).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-12-23T12:00:00.000Z",
    });
    const store = makeStore();
    await startRoutine(store);

    for (let i = 0; i < 10; i += 1) store.recordBullRunDart(BULLSEYE);
    await vi.advanceTimersByTimeAsync(0);

    expect(sessionApi.appendBatch).toHaveBeenCalledTimes(1);
    expect(store.stepSummaries[0]).toMatchObject({ stepKey: "BULL_RUN" });
  });
});

const CHECKOUT_PYRAMID_STEP = {
  ...SNAKES_LADDERS_STEP,
  exerciseTypeKey: "CHECKOUT_PYRAMID",
  exerciseRulesetVersionKey: "CHECKOUT_PYRAMID_V1",
};

describe("routinePlay — Finishing Pyramid play", () => {
  const thrown = (
    hitTargetNumber: number,
    hitZoneKey: "INNER_SINGLE" | "DOUBLE" | "TREBLE",
  ) => ({ hitTargetNumber, hitZoneKey, locationX: 0, locationY: 0 });
  const S20 = thrown(20, "INNER_SINGLE");
  const D20 = thrown(20, "DOUBLE");

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [CHECKOUT_PYRAMID_STEP] as never,
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("reads zeros, a dash and the first level before the step opens", () => {
    const store = makeStore();
    expect(store.checkoutPyramidLeft()).toBe(0);
    expect(store.checkoutPyramidHighest()).toBe("—");
    expect(store.checkoutPyramidChipIndex()).toBe(0);
  });

  it("counts down, then moves the chip to the next level on a checkout", async () => {
    const store = makeStore();
    await startRoutine(store);
    expect(store.activeDartEngine()).toBe(store.checkoutPyramidEngine);
    expect(store.checkoutPyramidRoute()).toBe("60 70 80 90");

    store.recordCheckoutPyramidDart(S20);
    expect(store.checkoutPyramidLeft()).toBe(40);
    store.recordCheckoutPyramidDart(D20);
    expect(store.checkoutPyramidLeft()).toBe(70);
    expect(store.checkoutPyramidChipIndex()).toBe(1);
    expect(store.checkoutPyramidHighest()).toBe("60");
    expect(store.checkoutPyramidAttempts()).toBe(1);
    expect(store.checkoutPyramidDarts()).toBe(2);
  });
});

const SETUP_FINISH_STEP = {
  ...SNAKES_LADDERS_STEP,
  exerciseTypeKey: "SETUP_FINISH",
  exerciseRulesetVersionKey: "SETUP_FINISH_V1",
};

describe("routinePlay — Frustration play", () => {
  const thrown = (
    hitTargetNumber: number,
    hitZoneKey: "INNER_SINGLE" | "DOUBLE" | "TREBLE",
  ) => ({ hitTargetNumber, hitZoneKey, locationX: 0, locationY: 0 });
  const T20 = thrown(20, "TREBLE");
  const S20 = thrown(20, "INNER_SINGLE");

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [SETUP_FINISH_STEP] as never,
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("reads zeros and the first target before the step opens", () => {
    const store = makeStore();
    expect(store.setupFinishTotal()).toBe(0);
    expect(store.setupFinishTargetLabel()).toBe("");
    expect(store.setupFinishCleared()).toBe("0/21");
    expect(store.setupFinishChipIndex()).toBe(0);
  });

  it("names the double on the finish slot and moves on when it is hit", async () => {
    const store = makeStore();
    await startRoutine(store);
    expect(store.activeDartEngine()).toBe(store.setupFinishEngine);
    expect(store.setupFinishRoute()).toBe("D1 D2 D3 D4");

    store.recordSetupFinishDart(T20);
    store.recordSetupFinishDart(S20);
    expect(store.setupFinishTotal()).toBe(80);
    expect(store.previewSegments().at(2)).toEqual({
      status: "empty",
      label: "D1",
    });

    store.recordSetupFinishDart(thrown(1, "DOUBLE"));
    expect(store.previewSegments().map(({ status }) => status)).toEqual([
      "value",
      "value",
      "hit",
    ]);
    expect(store.setupFinishTotal()).toBe(0);
    expect(store.setupFinishCleared()).toBe("1/21");
    expect(store.setupFinishChipIndex()).toBe(1);
  });

  it("counts a failed setup as an attempt after two darts", async () => {
    const store = makeStore();
    await startRoutine(store);
    [S20, S20, T20, S20].forEach((each) => store.recordSetupFinishDart(each));
    expect(store.setupFinishAttempts()).toBe(1);
    expect(store.setupFinishSetupRate()).toBe("0.00%");
    store.recordSetupFinishDart(S20);
    expect(store.setupFinishAttempts()).toBe(2);
    expect(store.setupFinishSetupRate()).toBe("50.00%");
    expect(store.setupFinishTargetLabel()).toBe("D1");
  });
});

const HALVING_DOUBLES_STEP = {
  ...SNAKES_LADDERS_STEP,
  exerciseTypeKey: "HALVING_DOUBLES",
  exerciseRulesetVersionKey: "HALVING_DOUBLES_V1",
};

describe("routinePlay — Halving Doubles play", () => {
  const thrown = (
    hitTargetNumber: number,
    hitZoneKey: "INNER_SINGLE" | "DOUBLE",
  ) => ({ hitTargetNumber, hitZoneKey, locationX: 0, locationY: 0 });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [HALVING_DOUBLES_STEP] as never,
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("reads zeros and no target before the step opens", () => {
    const store = makeStore();
    expect(store.halvingDoublesPoints()).toBe(0);
    expect(store.halvingDoublesTargetLabel()).toBe("");
    expect(store.halvingDoublesHit()).toBe("0/10");
    expect(store.halvingDoublesLastResult()).toBe("—");
    expect(store.halvingDoublesChipIndex()).toBe(0);
  });

  it("moves the aimed double with the split and signs the last result", async () => {
    const store = makeStore();
    await startRoutine(store);
    expect(store.activeDartEngine()).toBe(store.halvingDoublesEngine);
    expect(store.halvingDoublesRoute()).toBe("D20 D18 D16 D14");
    expect(store.halvingDoublesTargetLabel()).toBe("D20");

    store.recordHalvingDoublesDart(thrown(20, "INNER_SINGLE"));
    expect(store.halvingDoublesLeft()).toBe(20);
    expect(store.previewSegments().at(1)).toMatchObject({ label: "D10" });

    store.recordHalvingDoublesDart(thrown(10, "DOUBLE"));
    expect(store.halvingDoublesLastResult()).toBe("+2");
    expect(store.halvingDoublesHit()).toBe("1/10");
    expect(store.halvingDoublesChipIndex()).toBe(1);

    [18, 9].forEach((n) =>
      store.recordHalvingDoublesDart(thrown(n, "INNER_SINGLE")),
    );
    expect(store.halvingDoublesLastResult()).toBe("-36");
    expect(store.halvingDoublesPoints()).toBe(-34);
    expect(store.halvingDoublesTargetLabel()).toBe("D16");
  });
});

describe("routinePlay — Hubbe play", () => {
  const thrown = (
    hitTargetNumber: number,
    hitZoneKey: "INNER_SINGLE" | "TREBLE" | "DOUBLE",
  ) => ({ hitTargetNumber, hitZoneKey, locationX: 0, locationY: 0 });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [
        {
          ...SNAKES_LADDERS_STEP,
          exerciseTypeKey: "CHECKOUT_TIERS",
          exerciseRulesetVersionKey: "CHECKOUT_TIERS_V1",
        },
      ] as never,
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("reads zeros before the step opens", () => {
    const store = makeStore();
    expect(store.checkoutTiersPoints()).toBe(0);
    expect(store.checkoutTiersLastResult()).toBe("—");
    expect(store.checkoutTiersChipIndex()).toBe(0);
  });

  it("counts down the outshot, adds the tier and moves on", async () => {
    const store = makeStore();
    await startRoutine(store);
    expect(store.activeDartEngine()).toBe(store.checkoutTiersEngine);
    expect(store.checkoutTiersRoute()).toBe("101 102 103 104");
    expect(store.checkoutTiersLeft()).toBe(101);

    store.recordCheckoutTiersDart(thrown(20, "TREBLE"));
    expect(store.checkoutTiersLeft()).toBe(41);

    store.recordCheckoutTiersDart(thrown(1, "INNER_SINGLE"));
    store.recordCheckoutTiersDart(thrown(20, "DOUBLE"));
    expect(store.checkoutTiersLastResult()).toBe("+5");
    expect(store.checkoutTiersCheckouts()).toBe(1);
    expect(store.checkoutTiersPoints()).toBe(5);
    expect(store.checkoutTiersChipIndex()).toBe(1);
    expect(store.checkoutTiersLeft()).toBe(102);

    Array.from({ length: 3 }, () =>
      store.recordCheckoutTiersDart(thrown(1, "INNER_SINGLE")),
    );
    expect(store.checkoutTiersLastResult()).toBe("0");
  });
});

describe("routinePlay — JDC Challenge play", () => {
  const thrown = (
    hitTargetNumber: number,
    hitZoneKey: "INNER_SINGLE" | "TREBLE" | "DOUBLE",
  ) => ({ hitTargetNumber, hitZoneKey, locationX: 0, locationY: 0 });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [
        {
          ...SNAKES_LADDERS_STEP,
          exerciseTypeKey: "JDC_CHALLENGE",
          exerciseRulesetVersionKey: "JDC_CHALLENGE_V1",
        },
      ] as never,
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("books each part and pages the chips by three", async () => {
    const store = makeStore();
    expect(store.jdcChallengeTotal()).toBe(0);
    await startRoutine(store);
    expect(store.activeDartEngine()).toBe(store.jdcChallengeEngine);
    expect(store.jdcChallengeRoute()).toBe("10 11 12");

    (["INNER_SINGLE", "DOUBLE", "TREBLE"] as const).forEach((zone) =>
      store.recordJdcChallengeDart(thrown(10, zone)),
    );
    expect(store.jdcChallengeLowNumbers()).toBe(160);
    expect(store.jdcChallengeChipIndex()).toBe(1);

    Array.from({ length: 15 }, () =>
      store.recordJdcChallengeDart(thrown(1, "TREBLE")),
    );
    expect(store.jdcChallengeRoute()).toBe("D1 D2 D3");
    store.recordJdcChallengeDart(thrown(1, "DOUBLE"));
    expect(store.jdcChallengeDoubles()).toBe(50);
    expect(store.jdcChallengeHighNumbers()).toBe(0);
    expect(store.jdcChallengeTotal()).toBe(210);
    expect(store.jdcChallengeChipIndex()).toBe(1);
  });
});

describe("routinePlay — Mikko's Megatrain play", () => {
  const thrown = (
    hitTargetNumber: number,
    hitZoneKey: "TREBLE" | "DOUBLE" | "OUTER_SINGLE",
  ) => ({ hitTargetNumber, hitZoneKey, locationX: 0, locationY: 0 });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [
        {
          ...SNAKES_LADDERS_STEP,
          exerciseTypeKey: "CLOSE_SEQUENCE",
          exerciseRulesetVersionKey: "CLOSE_SEQUENCE_V1",
        },
      ] as never,
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("counts a carried hit towards the target and moves the chips on a close", async () => {
    const store = makeStore();
    expect(store.closeSequenceTargetLabel()).toBe("");
    expect(store.closeSequenceTargetHits()).toBe("0/2");
    expect(store.closeSequenceClosed()).toBe("0/20");
    await startRoutine(store);
    expect(store.activeDartEngine()).toBe(store.closeSequenceEngine);
    expect(store.closeSequenceRoute()).toBe("T20 D20 T20 D18");

    (["OUTER_SINGLE", "OUTER_SINGLE", "TREBLE"] as const).forEach((zone) =>
      store.recordCloseSequenceDart(thrown(20, zone)),
    );
    expect(store.closeSequenceTargetHits()).toBe("1/2");
    expect(store.closeSequenceChipIndex()).toBe(0);

    Array.from({ length: 3 }, () =>
      store.recordCloseSequenceDart(thrown(20, "TREBLE")),
    );
    expect(store.closeSequenceClosed()).toBe("1/20");
    expect(store.closeSequenceChipIndex()).toBe(1);
    expect(store.closeSequenceTargetLabel()).toBe("D20");
    expect(store.closeSequenceRate()).toBe("66.67%");
    expect(store.dartsThrown()).toBe(6);
  });
});

describe("routinePlay — Nine Dart Century play", () => {
  const thrown = (
    hitTargetNumber: number,
    hitZoneKey: "TREBLE" | "DOUBLE" | "OUTER_SINGLE",
  ) => ({ hitTargetNumber, hitZoneKey, locationX: 0, locationY: 0 });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Custom",
      steps: [
        {
          ...SNAKES_LADDERS_STEP,
          exerciseTypeKey: "EXACT_TOTAL",
          exerciseRulesetVersionKey: "EXACT_TOTAL_V1",
        },
      ] as never,
    });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("builds the total, notes how each attempt ended and starts over", async () => {
    const store = makeStore();
    expect(store.exactTotalLastResult()).toBe("—");
    expect(store.exactTotalSuccesses()).toBe("0/0");
    expect(store.exactTotalDartsPerSuccess()).toBe("—");
    await startRoutine(store);
    expect(store.activeDartEngine()).toBe(store.exactTotalEngine);

    store.recordExactTotalDart(thrown(20, "TREBLE"));
    expect(store.exactTotalTotal()).toBe(60);
    expect(store.exactTotalLeft()).toBe(40);
    expect(store.exactTotalAttemptDart()).toBe(1);

    store.recordExactTotalDart(thrown(20, "DOUBLE"));
    expect(store.exactTotalLastResult()).toBe("100");
    expect(store.exactTotalTotal()).toBe(0);
    expect(store.exactTotalDartsPerSuccess()).toBe("2.0");

    Array.from({ length: 2 }, () =>
      store.recordExactTotalDart(thrown(20, "TREBLE")),
    );
    expect(store.exactTotalLastResult()).toBe("OVER");
    expect(store.exactTotalSuccesses()).toBe("1/2");
  });
});

describe("routinePlay — Pre-Match Warm-Up exercises and Random Targets", () => {
  const thrown = (
    hitTargetNumber: number | null,
    hitZoneKey: "TREBLE" | "DOUBLE" | "OUTER_SINGLE" | "MISS",
  ) => ({ hitTargetNumber, hitZoneKey, locationX: 0, locationY: 0 });
  const MISS = thrown(null, "MISS");

  const startStep = async (
    key: "CRICKET_NUMBERS" | "DOUBLE_DOWN" | "RANDOM_TARGETS",
    configuration: Record<string, unknown>,
  ) => {
    vi.mocked(trainingApi.startTraining).mockResolvedValue({
      activityId: "act-1",
      routineTemplateId: "rt-1",
      routineName: "Pre-Match Warm-Up",
      steps: [
        {
          ...SNAKES_LADDERS_STEP,
          exerciseTypeKey: key,
          exerciseRulesetVersionKey: `${key}_V1`,
          configuration,
        },
      ] as never,
    });
    vi.mocked(trainingApi.startTrainingStep).mockResolvedValue({
      sessionId: "s1",
      exerciseTypeKey: key,
      configuration,
      participant: { ref: "pt1", displayName: "Levi" },
    });
    const store = makeStore();
    await startRoutine(store);
    return store;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    stubAudioContext();
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("Cricket Numbers shows the number in play, its marks and the lap", async () => {
    const idle = makeStore();
    expect(idle.cricketNumbersTargetLabel()).toBe("");
    expect(idle.cricketNumbersTargetMarks()).toBe("0/3");
    expect(idle.cricketNumbersMarksPerVisit()).toBe("—");

    const store = await startStep("CRICKET_NUMBERS", {});
    expect(store.activeDartEngine()).toBe(store.cricketNumbersEngine);
    expect(store.cricketNumbersTargetLabel()).toBe("20");

    store.recordCricketNumbersDart(thrown(20, "DOUBLE"));
    expect(store.cricketNumbersTargetMarks()).toBe("2/3");

    store.recordCricketNumbersDart(thrown(20, "TREBLE"));
    expect(store.cricketNumbersTargetLabel()).toBe("19");
    expect(store.cricketNumbersTargetMarks()).toBe("0/3");
    expect(store.cricketNumbersMarks()).toBe(3);
    expect(store.cricketNumbersLaps()).toBe(0);
    expect(store.cricketNumbersMarksPerVisit()).toBe("4.5");
  });

  it("Double Down keeps a missed outshot and counts the tries", async () => {
    expect(makeStore().doubleDownLastResult()).toBe("—");
    const store = await startStep("DOUBLE_DOWN", { drawSeed: 1 });
    expect(store.activeDartEngine()).toBe(store.doubleDownEngine);
    const outshot = store.doubleDownOutshot();
    expect(store.doubleDownLeft()).toBe(outshot);
    expect(store.doubleDownTry()).toBe(1);

    [MISS, MISS].forEach((dart) => store.recordDoubleDownDart(dart));
    expect(store.doubleDownOutshot()).toBe(outshot);
    expect(store.doubleDownTry()).toBe(2);
    expect(store.doubleDownLastResult()).toBe("✗");
    expect(store.doubleDownCheckouts()).toBe(0);
    expect(store.doubleDownRate()).toBe("0.00%");
  });

  it("Random Targets shows the visit's three targets and moves on every dart", async () => {
    const idle = makeStore();
    expect(idle.randomTargetsTargetLabel()).toBe("");
    expect(idle.randomTargetsRoute()).toBe("");

    const store = await startStep("RANDOM_TARGETS", { drawSeed: 1 });
    expect(store.activeDartEngine()).toBe(store.randomTargetsEngine);
    const labels = store.randomTargetsRoute().split(" ");
    expect(labels).toHaveLength(3);
    expect(store.randomTargetsTargetLabel()).toBe(labels[0]);
    expect(store.previewSegments().map(({ label }) => label)).toEqual(labels);

    store.recordRandomTargetsDart(MISS);
    expect(store.randomTargetsChipIndex()).toBe(1);
    expect(store.randomTargetsTargetLabel()).toBe(labels[1]);
    expect(store.previewSegments()[0]).toEqual({ status: "miss" });
    expect(store.randomTargetsHits()).toBe(0);
    expect(store.randomTargetsRate()).toBe("0.00%");

    [MISS, MISS].forEach((dart) => store.recordRandomTargetsDart(dart));
    expect(store.randomTargetsRoute()).not.toBe(labels.join(" "));
    expect(store.randomTargetsChipIndex()).toBe(0);
    expect(store.randomTargetsPerfect()).toBe(0);
  });
});

describe("routinePlay — tipKey", () => {
  function withStep(step: Record<string, unknown>) {
    const store = makeStore();
    store.steps = [step] as never;
    store.training = { state: () => ({ stepIndex: 0 }) } as never;
    return store;
  }

  it("is the exercise key for a warm-up step", () => {
    expect(withStep(STEPS[0]).tipKey()).toBe("WARM_UP");
  });

  it("is GAME:<ruleset> for a game step", () => {
    const store = withStep({
      ...STEPS[0],
      exerciseTypeKey: "GAME",
      exerciseRulesetVersionKey: null,
      gameRulesetVersionKey: "TUOD_V1",
    });
    expect(store.tipKey()).toBe("GAME:TUOD_V1");
  });

  it("is null before steps load", () => {
    expect(makeStore().tipKey()).toBeNull();
  });
});

describe("routinePlay readouts before a step opens", () => {
  it("show each kind of readout empty", () => {
    const store = makeStore();
    expect(store.hitCountHits()).toBe(0);
    expect(store.hitCountTargetLabel()).toBe("");
    expect(store.halveItRound()).toBe(1);
    expect(store.snakesLaddersLevel()).toBe(1);
    expect(store.doublesCountdownRemaining()).toBe(420);
    expect(store.doublesCountdownRound()).toBe("1/21");
    expect(store.exactTotalSuccesses()).toBe("0/0");
    expect(store.closeSequenceTargetHits()).toBe("0/2");
    expect(store.checkoutPyramidHighest()).toBe("—");
    expect(store.targetScoringMarkToBeat()).toBeNull();
  });
});

describe("routinePlay shape", () => {
  it("keeps its keys, in order", () => {
    expect(shapeOf(routinePlay())).toMatchSnapshot();
  });

  it("shares no per-instance state between two instances", () => {
    expect(sharedStateKeys(routinePlay(), routinePlay())).toMatchInlineSnapshot(
      `[]`,
    );
  });
});
