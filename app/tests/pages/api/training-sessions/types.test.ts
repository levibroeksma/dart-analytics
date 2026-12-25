import { describe, expect, it } from "vitest";
import {
  StartTrainingRequest,
  StartTrainingResponse,
  ResumeTrainingResponse,
  StartTrainingStepRequest,
  StartTrainingStepResponse,
  CompleteTrainingResponse,
  AbandonTrainingResponse,
  TrainingCompletionsQuery,
  TrainingCompletionListResponse,
} from "@routes/training-sessions/types";

describe("StartTrainingRequest", () => {
  it("accepts a routineTemplateId", () => {
    expect(
      StartTrainingRequest.safeParse({ routineTemplateId: "rt-1" }).success,
    ).toBe(true);
  });

  it("rejects a missing routineTemplateId", () => {
    expect(StartTrainingRequest.safeParse({}).success).toBe(false);
  });

  it("rejects the retired routineTemplateName key", () => {
    expect(
      StartTrainingRequest.safeParse({ routineTemplateName: "x" }).success,
    ).toBe(false);
  });
});

describe("StartTrainingResponse", () => {
  it("accepts a resolved step list", () => {
    expect(
      StartTrainingResponse.safeParse({
        activityId: "act-1",
        routineTemplateId: "rt-1",
        routineName: "Balanced Training",
        steps: [
          {
            sequenceNumber: 1,
            exerciseTypeKey: "WARM_UP",
            exerciseRulesetVersionKey: "WARM_UP_V1",
            gameTypeKey: null,
            gameRulesetVersionKey: null,
            durationSeconds: 600,
            configuration: { stepDurationSeconds: 600 },
          },
        ],
      }).success,
    ).toBe(true);
  });

  it("accepts a TARGET_SCORING step", () => {
    expect(
      StartTrainingResponse.safeParse({
        activityId: "act-1",
        routineTemplateId: "rt-1",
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
      }).success,
    ).toBe(true);
  });

  it("accepts a SCORE_THRESHOLD step", () => {
    expect(
      StartTrainingResponse.safeParse({
        activityId: "act-1",
        routineTemplateId: "rt-1",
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
      }).success,
    ).toBe(true);
  });

  it("accepts a BULLSEYE_CHECKOUT step", () => {
    expect(
      StartTrainingResponse.safeParse({
        activityId: "act-1",
        routineTemplateId: "rt-1",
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
      }).success,
    ).toBe(true);
  });

  it("accepts a CHECKOUT_SEQUENCE step", () => {
    expect(
      StartTrainingResponse.safeParse({
        activityId: "act-1",
        routineTemplateId: "rt-1",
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
      }).success,
    ).toBe(true);
  });

  it("accepts a RANDOM_CHECKOUT step", () => {
    expect(
      StartTrainingResponse.safeParse({
        activityId: "act-1",
        routineTemplateId: "rt-1",
        routineName: "Custom",
        steps: [
          {
            sequenceNumber: 1,
            exerciseTypeKey: "RANDOM_CHECKOUT",
            exerciseRulesetVersionKey: "RANDOM_CHECKOUT_V1",
            gameTypeKey: null,
            gameRulesetVersionKey: null,
            durationSeconds: 600,
            configuration: { minStart: 40, maxStart: 170, drawSeed: 7 },
          },
        ],
      }).success,
    ).toBe(true);
  });

  it("accepts a HIT_COUNT step", () => {
    expect(
      StartTrainingResponse.safeParse({
        activityId: "act-1",
        routineTemplateId: "rt-1",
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
              targets: [{ kind: "TREBLE", number: 20 }],
              dartsPerTarget: 9,
            },
          },
        ],
      }).success,
    ).toBe(true);
  });

  it("accepts a SWITCHBLADE step", () => {
    expect(
      StartTrainingResponse.safeParse({
        activityId: "act-1",
        routineTemplateId: "rt-1",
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
      }).success,
    ).toBe(true);
  });

  it("accepts a DOUBLES_LOCK step", () => {
    expect(
      StartTrainingResponse.safeParse({
        activityId: "act-1",
        routineTemplateId: "rt-1",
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
      }).success,
    ).toBe(true);
  });

  it("accepts a HALVE_IT step", () => {
    expect(
      StartTrainingResponse.safeParse({
        activityId: "act-1",
        routineTemplateId: "rt-1",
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
      }).success,
    ).toBe(true);
  });

  it("accepts a DOUBLES_SNAKES_LADDERS step", () => {
    expect(
      StartTrainingResponse.safeParse({
        activityId: "act-1",
        routineTemplateId: "rt-1",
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
      }).success,
    ).toBe(true);
  });

  it("accepts a VISIT_PATH step", () => {
    expect(
      StartTrainingResponse.safeParse({
        activityId: "act-1",
        routineTemplateId: "rt-1",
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
      }).success,
    ).toBe(true);
  });
  it("accepts a DOUBLES_COUNTDOWN step", () => {
    expect(
      StartTrainingResponse.safeParse({
        activityId: "act-1",
        routineTemplateId: "rt-1",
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
      }).success,
    ).toBe(true);
  });
  it("accepts a MARKS_TO_CLOSE step", () => {
    expect(
      StartTrainingResponse.safeParse({
        activityId: "act-1",
        routineTemplateId: "rt-1",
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
      }).success,
    ).toBe(true);
  });
  it("accepts a BULL_RUN step", () => {
    expect(
      StartTrainingResponse.safeParse({
        activityId: "act-1",
        routineTemplateId: "rt-1",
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
      }).success,
    ).toBe(true);
  });
  it("accepts a CHECKOUT_PYRAMID step", () => {
    expect(
      StartTrainingResponse.safeParse({
        activityId: "act-1",
        routineTemplateId: "rt-1",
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
      }).success,
    ).toBe(true);
  });

  it("accepts a SETUP_FINISH step", () => {
    expect(
      StartTrainingResponse.safeParse({
        activityId: "act-1",
        routineTemplateId: "rt-1",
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
      }).success,
    ).toBe(true);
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
  ])("accepts a %s step", (key) => {
    expect(
      StartTrainingResponse.safeParse({
        activityId: "act-1",
        routineTemplateId: "rt-1",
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
      }).success,
    ).toBe(true);
  });

  it("accepts a BULL_UP step", () => {
    expect(
      StartTrainingResponse.safeParse({
        activityId: "act-1",
        routineTemplateId: "rt-1",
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
      }).success,
    ).toBe(true);
  });

  it("rejects a step whose configuration is not a string-keyed object", () => {
    expect(
      StartTrainingResponse.safeParse({
        activityId: "act-1",
        routineTemplateId: "rt-1",
        routineName: "Balanced Training",
        steps: [
          {
            sequenceNumber: 1,
            exerciseTypeKey: "WARM_UP",
            exerciseRulesetVersionKey: "WARM_UP_V1",
            gameTypeKey: null,
            gameRulesetVersionKey: null,
            durationSeconds: 600,
            configuration: [600],
          },
        ],
      }).success,
    ).toBe(false);
  });

  it("rejects an unknown exerciseTypeKey", () => {
    expect(
      StartTrainingResponse.safeParse({
        activityId: "act-1",
        routineTemplateId: "rt-1",
        routineName: "Balanced Training",
        steps: [
          {
            sequenceNumber: 1,
            exerciseTypeKey: "UNKNOWN",
            exerciseRulesetVersionKey: null,
            gameTypeKey: null,
            gameRulesetVersionKey: null,
            durationSeconds: 600,
            configuration: {},
          },
        ],
      }).success,
    ).toBe(false);
  });
});

describe("StartTrainingStepRequest", () => {
  it("accepts an empty body", () => {
    expect(StartTrainingStepRequest.safeParse({}).success).toBe(true);
  });

  it("rejects an unexpected field", () => {
    expect(StartTrainingStepRequest.safeParse({ extra: true }).success).toBe(
      false,
    );
  });
});

describe("StartTrainingStepResponse", () => {
  it("accepts a GAME step's response", () => {
    expect(
      StartTrainingStepResponse.safeParse({
        sessionId: "s1",
        exerciseTypeKey: "GAME",
        configuration: { starting_target: 41 },
        participant: { ref: "pt1", displayName: "Levi" },
        gameTypeKey: "TUOD",
        rulesetVersionKey: "TUOD_V1",
        captureModeKey: "ANALYTICS",
        inputModeKey: "VISUAL_BOARD",
      }).success,
    ).toBe(true);
  });

  it("accepts a non-game step's response with no gameTypeKey", () => {
    expect(
      StartTrainingStepResponse.safeParse({
        sessionId: "s1",
        exerciseTypeKey: "WARM_UP",
        configuration: {},
        participant: { ref: "pt1", displayName: "Levi" },
      }).success,
    ).toBe(true);
  });

  it("accepts a CHECKOUT_SEQUENCE step's response", () => {
    expect(
      StartTrainingStepResponse.safeParse({
        sessionId: "s1",
        exerciseTypeKey: "CHECKOUT_SEQUENCE",
        configuration: { firstOutshot: 61, lastOutshot: 100, dartLimit: 6 },
        participant: { ref: "pt1", displayName: "Levi" },
        captureModeKey: "ANALYTICS",
        inputModeKey: "VISUAL_BOARD",
      }).success,
    ).toBe(true);
  });

  it("accepts a RANDOM_CHECKOUT step's response", () => {
    expect(
      StartTrainingStepResponse.safeParse({
        sessionId: "s1",
        exerciseTypeKey: "RANDOM_CHECKOUT",
        configuration: { minStart: 40, maxStart: 170, drawSeed: 7 },
        participant: { ref: "pt1", displayName: "Levi" },
        captureModeKey: "ANALYTICS",
        inputModeKey: "VISUAL_BOARD",
      }).success,
    ).toBe(true);
  });

  it("accepts a HIT_COUNT step's response", () => {
    expect(
      StartTrainingStepResponse.safeParse({
        sessionId: "s1",
        exerciseTypeKey: "HIT_COUNT",
        configuration: {
          targets: [{ kind: "TREBLE", number: 20 }],
          dartsPerTarget: 9,
        },
        participant: { ref: "pt1", displayName: "Levi" },
        captureModeKey: "ANALYTICS",
        inputModeKey: "VISUAL_BOARD",
      }).success,
    ).toBe(true);
  });

  it("accepts a SWITCHBLADE step's response", () => {
    expect(
      StartTrainingStepResponse.safeParse({
        sessionId: "s1",
        exerciseTypeKey: "SWITCHBLADE",
        configuration: {},
        participant: { ref: "pt1", displayName: "Levi" },
        captureModeKey: "ANALYTICS",
        inputModeKey: "VISUAL_BOARD",
      }).success,
    ).toBe(true);
  });

  it("accepts a DOUBLES_LOCK step's response", () => {
    expect(
      StartTrainingStepResponse.safeParse({
        sessionId: "s1",
        exerciseTypeKey: "DOUBLES_LOCK",
        configuration: {},
        participant: { ref: "pt1", displayName: "Levi" },
        captureModeKey: "ANALYTICS",
        inputModeKey: "VISUAL_BOARD",
      }).success,
    ).toBe(true);
  });

  it("accepts a BULL_UP step's response", () => {
    expect(
      StartTrainingStepResponse.safeParse({
        sessionId: "s1",
        exerciseTypeKey: "BULL_UP",
        configuration: {},
        participant: { ref: "pt1", displayName: "Levi" },
        captureModeKey: "ANALYTICS",
        inputModeKey: "VISUAL_BOARD",
      }).success,
    ).toBe(true);
  });
});

describe("CompleteTrainingResponse", () => {
  it("accepts an activityId and completedAt", () => {
    expect(
      CompleteTrainingResponse.safeParse({
        activityId: "act-1",
        completedAt: "2026-09-12T12:00:00.000Z",
      }).success,
    ).toBe(true);
  });
});

describe("AbandonTrainingResponse", () => {
  it("accepts an activityId and completedAt", () => {
    expect(
      AbandonTrainingResponse.safeParse({
        activityId: "act-1",
        completedAt: "2026-09-13T12:00:00.000Z",
      }).success,
    ).toBe(true);
  });
});

describe("TrainingCompletionsQuery", () => {
  it("accepts an ISO instant with offset", () => {
    expect(
      TrainingCompletionsQuery.safeParse({
        since: "2026-09-22T00:00:00+02:00",
      }).success,
    ).toBe(true);
  });

  it("rejects a missing or non-ISO since", () => {
    expect(TrainingCompletionsQuery.safeParse({}).success).toBe(false);
    expect(TrainingCompletionsQuery.safeParse({ since: "today" }).success).toBe(
      false,
    );
  });
});

describe("TrainingCompletionListResponse", () => {
  it("accepts a list of completions", () => {
    expect(
      TrainingCompletionListResponse.safeParse({
        items: [
          {
            activityId: "act-1",
            routineTemplateId: "rt-1",
            routineName: "Balanced Training",
            completedAt: "2026-09-22T08:00:00.000Z",
          },
        ],
        nextCursor: null,
      }).success,
    ).toBe(true);
  });
});

describe("ResumeTrainingResponse", () => {
  const base = {
    activityId: "act-1",
    routineTemplateId: "rt-1",
    routineName: "Balanced Training",
    steps: [],
  };

  it("extends the start response with how many leading steps finished", () => {
    expect(
      ResumeTrainingResponse.safeParse({ ...base, completedStepCount: 2 })
        .success,
    ).toBe(true);
  });

  it("rejects a response without completedStepCount", () => {
    expect(ResumeTrainingResponse.safeParse(base).success).toBe(false);
  });
});

describe("exercise type keys", () => {
  it("the step list and the start-step response accept the same keys", () => {
    expect(StartTrainingStepResponse.shape.exerciseTypeKey.options).toEqual(
      StartTrainingResponse.shape.steps.element.shape.exerciseTypeKey.options,
    );
  });
});
