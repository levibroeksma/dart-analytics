import { describe, expect, it } from "vitest";
import {
  CHECKOUT_EXERCISE_RULESETS,
  exerciseAttempts,
  x01Attempts,
} from "@modules/stats/checkout-attempts.module";
import { getDartExerciseEngineFactory } from "@modules/training/exercises/dart-engine.registry";
import type { StepFoldSession, X01CheckoutDartRow } from "@modules/types";

function x01Row(overrides: Partial<X01CheckoutDartRow>): X01CheckoutDartRow {
  return {
    sessionId: "s1",
    gameTypeKey: "ONE_TWENTY_ONE",
    rulesetVersionKey: "121_V2",
    configuration: { duration_type: "MINUTES", duration_value: 5 },
    stageId: "round-1",
    stageSequence: 1,
    stageTypeKey: "ROUND",
    parentStageId: null,
    turnId: "turn-1",
    turnSequence: 1,
    turnTotalScore: 60,
    turnCompletedAt: "2026-10-01T10:00:00.000Z",
    participantId: "p1",
    dartNumber: 1,
    hitTargetNumber: 20,
    hitZoneKey: "TREBLE",
    score: 60,
    locationX: null,
    locationY: null,
    ...overrides,
  };
}

function stepRow(overrides: Partial<StepFoldSession>): StepFoldSession {
  return {
    sessionId: "c40",
    completedAt: "2026-10-01T10:00:00.000Z",
    exerciseRulesetVersionKey: "CHECKOUT_SEQUENCE_V1",
    configuration: { firstOutshot: 61, lastOutshot: 100, dartLimit: 6 },
    stageId: "block-1",
    stageSequence: 1,
    stageTypeKey: "EXERCISE_BLOCK",
    parentStageId: null,
    turnSequence: 1,
    participantId: "p1",
    participantName: "Solo",
    participantTypeKey: "PLAYER",
    turnTotalScore: 0,
    dartNumber: 1,
    intendedTargetNumber: null,
    intendedZoneKey: null,
    hitTargetNumber: null,
    hitZoneKey: "MISS",
    score: 0,
    locationX: null,
    locationY: null,
    kept: false,
    ...overrides,
  };
}

function visit(turnSequence: number, scores: number[], extra = {}) {
  return scores.map((score, index) =>
    stepRow({
      turnSequence,
      dartNumber: index + 1,
      score,
      hitTargetNumber: score === 0 ? null : score,
      hitZoneKey: score === 0 ? "MISS" : "SINGLE",
      ...extra,
    }),
  );
}

function openings(attempts: { visits: { startingRemaining: number }[] }[]) {
  return attempts.map((attempt) =>
    attempt.visits.map((entry) => entry.startingRemaining),
  );
}

describe("x01Attempts", () => {
  it("keeps two 121 rounds apart though both number their turns from 1", () => {
    const attempts = x01Attempts([
      x01Row({ turnId: "a1" }),
      x01Row({
        turnId: "a2",
        turnSequence: 2,
        turnTotalScore: 20,
        score: 20,
      }),
      x01Row({ turnId: "a3", turnSequence: 3, turnTotalScore: 0, score: 0 }),
      x01Row({ turnId: "b1", stageId: "round-2", stageSequence: 2 }),
    ]);
    expect(openings(attempts)).toEqual([[121, 61, 41], [121]]);
  });

  it("makes every Ten Up One Down visit its own attempt", () => {
    const tuod = {
      gameTypeKey: "TUOD",
      rulesetVersionKey: "TUOD_V1",
      stageId: "block-1",
      stageTypeKey: "EXERCISE_BLOCK",
      configuration: {
        starting_target: 41,
        finish_bonus: 10,
        miss_penalty: 1,
        duration_type: "ROUNDS",
        duration_value: 10,
        max_darts_per_turn: 3,
      },
    };
    const attempts = x01Attempts([
      x01Row({ ...tuod, turnId: "a", turnTotalScore: 0, score: 1 }),
      x01Row({
        ...tuod,
        turnId: "b",
        turnSequence: 2,
        turnTotalScore: 0,
        score: 20,
      }),
    ]);
    expect(openings(attempts)).toEqual([[41], [40]]);
    expect(attempts[1]!.visits[0]!.darts).toMatchObject([{ score: 20 }]);
  });

  it("skips a session whose snapshot does not decode", () => {
    expect(x01Attempts([x01Row({ configuration: null })])).toEqual([]);
  });
});

describe("exerciseAttempts", () => {
  it("joins the visits of one Catch 40 outshot and starts the next one apart", () => {
    const attempts = exerciseAttempts([
      ...visit(1, [1, 0, 0]),
      ...visit(2, [20, 0, 0]),
      ...visit(3, [2]),
    ]);
    expect(openings(attempts)).toEqual([[61, 60], [62]]);
    expect(attempts[0]!.bullFinish).toBe(true);
  });

  it("carries a barred bull finish", () => {
    const configuration = {
      firstOutshot: 80,
      lastOutshot: 100,
      dartLimit: 6,
      bullFinish: false,
    };
    const [attempt] = exerciseAttempts(visit(1, [20], { configuration }));
    expect(attempt).toMatchObject({ bullFinish: false });
    expect(attempt!.visits[0]!.startingRemaining).toBe(80);
  });

  it("opens every one-visit exercise on its own drawn or listed score", () => {
    const [pyramid] = exerciseAttempts(
      visit(1, [20], {
        exerciseRulesetVersionKey: "CHECKOUT_PYRAMID_V1",
        configuration: {},
      }),
    );
    const [tiers] = exerciseAttempts(
      visit(1, [20], {
        exerciseRulesetVersionKey: "CHECKOUT_TIERS_V1",
        configuration: {},
      }),
    );
    expect(pyramid!.visits[0]!.startingRemaining).toBe(60);
    expect(tiers!.visits[0]!.startingRemaining).toBe(101);
  });

  it("skips a session whose configuration or ruleset cannot be replayed", () => {
    expect(
      exerciseAttempts([
        ...visit(1, [20], { sessionId: "a", configuration: { nope: 1 } }),
        ...visit(1, [20], { sessionId: "b", exerciseRulesetVersionKey: null }),
      ]),
    ).toEqual([]);
  });

  it("has an engine for every listed ruleset", () => {
    for (const key of CHECKOUT_EXERCISE_RULESETS) {
      expect(getDartExerciseEngineFactory(key), key).toBeDefined();
    }
  });
});
