import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@db/client", () => ({
  getDb: vi.fn(() => ({})),
  withTransaction: vi.fn((fn: (tx: unknown) => unknown) => fn({})),
}));
vi.mock("@lib/id", () => ({
  generateId: vi.fn(() => "generated-id"),
  generateDrawSeed: vi.fn(() => 123),
}));
vi.mock("@repositories/training-session.repository", () => ({
  findRoutineTemplateSteps: vi.fn(),
  insertTrainingActivity: vi.fn(),
  findActivityConfiguration: vi.fn(),
  findActivityStatus: vi.fn(),
  updateActivityStatusRecord: vi.fn(),
  findOpenTrainingActivity: vi.fn(),
  closeOpenStepSessions: vi.fn(),
  findCompletedStepSequenceNumbers: vi.fn(),
  findTrainingCompletions: vi.fn(),
}));
vi.mock("@repositories/session.repository", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@repositories/session.repository")>();
  return {
    ...actual,
    findGameStatusId: vi.fn(),
    findExerciseTypeId: vi.fn(),
    findExerciseRulesetVersionId: vi.fn(),
    findGameTypeAndRuleset: vi.fn(),
    findCaptureModeId: vi.fn(),
    findInputModeId: vi.fn(),
    findParticipantTypeId: vi.fn(),
    findPlayerDisplayName: vi.fn(),
    insertExerciseSessionRecord: vi.fn(),
    findActiveSessionForGameType: vi.fn(),
    findActiveSessionForExerciseType: vi.fn(),
  };
});

import * as trainingRepo from "@repositories/training-session.repository";
import * as sessionRepo from "@repositories/session.repository";
import { GAME_NOT_ROUTINE_ELIGIBLE } from "@services/routines/game-step";
import {
  startTraining,
  startTrainingStep,
  completeTraining,
  abandonTraining,
  resumeTraining,
  listTrainingCompletions,
} from "@services/training-session.service";

const RESOLVED = {
  routineTemplateId: "rt-1",
  routineName: "Balanced Training",
  steps: [
    {
      sequenceNumber: 1,
      exerciseTypeKey: "WARM_UP",
      exerciseRulesetVersionKey: "WARM_UP_V1",
      gameTypeKey: null,
      gameRulesetVersionKey: null,
      durationTypeKey: "MINUTES",
      durationValue: 10,
      defaultConfiguration: {
        phases: [{ name: "Upper", targets: [5], weight: 1 }],
      },
      stepConfiguration: null,
    },
    {
      sequenceNumber: 4,
      exerciseTypeKey: "GAME",
      exerciseRulesetVersionKey: null,
      gameTypeKey: "TUOD",
      gameRulesetVersionKey: "TUOD_V1",
      durationTypeKey: "MINUTES",
      durationValue: 10,
      // The Finishing template's own default_configuration (seed `0020`).
      defaultConfiguration: {
        starting_target: 41,
        finish_bonus: 10,
        miss_penalty: 1,
        duration_type: "MINUTES",
        duration_value: 10,
        max_darts_per_turn: 3,
      },
      stepConfiguration: null,
    },
  ],
};

describe("startTraining", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns VALIDATION_FAILED when the routineTemplateId has no visible routine", async () => {
    vi.mocked(trainingRepo.findRoutineTemplateSteps).mockResolvedValue(
      undefined,
    );
    const result = await startTraining("p1", "rt-1");
    expect(result).toEqual({
      ok: false,
      code: "VALIDATION_FAILED",
      details: { reason: "unknown routineTemplateId" },
    });
    expect(trainingRepo.findOpenTrainingActivity).not.toHaveBeenCalled();
    expect(trainingRepo.insertTrainingActivity).not.toHaveBeenCalled();
    expect(trainingRepo.findRoutineTemplateSteps).toHaveBeenCalledWith(
      expect.anything(),
      "rt-1",
      "p1",
    );
  });

  it("resolves steps, injects stepDurationSeconds for WARM_UP, and creates the activity", async () => {
    vi.mocked(trainingRepo.findRoutineTemplateSteps).mockResolvedValue(
      RESOLVED as any,
    );
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(trainingRepo.findOpenTrainingActivity).mockResolvedValue(
      undefined,
    );
    const result = await startTraining("p1", "rt-1");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.activityId).toBe("generated-id");
    expect(result.data.routineName).toBe("Balanced Training");
    expect(result.data.steps[0]).toMatchObject({
      exerciseTypeKey: "WARM_UP",
      durationSeconds: 600,
      configuration: {
        stepDurationSeconds: 600,
        phases: RESOLVED.steps[0].defaultConfiguration!.phases,
      },
    });
    expect(result.data.steps[1]).toMatchObject({
      exerciseTypeKey: "GAME",
      gameTypeKey: "TUOD",
      configuration: {
        starting_target: 41,
        duration_type: "MINUTES",
        duration_value: 10,
      },
    });
    expect(result.data.routineTemplateId).toBe("rt-1");
    expect(trainingRepo.insertTrainingActivity).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ activityId: "generated-id", playerId: "p1" }),
    );
    expect(trainingRepo.insertTrainingActivity).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        configuration: expect.objectContaining({
          routineTemplateId: "rt-1",
          routineName: "Balanced Training",
        }),
      }),
    );
  });

  it("refuses to start while the player has an open routine, naming it and inserting nothing", async () => {
    vi.mocked(trainingRepo.findRoutineTemplateSteps).mockResolvedValue(
      RESOLVED as any,
    );
    mockStatusIds();
    vi.mocked(trainingRepo.findOpenTrainingActivity).mockResolvedValue({
      activityId: "act-old",
      startedAt: "2026-09-30T10:00:00.000Z",
      routineName: "Balanced Training",
    });

    const result = await startTraining("p1", "rt-1");

    expect(result).toEqual({
      ok: false,
      code: "SESSION_ALREADY_ACTIVE",
      details: {
        activityId: "act-old",
        startedAt: "2026-09-30T10:00:00.000Z",
        routineName: "Balanced Training",
      },
    });
    expect(trainingRepo.findOpenTrainingActivity).toHaveBeenCalledWith(
      expect.anything(),
      "p1",
    );
    expect(trainingRepo.insertTrainingActivity).not.toHaveBeenCalled();
  });

  it("checks for an open routine before inserting the new one", async () => {
    vi.mocked(trainingRepo.findRoutineTemplateSteps).mockResolvedValue(
      RESOLVED as any,
    );
    mockStatusIds();
    vi.mocked(trainingRepo.findOpenTrainingActivity).mockResolvedValue(
      undefined,
    );

    const result = await startTraining("p1", "rt-1");

    expect(result.ok).toBe(true);
    const checkOrder = vi.mocked(trainingRepo.findOpenTrainingActivity).mock
      .invocationCallOrder[0];
    const insertOrder = vi.mocked(trainingRepo.insertTrainingActivity).mock
      .invocationCallOrder[0];
    expect(checkOrder).toBeLessThan(insertOrder);
  });

  it("returns INTERNAL_ERROR when the ACTIVE status is missing", async () => {
    vi.mocked(trainingRepo.findRoutineTemplateSteps).mockResolvedValue(
      RESOLVED as any,
    );
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(undefined);

    const result = await startTraining("p1", "rt-1");

    expect(result).toEqual({
      ok: false,
      code: "INTERNAL_ERROR",
      details: { reason: "reference data missing" },
    });
    expect(trainingRepo.insertTrainingActivity).not.toHaveBeenCalled();
  });

  it("rejects a step whose merged configuration fails its exercise ruleset", async () => {
    vi.mocked(trainingRepo.findRoutineTemplateSteps).mockResolvedValue({
      routineTemplateId: "rt-1",
      steps: [
        {
          ...RESOLVED.steps[0],
          sequenceNumber: 2,
          exerciseTypeKey: "SWITCHING",
          exerciseRulesetVersionKey: "SWITCHING_V1",
          defaultConfiguration: { targets: [20], scoring: { single: 1 } },
        },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);

    const result = await startTraining("p1", "rt-1");

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe("VALIDATION_FAILED");
    expect(result.details).toMatchObject({
      reason: "invalid step configuration",
      steps: [{ sequenceNumber: 2 }],
    });
    expect(trainingRepo.insertTrainingActivity).not.toHaveBeenCalled();
  });

  it("reports the step's own overrides, not just the template default", async () => {
    vi.mocked(trainingRepo.findRoutineTemplateSteps).mockResolvedValue({
      routineTemplateId: "rt-1",
      steps: [
        {
          ...RESOLVED.steps[0],
          stepConfiguration: { phases: [] },
        },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);

    const result = await startTraining("p1", "rt-1");

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe("VALIDATION_FAILED");
  });

  /**
   * The #338 gap, caught at the service boundary: migration 0035 leaves
   * exercise_ruleset_version_id nullable, so a template the backfill missed
   * reaches here with no version key at all.
   */
  it("rejects a non-game step that pins no exercise ruleset version", async () => {
    vi.mocked(trainingRepo.findRoutineTemplateSteps).mockResolvedValue({
      routineTemplateId: "rt-1",
      steps: [{ ...RESOLVED.steps[0], exerciseRulesetVersionKey: null }],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);

    const result = await startTraining("p1", "rt-1");

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe("VALIDATION_FAILED");
    expect(result.details).toMatchObject({
      steps: [
        { sequenceNumber: 1, issues: [expect.stringContaining("unpinned")] },
      ],
    });
    expect(trainingRepo.insertTrainingActivity).not.toHaveBeenCalled();
  });

  it("rejects a non-game step whose ruleset version has no registered validator", async () => {
    vi.mocked(trainingRepo.findRoutineTemplateSteps).mockResolvedValue({
      routineTemplateId: "rt-1",
      steps: [
        { ...RESOLVED.steps[0], exerciseRulesetVersionKey: "WARM_UP_V2" },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);

    const result = await startTraining("p1", "rt-1");

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.details).toMatchObject({
      steps: [{ issues: [expect.stringContaining("WARM_UP_V2")] }],
    });
  });

  /**
   * `WarmUpV1Config` is `.strict()` and `stepDurationSeconds` is deliberately
   * not one of its keys, so validating the finished object rather than the
   * merge would reject every Warm-Up step ever written.
   */
  it("validates the merged configuration before stepDurationSeconds is injected", async () => {
    vi.mocked(trainingRepo.findRoutineTemplateSteps).mockResolvedValue(
      RESOLVED as any,
    );
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);

    const result = await startTraining("p1", "rt-1");

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.steps[0].configuration).toMatchObject({
      stepDurationSeconds: 600,
    });
  });

  it("injects the step's minutes into a GAME step's duration keys", async () => {
    vi.mocked(trainingRepo.findRoutineTemplateSteps).mockResolvedValue({
      ...RESOLVED,
      steps: [{ ...RESOLVED.steps[1], durationValue: 15 }],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    const result = await startTraining("p1", "rt-1");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.steps[0].configuration).toMatchObject({
      duration_type: "MINUTES",
      duration_value: 15,
    });
  });

  it("mints a draw seed into a RANDOM_CHECKOUT step, overwriting any supplied one", async () => {
    vi.mocked(trainingRepo.findRoutineTemplateSteps).mockResolvedValue({
      ...RESOLVED,
      steps: [
        {
          sequenceNumber: 1,
          exerciseTypeKey: "RANDOM_CHECKOUT",
          exerciseRulesetVersionKey: "RANDOM_CHECKOUT_V1",
          gameTypeKey: null,
          gameRulesetVersionKey: null,
          durationTypeKey: "MINUTES",
          durationValue: 10,
          defaultConfiguration: { minStart: 40, maxStart: 170 },
          stepConfiguration: { drawSeed: 7 },
        },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    const result = await startTraining("p1", "rt-1");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.steps[0].configuration).toEqual({
      minStart: 40,
      maxStart: 170,
      drawSeed: 123,
    });
  });

  it.each([
    ["DOUBLE_DOWN", {}],
    ["RANDOM_TARGETS", { lowestTreble: 7 }],
  ])(
    "mints a draw seed into a %s step beside its template's %o",
    async (key, defaultConfiguration) => {
      vi.mocked(trainingRepo.findRoutineTemplateSteps).mockResolvedValue({
        ...RESOLVED,
        steps: [
          {
            sequenceNumber: 1,
            exerciseTypeKey: key,
            exerciseRulesetVersionKey: `${key}_V1`,
            gameTypeKey: null,
            gameRulesetVersionKey: null,
            durationTypeKey: "MINUTES",
            durationValue: 5,
            defaultConfiguration,
            stepConfiguration: null,
          },
        ],
      } as any);
      vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
      const result = await startTraining("p1", "rt-1");
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.data.steps[0].configuration).toEqual({
        ...defaultConfiguration,
        drawSeed: 123,
      });
    },
  );

  it("adds no draw seed to other step kinds", async () => {
    vi.mocked(trainingRepo.findRoutineTemplateSteps).mockResolvedValue(
      RESOLVED as any,
    );
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    const result = await startTraining("p1", "rt-1");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    for (const step of result.data.steps) {
      expect(step.configuration).not.toHaveProperty("drawSeed");
    }
  });

  it("refuses a GAME step whose ruleset is not routine-eligible", async () => {
    vi.mocked(trainingRepo.findRoutineTemplateSteps).mockResolvedValue({
      ...RESOLVED,
      steps: [
        {
          ...RESOLVED.steps[1],
          gameTypeKey: "501",
          gameRulesetVersionKey: "501_V1",
          defaultConfiguration: {},
        },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    expect(await startTraining("p1", "rt-1")).toMatchObject({
      ok: false,
      code: "VALIDATION_FAILED",
      details: {
        reason: GAME_NOT_ROUTINE_ELIGIBLE,
        steps: [{ sequenceNumber: 4 }],
      },
    });
  });

  it("validates a Score Training step with its own ruleset", async () => {
    vi.mocked(trainingRepo.findRoutineTemplateSteps).mockResolvedValue({
      ...RESOLVED,
      steps: [
        {
          ...RESOLVED.steps[1],
          gameTypeKey: "SCORE_TRAINING",
          gameRulesetVersionKey: "SCORE_TRAINING_V1",
          defaultConfiguration: {
            duration_type: "MINUTES",
            duration_value: 10,
            max_darts_per_turn: 3,
            max_visit_score: 180,
          },
          durationValue: 8,
        },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    const result = await startTraining("p1", "rt-1");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.steps[0]).toMatchObject({
      gameRulesetVersionKey: "SCORE_TRAINING_V1",
      configuration: { duration_value: 8 },
    });
  });

  it("refuses a GAME step whose merged configuration fails its ruleset (issue #392)", async () => {
    vi.mocked(trainingRepo.findRoutineTemplateSteps).mockResolvedValue({
      ...RESOLVED,
      steps: [
        { ...RESOLVED.steps[1], defaultConfiguration: { starting_target: 41 } },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    const result = await startTraining("p1", "rt-1");
    expect(result).toMatchObject({
      ok: false,
      code: "VALIDATION_FAILED",
      details: {
        reason: "invalid step configuration",
        steps: [{ sequenceNumber: 4 }],
      },
    });
  });
});

const SNAPSHOT = {
  routineName: "Balanced Training",
  steps: [
    {
      sequenceNumber: 1,
      exerciseTypeKey: "WARM_UP",
      exerciseRulesetVersionKey: "WARM_UP_V1",
      gameTypeKey: null,
      gameRulesetVersionKey: null,
      durationSeconds: 600,
      configuration: { stepDurationSeconds: 600, phases: [] },
    },
    {
      sequenceNumber: 2,
      exerciseTypeKey: "SWITCHING",
      exerciseRulesetVersionKey: "SWITCHING_V1",
      gameTypeKey: null,
      gameRulesetVersionKey: null,
      durationSeconds: 300,
      configuration: { targets: [20, 19, 18] },
    },
    {
      sequenceNumber: 4,
      exerciseTypeKey: "GAME",
      exerciseRulesetVersionKey: null,
      gameTypeKey: "SCORE_TRAINING",
      gameRulesetVersionKey: "SCORE_TRAINING_V1",
      durationSeconds: 600,
      configuration: { starting_target: 41 },
    },
  ],
};

// startTrainingStep was split into startGameStep/startNonGameStep/
// resolveActiveSessionConflict helpers to clear npx fallow's complexity
// gate; these cases still exercise the exported function end to end and
// all pass unchanged, confirming the split carries no behavior change.
describe("startTrainingStep", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns VALIDATION_FAILED for an out-of-range sequenceNumber", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue(
      SNAPSHOT as any,
    );
    const result = await startTrainingStep("p1", "act-1", 99);
    expect(result).toEqual({
      ok: false,
      code: "VALIDATION_FAILED",
      details: { reason: "unknown sequenceNumber" },
    });
  });

  it("reads the configuration snapshot scoped to the calling player", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue(
      SNAPSHOT as any,
    );
    await startTrainingStep("p1", "act-1", 99);
    expect(trainingRepo.findActivityConfiguration).toHaveBeenCalledWith(
      expect.anything(),
      "act-1",
      "p1",
    );
  });

  it("returns SESSION_OWNERSHIP_MISMATCH when the activity is not the caller's", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue(
      undefined,
    );
    const result = await startTrainingStep("intruder", "act-1", 1);
    expect(result).toEqual({
      ok: false,
      code: "SESSION_OWNERSHIP_MISMATCH",
      details: { activityId: "act-1" },
    });
    expect(sessionRepo.insertExerciseSessionRecord).not.toHaveBeenCalled();
  });

  it("inserts a non-game exercise session for WARM_UP", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue(
      SNAPSHOT as any,
    );
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-warmup");
    vi.mocked(sessionRepo.findExerciseRulesetVersionId).mockResolvedValue(
      "erv-1",
    );
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockResolvedValue({
      sessionId: "generated-id",
    });

    const result = await startTrainingStep("p1", "act-1", 1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.exerciseTypeKey).toBe("WARM_UP");
    expect(sessionRepo.insertExerciseSessionRecord).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        activityId: "act-1",
        exerciseTypeId: "et-warmup",
        exerciseRulesetVersionId: "erv-1",
        routineStepSequenceNumber: 1,
        captureModeId: undefined,
        inputModeId: undefined,
      }),
    );
  });

  it("inserts SWITCHING under the ANALYTICS/VISUAL_BOARD capture pair", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue(
      SNAPSHOT as any,
    );
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-switching");
    vi.mocked(sessionRepo.findExerciseRulesetVersionId).mockResolvedValue(
      "erv-switching",
    );
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(3);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(4);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockResolvedValue({
      sessionId: "generated-id",
    });

    const result = await startTrainingStep("p1", "act-1", 2);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(sessionRepo.findCaptureModeId).toHaveBeenCalledWith(
      expect.anything(),
      "ANALYTICS",
    );
    expect(sessionRepo.findInputModeId).toHaveBeenCalledWith(
      expect.anything(),
      "VISUAL_BOARD",
    );
    expect(sessionRepo.insertExerciseSessionRecord).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        exerciseRulesetVersionId: "erv-switching",
        captureModeId: 3,
        inputModeId: 4,
      }),
    );
  });

  it("inserts TARGET_SCORING under the ANALYTICS/VISUAL_BOARD capture pair", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue({
      routineName: "Custom",
      steps: [
        {
          sequenceNumber: 1,
          exerciseTypeKey: "TARGET_SCORING",
          exerciseRulesetVersionKey: "TARGET_SCORING_V1",
          gameTypeKey: null,
          gameRulesetVersionKey: null,
          durationSeconds: 600,
          configuration: { targets: [20, 19, 18, 25] },
        },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-target");
    vi.mocked(sessionRepo.findExerciseRulesetVersionId).mockResolvedValue(
      "erv-target",
    );
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(3);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(4);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockResolvedValue({
      sessionId: "generated-id",
    });

    const result = await startTrainingStep("p1", "act-1", 1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.exerciseTypeKey).toBe("TARGET_SCORING");
    expect(sessionRepo.insertExerciseSessionRecord).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        exerciseRulesetVersionId: "erv-target",
        captureModeId: 3,
        inputModeId: 4,
      }),
    );
  });

  it("inserts SCORE_THRESHOLD under the ANALYTICS/VISUAL_BOARD capture pair", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue({
      routineName: "Custom",
      steps: [
        {
          sequenceNumber: 1,
          exerciseTypeKey: "SCORE_THRESHOLD",
          exerciseRulesetVersionKey: "SCORE_THRESHOLD_V1",
          gameTypeKey: null,
          gameRulesetVersionKey: null,
          durationSeconds: 600,
          configuration: { threshold: 65 },
        },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-st65");
    vi.mocked(sessionRepo.findExerciseRulesetVersionId).mockResolvedValue(
      "erv-st65",
    );
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(3);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(4);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockResolvedValue({
      sessionId: "generated-id",
    });

    const result = await startTrainingStep("p1", "act-1", 1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.exerciseTypeKey).toBe("SCORE_THRESHOLD");
    expect(sessionRepo.insertExerciseSessionRecord).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        exerciseRulesetVersionId: "erv-st65",
        captureModeId: 3,
        inputModeId: 4,
      }),
    );
  });

  it("inserts BULLSEYE_CHECKOUT under the ANALYTICS/VISUAL_BOARD capture pair", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue({
      routineName: "Custom",
      steps: [
        {
          sequenceNumber: 1,
          exerciseTypeKey: "BULLSEYE_CHECKOUT",
          exerciseRulesetVersionKey: "BULLSEYE_CHECKOUT_V1",
          gameTypeKey: null,
          gameRulesetVersionKey: null,
          durationSeconds: 600,
          configuration: { startScore: 81 },
        },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-bc81");
    vi.mocked(sessionRepo.findExerciseRulesetVersionId).mockResolvedValue(
      "erv-bc81",
    );
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(3);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(4);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockResolvedValue({
      sessionId: "generated-id",
    });

    const result = await startTrainingStep("p1", "act-1", 1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.exerciseTypeKey).toBe("BULLSEYE_CHECKOUT");
    expect(sessionRepo.insertExerciseSessionRecord).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        exerciseRulesetVersionId: "erv-bc81",
        captureModeId: 3,
        inputModeId: 4,
      }),
    );
  });

  it("inserts CHECKOUT_SEQUENCE under the ANALYTICS/VISUAL_BOARD capture pair", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue({
      routineName: "Custom",
      steps: [
        {
          sequenceNumber: 1,
          exerciseTypeKey: "CHECKOUT_SEQUENCE",
          exerciseRulesetVersionKey: "CHECKOUT_SEQUENCE_V1",
          gameTypeKey: null,
          gameRulesetVersionKey: null,
          durationSeconds: 1800,
          configuration: { firstOutshot: 61, lastOutshot: 100, dartLimit: 6 },
        },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-cs");
    vi.mocked(sessionRepo.findExerciseRulesetVersionId).mockResolvedValue(
      "erv-cs",
    );
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(3);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(4);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockResolvedValue({
      sessionId: "generated-id",
    });

    const result = await startTrainingStep("p1", "act-1", 1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.exerciseTypeKey).toBe("CHECKOUT_SEQUENCE");
    expect(sessionRepo.insertExerciseSessionRecord).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        exerciseRulesetVersionId: "erv-cs",
        captureModeId: 3,
        inputModeId: 4,
      }),
    );
  });

  it("inserts RANDOM_CHECKOUT under the ANALYTICS/VISUAL_BOARD capture pair", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue({
      routineName: "Custom",
      steps: [
        {
          sequenceNumber: 1,
          exerciseTypeKey: "RANDOM_CHECKOUT",
          exerciseRulesetVersionKey: "RANDOM_CHECKOUT_V1",
          gameTypeKey: null,
          gameRulesetVersionKey: null,
          durationSeconds: 600,
          configuration: { minStart: 40, maxStart: 170, drawSeed: 123 },
        },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-rc");
    vi.mocked(sessionRepo.findExerciseRulesetVersionId).mockResolvedValue(
      "erv-rc",
    );
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(3);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(4);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockResolvedValue({
      sessionId: "generated-id",
    });

    const result = await startTrainingStep("p1", "act-1", 1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.exerciseTypeKey).toBe("RANDOM_CHECKOUT");
    expect(sessionRepo.insertExerciseSessionRecord).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        exerciseRulesetVersionId: "erv-rc",
        captureModeId: 3,
        inputModeId: 4,
      }),
    );
  });

  it("inserts HIT_COUNT under the ANALYTICS/VISUAL_BOARD capture pair", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue({
      routineName: "Custom",
      steps: [
        {
          sequenceNumber: 1,
          exerciseTypeKey: "HIT_COUNT",
          exerciseRulesetVersionKey: "HIT_COUNT_V1",
          gameTypeKey: null,
          gameRulesetVersionKey: null,
          durationSeconds: 600,
          configuration: {
            targets: [20, 19, 18, 17].map((number) => ({
              kind: "TREBLE",
              number,
            })),
            dartsPerTarget: 9,
          },
        },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-hc");
    vi.mocked(sessionRepo.findExerciseRulesetVersionId).mockResolvedValue(
      "erv-hc",
    );
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(3);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(4);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockResolvedValue({
      sessionId: "generated-id",
    });

    const result = await startTrainingStep("p1", "act-1", 1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.exerciseTypeKey).toBe("HIT_COUNT");
    expect(sessionRepo.insertExerciseSessionRecord).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        exerciseRulesetVersionId: "erv-hc",
        captureModeId: 3,
        inputModeId: 4,
      }),
    );
  });

  it("inserts SWITCHBLADE under the ANALYTICS/VISUAL_BOARD capture pair", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue({
      routineName: "Custom",
      steps: [
        {
          sequenceNumber: 1,
          exerciseTypeKey: "SWITCHBLADE",
          exerciseRulesetVersionKey: "SWITCHBLADE_V1",
          gameTypeKey: null,
          gameRulesetVersionKey: null,
          durationSeconds: 600,
          configuration: {},
        },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-sb");
    vi.mocked(sessionRepo.findExerciseRulesetVersionId).mockResolvedValue(
      "erv-sb",
    );
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(3);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(4);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockResolvedValue({
      sessionId: "generated-id",
    });

    const result = await startTrainingStep("p1", "act-1", 1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.exerciseTypeKey).toBe("SWITCHBLADE");
    expect(sessionRepo.insertExerciseSessionRecord).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        exerciseRulesetVersionId: "erv-sb",
        captureModeId: 3,
        inputModeId: 4,
      }),
    );
  });

  it("inserts DOUBLES_LOCK under the ANALYTICS/VISUAL_BOARD capture pair", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue({
      routineName: "Custom",
      steps: [
        {
          sequenceNumber: 1,
          exerciseTypeKey: "DOUBLES_LOCK",
          exerciseRulesetVersionKey: "DOUBLES_LOCK_V1",
          gameTypeKey: null,
          gameRulesetVersionKey: null,
          durationSeconds: 600,
          configuration: {},
        },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-dl");
    vi.mocked(sessionRepo.findExerciseRulesetVersionId).mockResolvedValue(
      "erv-dl",
    );
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(3);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(4);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockResolvedValue({
      sessionId: "generated-id",
    });

    const result = await startTrainingStep("p1", "act-1", 1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.exerciseTypeKey).toBe("DOUBLES_LOCK");
    expect(sessionRepo.insertExerciseSessionRecord).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        exerciseRulesetVersionId: "erv-dl",
        captureModeId: 3,
        inputModeId: 4,
      }),
    );
  });

  it("inserts HALVE_IT under the ANALYTICS/VISUAL_BOARD capture pair", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue({
      routineName: "Custom",
      steps: [
        {
          sequenceNumber: 1,
          exerciseTypeKey: "HALVE_IT",
          exerciseRulesetVersionKey: "HALVE_IT_V1",
          gameTypeKey: null,
          gameRulesetVersionKey: null,
          durationSeconds: 600,
          configuration: {},
        },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-hi");
    vi.mocked(sessionRepo.findExerciseRulesetVersionId).mockResolvedValue(
      "erv-hi",
    );
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(3);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(4);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockResolvedValue({
      sessionId: "generated-id",
    });

    const result = await startTrainingStep("p1", "act-1", 1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.exerciseTypeKey).toBe("HALVE_IT");
    expect(sessionRepo.insertExerciseSessionRecord).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        exerciseRulesetVersionId: "erv-hi",
        captureModeId: 3,
        inputModeId: 4,
      }),
    );
  });

  it("inserts DOUBLES_SNAKES_LADDERS under the ANALYTICS/VISUAL_BOARD capture pair", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue({
      routineName: "Custom",
      steps: [
        {
          sequenceNumber: 1,
          exerciseTypeKey: "DOUBLES_SNAKES_LADDERS",
          exerciseRulesetVersionKey: "DOUBLES_SNAKES_LADDERS_V1",
          gameTypeKey: null,
          gameRulesetVersionKey: null,
          durationSeconds: 600,
          configuration: {},
        },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-sl");
    vi.mocked(sessionRepo.findExerciseRulesetVersionId).mockResolvedValue(
      "erv-sl",
    );
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(3);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(4);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockResolvedValue({
      sessionId: "generated-id",
    });

    const result = await startTrainingStep("p1", "act-1", 1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.exerciseTypeKey).toBe("DOUBLES_SNAKES_LADDERS");
    expect(sessionRepo.insertExerciseSessionRecord).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        exerciseRulesetVersionId: "erv-sl",
        captureModeId: 3,
        inputModeId: 4,
      }),
    );
  });
  it("inserts VISIT_PATH under the ANALYTICS/VISUAL_BOARD capture pair", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue({
      routineName: "Custom",
      steps: [
        {
          sequenceNumber: 1,
          exerciseTypeKey: "VISIT_PATH",
          exerciseRulesetVersionKey: "VISIT_PATH_V1",
          gameTypeKey: null,
          gameRulesetVersionKey: null,
          durationSeconds: 600,
          configuration: {},
        },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-vp");
    vi.mocked(sessionRepo.findExerciseRulesetVersionId).mockResolvedValue(
      "erv-vp",
    );
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(3);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(4);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockResolvedValue({
      sessionId: "generated-id",
    });

    const result = await startTrainingStep("p1", "act-1", 1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.exerciseTypeKey).toBe("VISIT_PATH");
    expect(sessionRepo.insertExerciseSessionRecord).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        exerciseRulesetVersionId: "erv-vp",
        captureModeId: 3,
        inputModeId: 4,
      }),
    );
  });
  it("inserts DOUBLES_COUNTDOWN under the ANALYTICS/VISUAL_BOARD capture pair", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue({
      routineName: "Custom",
      steps: [
        {
          sequenceNumber: 1,
          exerciseTypeKey: "DOUBLES_COUNTDOWN",
          exerciseRulesetVersionKey: "DOUBLES_COUNTDOWN_V1",
          gameTypeKey: null,
          gameRulesetVersionKey: null,
          durationSeconds: 600,
          configuration: {},
        },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-dc");
    vi.mocked(sessionRepo.findExerciseRulesetVersionId).mockResolvedValue(
      "erv-dc",
    );
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(3);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(4);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockResolvedValue({
      sessionId: "generated-id",
    });

    const result = await startTrainingStep("p1", "act-1", 1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.exerciseTypeKey).toBe("DOUBLES_COUNTDOWN");
    expect(sessionRepo.insertExerciseSessionRecord).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        exerciseRulesetVersionId: "erv-dc",
        captureModeId: 3,
        inputModeId: 4,
      }),
    );
  });
  it("inserts MARKS_TO_CLOSE under the ANALYTICS/VISUAL_BOARD capture pair", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue({
      routineName: "Custom",
      steps: [
        {
          sequenceNumber: 1,
          exerciseTypeKey: "MARKS_TO_CLOSE",
          exerciseRulesetVersionKey: "MARKS_TO_CLOSE_V1",
          gameTypeKey: null,
          gameRulesetVersionKey: null,
          durationSeconds: 600,
          configuration: {},
        },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-mc");
    vi.mocked(sessionRepo.findExerciseRulesetVersionId).mockResolvedValue(
      "erv-mc",
    );
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(3);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(4);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockResolvedValue({
      sessionId: "generated-id",
    });

    const result = await startTrainingStep("p1", "act-1", 1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.exerciseTypeKey).toBe("MARKS_TO_CLOSE");
    expect(sessionRepo.insertExerciseSessionRecord).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        exerciseRulesetVersionId: "erv-mc",
        captureModeId: 3,
        inputModeId: 4,
      }),
    );
  });
  it("inserts BULL_RUN under the ANALYTICS/VISUAL_BOARD capture pair", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue({
      routineName: "Custom",
      steps: [
        {
          sequenceNumber: 1,
          exerciseTypeKey: "BULL_RUN",
          exerciseRulesetVersionKey: "BULL_RUN_V1",
          gameTypeKey: null,
          gameRulesetVersionKey: null,
          durationSeconds: 600,
          configuration: {},
        },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-mc");
    vi.mocked(sessionRepo.findExerciseRulesetVersionId).mockResolvedValue(
      "erv-mc",
    );
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(3);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(4);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockResolvedValue({
      sessionId: "generated-id",
    });

    const result = await startTrainingStep("p1", "act-1", 1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.exerciseTypeKey).toBe("BULL_RUN");
    expect(sessionRepo.insertExerciseSessionRecord).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        exerciseRulesetVersionId: "erv-mc",
        captureModeId: 3,
        inputModeId: 4,
      }),
    );
  });
  it("inserts CHECKOUT_PYRAMID under the ANALYTICS/VISUAL_BOARD capture pair", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue({
      routineName: "Custom",
      steps: [
        {
          sequenceNumber: 1,
          exerciseTypeKey: "CHECKOUT_PYRAMID",
          exerciseRulesetVersionKey: "CHECKOUT_PYRAMID_V1",
          gameTypeKey: null,
          gameRulesetVersionKey: null,
          durationSeconds: 600,
          configuration: {},
        },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-cp");
    vi.mocked(sessionRepo.findExerciseRulesetVersionId).mockResolvedValue(
      "erv-cp",
    );
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(3);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(4);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockResolvedValue({
      sessionId: "generated-id",
    });

    const result = await startTrainingStep("p1", "act-1", 1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.exerciseTypeKey).toBe("CHECKOUT_PYRAMID");
    expect(sessionRepo.insertExerciseSessionRecord).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        exerciseRulesetVersionId: "erv-cp",
        captureModeId: 3,
        inputModeId: 4,
      }),
    );
  });

  it("inserts SETUP_FINISH under the ANALYTICS/VISUAL_BOARD capture pair", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue({
      routineName: "Custom",
      steps: [
        {
          sequenceNumber: 1,
          exerciseTypeKey: "SETUP_FINISH",
          exerciseRulesetVersionKey: "SETUP_FINISH_V1",
          gameTypeKey: null,
          gameRulesetVersionKey: null,
          durationSeconds: 600,
          configuration: {},
        },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-sf");
    vi.mocked(sessionRepo.findExerciseRulesetVersionId).mockResolvedValue(
      "erv-sf",
    );
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(3);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(4);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockResolvedValue({
      sessionId: "generated-id",
    });

    const result = await startTrainingStep("p1", "act-1", 1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.exerciseTypeKey).toBe("SETUP_FINISH");
    expect(sessionRepo.insertExerciseSessionRecord).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        exerciseRulesetVersionId: "erv-sf",
        captureModeId: 3,
        inputModeId: 4,
      }),
    );
  });

  it.each([
    "HALVING_DOUBLES",
    "CHECKOUT_TIERS",
    "JDC_CHALLENGE",
    "CLOSE_SEQUENCE",
    "EXACT_TOTAL",
    "CRICKET_NUMBERS",
    "DOUBLE_DOWN",
    "RANDOM_TARGETS",
  ])(
    "inserts %s under the ANALYTICS/VISUAL_BOARD capture pair",
    async (key) => {
      vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue({
        routineName: "Custom",
        steps: [
          {
            sequenceNumber: 1,
            exerciseTypeKey: key,
            exerciseRulesetVersionKey: `${key}_V1`,
            gameTypeKey: null,
            gameRulesetVersionKey: null,
            durationSeconds: 600,
            configuration: {},
          },
        ],
      } as any);
      vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
      vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-hd");
      vi.mocked(sessionRepo.findExerciseRulesetVersionId).mockResolvedValue(
        "erv-hd",
      );
      vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(3);
      vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(4);
      vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
      vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
      vi.mocked(sessionRepo.insertExerciseSessionRecord).mockResolvedValue({
        sessionId: "generated-id",
      });

      const result = await startTrainingStep("p1", "act-1", 1);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.data.exerciseTypeKey).toBe(key);
      expect(sessionRepo.insertExerciseSessionRecord).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          exerciseRulesetVersionId: "erv-hd",
          captureModeId: 3,
          inputModeId: 4,
        }),
      );
    },
  );

  it("inserts BULL_UP under the ANALYTICS/VISUAL_BOARD capture pair", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue({
      routineName: "Custom",
      steps: [
        {
          sequenceNumber: 1,
          exerciseTypeKey: "BULL_UP",
          exerciseRulesetVersionKey: "BULL_UP_V1",
          gameTypeKey: null,
          gameRulesetVersionKey: null,
          durationSeconds: 300,
          configuration: {},
        },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-bu");
    vi.mocked(sessionRepo.findExerciseRulesetVersionId).mockResolvedValue(
      "erv-bu",
    );
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(3);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(4);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockResolvedValue({
      sessionId: "generated-id",
    });

    const result = await startTrainingStep("p1", "act-1", 1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.exerciseTypeKey).toBe("BULL_UP");
    expect(sessionRepo.insertExerciseSessionRecord).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        exerciseRulesetVersionId: "erv-bu",
        captureModeId: 3,
        inputModeId: 4,
      }),
    );
  });

  it("inserts a GAME exercise session for Score Training, resolving SCORE_TRAINING_V1", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue(
      SNAPSHOT as any,
    );
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-game");
    vi.mocked(sessionRepo.findGameTypeAndRuleset).mockResolvedValue({
      gameTypeId: "gt-score",
      rulesetVersionId: "rv-score-1",
    });
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockResolvedValue({
      sessionId: "generated-id",
    });

    const result = await startTrainingStep("p1", "act-1", 4);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.gameTypeKey).toBe("SCORE_TRAINING");
    expect(result.data.rulesetVersionKey).toBe("SCORE_TRAINING_V1");
    expect(sessionRepo.findGameTypeAndRuleset).toHaveBeenCalledWith(
      expect.anything(),
      "SCORE_TRAINING",
      "SCORE_TRAINING_V1",
    );
  });

  it("refuses a GAME step whose snapshot ruleset is not routine-eligible, before any lookup", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue({
      ...SNAPSHOT,
      steps: [
        {
          ...SNAPSHOT.steps[2],
          gameTypeKey: "501",
          gameRulesetVersionKey: "501_V1",
        },
      ],
    } as any);
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");

    const result = await startTrainingStep("p1", "act-1", 4);

    expect(result).toEqual({
      ok: false,
      code: "VALIDATION_FAILED",
      details: { reason: GAME_NOT_ROUTINE_ELIGIBLE },
    });
    expect(sessionRepo.findGameTypeAndRuleset).not.toHaveBeenCalled();
    expect(sessionRepo.insertExerciseSessionRecord).not.toHaveBeenCalled();
  });

  it("fails a GAME step with INTERNAL_ERROR when reference data is missing", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue(
      SNAPSHOT as any,
    );
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue(undefined);
    vi.mocked(sessionRepo.findGameTypeAndRuleset).mockResolvedValue({
      gameTypeId: "gt-score",
      rulesetVersionId: "rv-score-1",
    });
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");

    const result = await startTrainingStep("p1", "act-1", 4);

    expect(result).toEqual({
      ok: false,
      code: "INTERNAL_ERROR",
      details: { reason: "reference data missing" },
    });
    expect(sessionRepo.insertExerciseSessionRecord).not.toHaveBeenCalled();
  });

  it("returns SESSION_ALREADY_ACTIVE when the Score Training insert hits the unique-active conflict", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue(
      SNAPSHOT as any,
    );
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-game");
    vi.mocked(sessionRepo.findGameTypeAndRuleset).mockResolvedValue({
      gameTypeId: "gt-score",
      rulesetVersionId: "rv-score-1",
    });
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockRejectedValue({
      code: "23505",
      constraint: "uq_sessions_single_active",
    });
    vi.mocked(sessionRepo.findActiveSessionForGameType).mockResolvedValue({
      sessionId: "active-1",
      startedAt: "2026-09-12T00:00:00Z",
    });

    const result = await startTrainingStep("p1", "act-1", 4);
    expect(result).toMatchObject({
      ok: false,
      code: "SESSION_ALREADY_ACTIVE",
      details: { sessionId: "active-1" },
    });
  });

  it("does not read any other insert failure as an active session", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue(
      SNAPSHOT as any,
    );
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-switching");
    vi.mocked(sessionRepo.findExerciseRulesetVersionId).mockResolvedValue(
      "erv-switching",
    );
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(3);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(4);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    const failure = { code: "23505", constraint: "uq_other" };
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockRejectedValue(
      failure,
    );

    await expect(startTrainingStep("p1", "act-1", 2)).rejects.toBe(failure);
  });

  it("returns SESSION_ALREADY_ACTIVE when a non-game step hits the unique-active conflict", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue(
      SNAPSHOT as any,
    );
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-switching");
    vi.mocked(sessionRepo.findExerciseRulesetVersionId).mockResolvedValue(
      "erv-switching",
    );
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(3);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(4);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockRejectedValue({
      code: "23505",
      constraint: "uq_sessions_single_active",
    });
    vi.mocked(sessionRepo.findActiveSessionForExerciseType).mockResolvedValue({
      sessionId: "active-switching",
      startedAt: "2026-09-16T00:00:00Z",
    });

    const result = await startTrainingStep("p1", "act-1", 2);

    expect(result).toMatchObject({
      ok: false,
      code: "SESSION_ALREADY_ACTIVE",
      details: { sessionId: "active-switching" },
    });
    expect(sessionRepo.findActiveSessionForExerciseType).toHaveBeenCalledWith(
      expect.anything(),
      "p1",
      "et-switching",
    );
  });

  it("rethrows a non-conflict failure from a non-game step insert", async () => {
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue(
      SNAPSHOT as any,
    );
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(1);
    vi.mocked(sessionRepo.findExerciseTypeId).mockResolvedValue("et-switching");
    vi.mocked(sessionRepo.findExerciseRulesetVersionId).mockResolvedValue(
      "erv-switching",
    );
    vi.mocked(sessionRepo.findCaptureModeId).mockResolvedValue(3);
    vi.mocked(sessionRepo.findInputModeId).mockResolvedValue(4);
    vi.mocked(sessionRepo.findParticipantTypeId).mockResolvedValue(2);
    vi.mocked(sessionRepo.findPlayerDisplayName).mockResolvedValue("Levi");
    vi.mocked(sessionRepo.insertExerciseSessionRecord).mockRejectedValue(
      new Error("connection lost"),
    );

    await expect(startTrainingStep("p1", "act-1", 2)).rejects.toThrow(
      "connection lost",
    );
  });
});

const ACTIVE_STATUS_ID = 1;
const COMPLETED_STATUS_ID = 2;
const ABANDONED_STATUS_ID = 3;

function mockStatusIds() {
  vi.mocked(sessionRepo.findGameStatusId).mockImplementation(
    async (_db: unknown, key: string) =>
      ({
        ACTIVE: ACTIVE_STATUS_ID,
        COMPLETED: COMPLETED_STATUS_ID,
        ABANDONED: ABANDONED_STATUS_ID,
      })[key],
  );
}

describe("completeTraining", () => {
  beforeEach(() => vi.clearAllMocks());

  it("marks the activity completed, guarding on the ACTIVE status", async () => {
    mockStatusIds();
    vi.mocked(trainingRepo.updateActivityStatusRecord).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-09-12T12:00:00.000Z",
    });
    const result = await completeTraining("p1", "act-1");
    expect(result).toEqual({
      ok: true,
      data: { activityId: "act-1", completedAt: "2026-09-12T12:00:00.000Z" },
    });
    expect(trainingRepo.updateActivityStatusRecord).toHaveBeenCalledWith(
      expect.anything(),
      {
        activityId: "act-1",
        playerId: "p1",
        statusId: COMPLETED_STATUS_ID,
        expectedStatusId: ACTIVE_STATUS_ID,
      },
    );
    expect(trainingRepo.closeOpenStepSessions).not.toHaveBeenCalled();
  });

  it("returns NOT_FOUND when the activity does not belong to the player", async () => {
    mockStatusIds();
    vi.mocked(trainingRepo.updateActivityStatusRecord).mockResolvedValue(
      undefined,
    );
    vi.mocked(trainingRepo.findActivityStatus).mockResolvedValue(undefined);
    const result = await completeTraining("p1", "act-1");
    expect(result).toEqual({
      ok: false,
      code: "NOT_FOUND",
      details: { activityId: "act-1" },
    });
  });
});

describe("abandonTraining", () => {
  beforeEach(() => vi.clearAllMocks());

  it("marks the activity abandoned", async () => {
    mockStatusIds();
    vi.mocked(trainingRepo.updateActivityStatusRecord).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-09-13T12:00:00.000Z",
    });
    const result = await abandonTraining("p1", "act-1");
    expect(result).toEqual({
      ok: true,
      data: { activityId: "act-1", completedAt: "2026-09-13T12:00:00.000Z" },
    });
    expect(sessionRepo.findGameStatusId).toHaveBeenCalledWith(
      expect.anything(),
      "ABANDONED",
    );
    expect(trainingRepo.updateActivityStatusRecord).toHaveBeenCalledWith(
      expect.anything(),
      {
        activityId: "act-1",
        playerId: "p1",
        statusId: ABANDONED_STATUS_ID,
        expectedStatusId: ACTIVE_STATUS_ID,
      },
    );
  });

  it("closes the activity's open step sessions with it", async () => {
    mockStatusIds();
    vi.mocked(trainingRepo.updateActivityStatusRecord).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-09-13T12:00:00.000Z",
    });
    await abandonTraining("p1", "act-1");
    expect(trainingRepo.closeOpenStepSessions).toHaveBeenCalledWith(
      expect.anything(),
      { activityId: "act-1", abandonedStatusId: ABANDONED_STATUS_ID },
    );
  });

  it("leaves step sessions alone when the activity was not abandoned", async () => {
    mockStatusIds();
    vi.mocked(trainingRepo.updateActivityStatusRecord).mockResolvedValue(
      undefined,
    );
    vi.mocked(trainingRepo.findActivityStatus).mockResolvedValue({
      statusId: COMPLETED_STATUS_ID,
    });
    await abandonTraining("p1", "act-1");
    expect(trainingRepo.closeOpenStepSessions).not.toHaveBeenCalled();
  });

  it("returns SESSION_ALREADY_COMPLETED when the activity already reached a terminal status", async () => {
    mockStatusIds();
    vi.mocked(trainingRepo.updateActivityStatusRecord).mockResolvedValue(
      undefined,
    );
    vi.mocked(trainingRepo.findActivityStatus).mockResolvedValue({
      statusId: COMPLETED_STATUS_ID,
    });
    const result = await abandonTraining("p1", "act-1");
    expect(result).toEqual({
      ok: false,
      code: "SESSION_ALREADY_COMPLETED",
      details: { activityId: "act-1" },
    });
  });

  it("returns NOT_FOUND when the activity does not belong to the player", async () => {
    mockStatusIds();
    vi.mocked(trainingRepo.updateActivityStatusRecord).mockResolvedValue(
      undefined,
    );
    vi.mocked(trainingRepo.findActivityStatus).mockResolvedValue(undefined);
    const result = await abandonTraining("p1", "act-1");
    expect(result).toEqual({
      ok: false,
      code: "NOT_FOUND",
      details: { activityId: "act-1" },
    });
  });

  it("returns INTERNAL_ERROR when the ABANDONED status lookup is missing", async () => {
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(undefined);
    const result = await abandonTraining("p1", "act-1");
    expect(result).toEqual({
      ok: false,
      code: "INTERNAL_ERROR",
      details: { reason: "reference data missing" },
    });
  });
});

describe("resumeTraining", () => {
  beforeEach(() => vi.clearAllMocks());

  const SNAPSHOT = {
    routineTemplateId: "rt-1",
    routineName: "Balanced Training",
    steps: [
      { sequenceNumber: 1, exerciseTypeKey: "WARM_UP" },
      { sequenceNumber: 2, exerciseTypeKey: "SWITCHING" },
      { sequenceNumber: 4, exerciseTypeKey: "GAME" },
    ],
  };

  function openActivity(completed: number[]) {
    mockStatusIds();
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue(
      SNAPSHOT as any,
    );
    vi.mocked(trainingRepo.findActivityStatus).mockResolvedValue({
      statusId: ACTIVE_STATUS_ID,
    });
    vi.mocked(trainingRepo.findCompletedStepSequenceNumbers).mockResolvedValue(
      completed,
    );
  }

  it("returns SESSION_OWNERSHIP_MISMATCH when the activity is not the caller's", async () => {
    mockStatusIds();
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue(
      undefined,
    );
    const result = await resumeTraining("p1", "act-1");
    expect(result).toEqual({
      ok: false,
      code: "SESSION_OWNERSHIP_MISMATCH",
      details: { activityId: "act-1" },
    });
    expect(trainingRepo.closeOpenStepSessions).not.toHaveBeenCalled();
  });

  it("returns SESSION_ALREADY_COMPLETED for an activity that already ended", async () => {
    openActivity([]);
    vi.mocked(trainingRepo.findActivityStatus).mockResolvedValue({
      statusId: COMPLETED_STATUS_ID,
    });
    const result = await resumeTraining("p1", "act-1");
    expect(result).toEqual({
      ok: false,
      code: "SESSION_ALREADY_COMPLETED",
      details: { activityId: "act-1" },
    });
    expect(trainingRepo.closeOpenStepSessions).not.toHaveBeenCalled();
  });

  it("abandons the half-played step session and resumes at the first unfinished step", async () => {
    openActivity([1, 2]);
    const result = await resumeTraining("p1", "act-1");
    expect(result).toEqual({
      ok: true,
      data: {
        activityId: "act-1",
        routineTemplateId: "rt-1",
        routineName: "Balanced Training",
        steps: SNAPSHOT.steps,
        completedStepCount: 2,
      },
    });
    expect(trainingRepo.closeOpenStepSessions).toHaveBeenCalledWith(
      expect.anything(),
      { activityId: "act-1", abandonedStatusId: ABANDONED_STATUS_ID },
    );
    expect(trainingRepo.findCompletedStepSequenceNumbers).toHaveBeenCalledWith(
      expect.anything(),
      { activityId: "act-1", completedStatusId: COMPLETED_STATUS_ID },
    );
  });

  it("counts only the leading run of completed steps", async () => {
    openActivity([2]);
    const result = await resumeTraining("p1", "act-1");
    expect(result.ok && result.data.completedStepCount).toBe(0);
  });

  it("restarts at step one when no step finished", async () => {
    openActivity([]);
    const result = await resumeTraining("p1", "act-1");
    expect(result.ok && result.data.completedStepCount).toBe(0);
  });

  it("completes an activity whose every step already finished and reports it fully done", async () => {
    openActivity([1, 2, 4]);
    vi.mocked(trainingRepo.updateActivityStatusRecord).mockResolvedValue({
      activityId: "act-1",
      completedAt: "2026-09-30T12:00:00.000Z",
    });
    const result = await resumeTraining("p1", "act-1");
    expect(result.ok && result.data.completedStepCount).toBe(3);
    expect(trainingRepo.updateActivityStatusRecord).toHaveBeenCalledWith(
      expect.anything(),
      {
        activityId: "act-1",
        playerId: "p1",
        statusId: COMPLETED_STATUS_ID,
        expectedStatusId: ACTIVE_STATUS_ID,
      },
    );
  });

  it("returns INTERNAL_ERROR when reference data is missing", async () => {
    vi.mocked(sessionRepo.findGameStatusId).mockResolvedValue(undefined);
    vi.mocked(trainingRepo.findActivityConfiguration).mockResolvedValue(
      SNAPSHOT as any,
    );
    const result = await resumeTraining("p1", "act-1");
    expect(result).toEqual({
      ok: false,
      code: "INTERNAL_ERROR",
      details: { reason: "reference data missing" },
    });
  });
});

describe("listTrainingCompletions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reads the caller's completions since the instant", async () => {
    const items = [
      {
        activityId: "act-1",
        routineTemplateId: "rt-1",
        routineName: "Balanced Training",
        completedAt: "2026-09-22T08:00:00.000Z",
      },
    ];
    vi.mocked(trainingRepo.findTrainingCompletions).mockResolvedValue(items);
    const result = await listTrainingCompletions(
      "p1",
      "2026-09-22T00:00:00.000Z",
    );
    expect(trainingRepo.findTrainingCompletions).toHaveBeenCalledWith(
      {},
      "p1",
      "2026-09-22T00:00:00.000Z",
    );
    expect(result).toEqual({ ok: true, data: { items, nextCursor: null } });
  });
});
