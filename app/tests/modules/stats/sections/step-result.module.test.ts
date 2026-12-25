import { describe, expect, it } from "vitest";
import {
  foldStepResult,
  stepResultBuckets,
} from "@modules/stats/sections/step-result.module";
import { CLOSE_SEQUENCE_PATH } from "@modules/training/exercises/close-sequence.engine.module";
import type {
  DartZoneKey,
  StepFoldBucketRow,
  StepFoldSession,
} from "@modules/types";

const STAGE_ID = "01900000-0000-7000-9000-000000000001";

function dartRow(overrides: Partial<StepFoldSession> = {}): StepFoldSession {
  return {
    sessionId: "session-1",
    completedAt: "2026-01-05T00:00:00.000Z",
    exerciseRulesetVersionKey: "SWITCHING_V1",
    configuration: {
      targets: [20, 19, 18],
      scoring: { single: 1, double: 2, treble: 3 },
    },
    stageId: STAGE_ID,
    stageSequence: 1,
    stageTypeKey: "EXERCISE_BLOCK",
    parentStageId: null,
    turnSequence: 1,
    participantId: "solo",
    participantName: "Solo",
    participantTypeKey: "PLAYER",
    turnTotalScore: 0,
    dartNumber: 1,
    intendedTargetNumber: null,
    intendedZoneKey: null,
    hitTargetNumber: null,
    hitZoneKey: "SINGLE" as DartZoneKey,
    score: 0,
    locationX: null,
    locationY: null,
    kept: false,
    ...overrides,
  };
}

/** `dartRow`'s bucket rows for `stepResultBuckets`, one bucket tag applied to every row. */
function bucketRow(
  bucketStart: string,
  bucketEnd: string,
  overrides: Partial<StepFoldSession> = {},
): StepFoldBucketRow {
  return { ...dartRow(overrides), bucketStart, bucketEnd };
}

/**
 * A Switching session's three darts, each a hit on the cycling target
 * (`config.targets: [20, 19, 18]`) — points sum matches `scoring`, hits
 * count matches darts thrown.
 */
function switchingSession(
  sessionId: string,
  completedAt: string,
  darts: { target: number; hitTargetNumber: number; hitZoneKey: DartZoneKey }[],
): StepFoldSession[] {
  return darts.map((dart, index) =>
    dartRow({
      sessionId,
      completedAt,
      dartNumber: index + 1,
      intendedTargetNumber: dart.target,
      intendedZoneKey: "TREBLE" as DartZoneKey,
      hitTargetNumber: dart.hitTargetNumber,
      hitZoneKey: dart.hitZoneKey,
      score: dart.hitTargetNumber === dart.target ? 1 : 0,
    }),
  );
}

/** A Target Scoring session's darts against a single target (`config.targets: [20]`). */
function targetScoringSession(
  sessionId: string,
  completedAt: string,
  darts: { hit: boolean; hitZoneKey: DartZoneKey }[],
): StepFoldSession[] {
  return darts.map((dart, index) =>
    dartRow({
      sessionId,
      completedAt,
      exerciseRulesetVersionKey: "TARGET_SCORING_V1",
      configuration: { targets: [20] },
      intendedTargetNumber: 20,
      intendedZoneKey: "TREBLE" as DartZoneKey,
      dartNumber: index + 1,
      hitTargetNumber: dart.hit ? 20 : 5,
      hitZoneKey: dart.hitZoneKey,
      score: dart.hit ? 1 : 0,
    }),
  );
}

describe("foldStepResult", () => {
  it("sums two scripted Switching sessions' metrics and takes the per-session headline extremes", () => {
    const sessionA = switchingSession("session-a", "2026-01-05T00:00:00.000Z", [
      { target: 20, hitTargetNumber: 20, hitZoneKey: "TREBLE" as DartZoneKey },
      { target: 19, hitTargetNumber: 19, hitZoneKey: "SINGLE" as DartZoneKey },
      { target: 18, hitTargetNumber: 18, hitZoneKey: "DOUBLE" as DartZoneKey },
    ]);
    const sessionB = switchingSession("session-b", "2026-01-06T00:00:00.000Z", [
      { target: 20, hitTargetNumber: 5, hitZoneKey: "SINGLE" as DartZoneKey },
      { target: 19, hitTargetNumber: 19, hitZoneKey: "TREBLE" as DartZoneKey },
      { target: 18, hitTargetNumber: 18, hitZoneKey: "SINGLE" as DartZoneKey },
    ]);

    const result = foldStepResult("SWITCHING:STANDARD", [
      ...sessionA,
      ...sessionB,
    ]);

    expect(result.metrics).toEqual({ points: 10, darts: 6, hits: 5 });
    expect(result.headlineMin).toBe(4);
    expect(result.headlineMax).toBe(6);
    expect(result.sessions).toBe(2);
    expect(result.skippedSessions).toBe(0);
  });

  it("merges bestChain by max, not sum, across Target Scoring sessions", () => {
    const sessionA = targetScoringSession("ts-a", "2026-01-05T00:00:00.000Z", [
      { hit: true, hitZoneKey: "TREBLE" as DartZoneKey },
      { hit: true, hitZoneKey: "SINGLE" as DartZoneKey },
    ]);
    const sessionB = targetScoringSession("ts-b", "2026-01-06T00:00:00.000Z", [
      { hit: true, hitZoneKey: "SINGLE" as DartZoneKey },
      { hit: false, hitZoneKey: "DOUBLE" as DartZoneKey },
      { hit: true, hitZoneKey: "TREBLE" as DartZoneKey },
    ]);

    const result = foldStepResult("TARGET_SCORING", [...sessionA, ...sessionB]);

    expect(result.metrics).toEqual({ bestChain: 4, darts: 5, hits: 4 });
    expect(result.headlineMin).toBe(3);
    expect(result.headlineMax).toBe(4);
    expect(result.sessions).toBe(2);
    expect(result.skippedSessions).toBe(0);
  });

  it("replays a Catch 40 session's visits into its points, checkouts and attempts", () => {
    const catch40 = (
      turnSequence: number,
      dartNumber: number,
      hitTargetNumber: number,
      hitZoneKey: DartZoneKey,
      score: number,
    ) =>
      dartRow({
        sessionId: "c40",
        exerciseRulesetVersionKey: "CHECKOUT_SEQUENCE_V1",
        configuration: { firstOutshot: 61, lastOutshot: 100, dartLimit: 6 },
        turnSequence,
        dartNumber,
        hitTargetNumber,
        hitZoneKey,
        score,
      });

    const result = foldStepResult("CHECKOUT_SEQUENCE", [
      catch40(1, 1, 15, "TREBLE", 45),
      catch40(1, 2, 8, "DOUBLE", 16),
      catch40(2, 1, 20, "SINGLE", 20),
    ]);

    expect(result.metrics).toEqual({
      points: 3,
      checkouts: 1,
      attempts: 1,
      darts: 3,
    });
    expect(result.sessions).toBe(1);
    expect(result.skippedSessions).toBe(0);
  });

  it("replays a Random Checkout session's attempts from its seeded draws", () => {
    const randomCheckout = (
      turnSequence: number,
      hitTargetNumber: number,
      hitZoneKey: DartZoneKey,
      score: number,
    ) =>
      dartRow({
        sessionId: "rc",
        exerciseRulesetVersionKey: "RANDOM_CHECKOUT_V1",
        configuration: { minStart: 40, maxStart: 170, drawSeed: 774 },
        turnSequence,
        dartNumber: 1,
        hitTargetNumber,
        hitZoneKey,
        score,
      });

    const result = foldStepResult("RANDOM_CHECKOUT", [
      randomCheckout(1, 20, "DOUBLE", 40),
      randomCheckout(2, 20, "SINGLE", 20),
    ]);

    expect(result.metrics).toEqual({ checkouts: 1, attempts: 1, darts: 2 });
    expect(result.sessions).toBe(1);
    expect(result.skippedSessions).toBe(0);
  });

  it("replays a Hit Count session's hits and darts", () => {
    const hitCount = (
      dartNumber: number,
      hitZoneKey: DartZoneKey,
      score: number,
    ) =>
      dartRow({
        sessionId: "hc",
        exerciseRulesetVersionKey: "HIT_COUNT_V1",
        configuration: {
          targets: [{ kind: "TREBLE", number: 20 }],
          dartsPerTarget: 3,
        },
        turnSequence: 1,
        dartNumber,
        hitTargetNumber: 20,
        hitZoneKey,
        score,
      });

    const result = foldStepResult("HIT_COUNT", [
      hitCount(1, "TREBLE", 60),
      hitCount(2, "SINGLE", 20),
    ]);

    expect(result.metrics).toEqual({ hits: 1, darts: 2 });
    expect(result.sessions).toBe(1);
    expect(result.skippedSessions).toBe(0);
  });

  it("replays a SwitchBlade session's points, darts and hits", () => {
    const switchblade = (
      dartNumber: number,
      hitZoneKey: DartZoneKey,
      score: number,
    ) =>
      dartRow({
        sessionId: "sb",
        exerciseRulesetVersionKey: "SWITCHBLADE_V1",
        configuration: {},
        turnSequence: 1,
        dartNumber,
        intendedTargetNumber: 20,
        intendedZoneKey: "TREBLE",
        hitTargetNumber: 20,
        hitZoneKey,
        score,
      });

    const result = foldStepResult("SWITCHBLADE", [
      switchblade(1, "TREBLE", 60),
      switchblade(2, "SINGLE", 20),
    ]);

    expect(result.metrics).toEqual({ points: 80, darts: 2, hits: 2 });
    expect(result.sessions).toBe(1);
    expect(result.skippedSessions).toBe(0);
  });

  it("replays a Doubles Lock session's bonus, locks, darts and hits", () => {
    const doublesLock = (
      dartNumber: number,
      hitTargetNumber: number | null,
      hitZoneKey: DartZoneKey,
      score: number,
    ) =>
      dartRow({
        sessionId: "dl",
        exerciseRulesetVersionKey: "DOUBLES_LOCK_V1",
        configuration: {},
        turnSequence: 1,
        dartNumber,
        intendedTargetNumber: 20,
        intendedZoneKey: "DOUBLE",
        hitTargetNumber,
        hitZoneKey,
        score,
      });

    const result = foldStepResult("DOUBLES_LOCK", [
      doublesLock(1, 20, "DOUBLE", 40),
      doublesLock(2, 20, "DOUBLE", 40),
      doublesLock(3, null, "MISS", 0),
    ]);

    expect(result.metrics).toEqual({ bonus: 50, locks: 1, darts: 3, hits: 2 });
    expect(result.sessions).toBe(1);
    expect(result.skippedSessions).toBe(0);
  });

  it("replays a Halve-It session's points, halvings, darts and hits", () => {
    const halveIt = (
      dartNumber: number,
      hitTargetNumber: number | null,
      hitZoneKey: DartZoneKey,
      score: number,
    ) =>
      dartRow({
        sessionId: "hi",
        exerciseRulesetVersionKey: "HALVE_IT_V1",
        configuration: {},
        turnSequence: 1,
        dartNumber,
        intendedTargetNumber: null,
        intendedZoneKey: null,
        hitTargetNumber,
        hitZoneKey,
        score,
      });

    const result = foldStepResult("HALVE_IT", [
      halveIt(1, 20, "TREBLE", 60),
      halveIt(2, 20, "SINGLE", 20),
      halveIt(3, null, "MISS", 0),
    ]);

    expect(result.metrics).toEqual({
      points: 80,
      halvings: 0,
      darts: 3,
      hits: 2,
    });
    expect(result.sessions).toBe(1);
    expect(result.skippedSessions).toBe(0);
  });

  it("replays a Snakes & Ladders session's level, rounds, darts and hits", () => {
    const run = (sessionId: string, climbs: number) =>
      Array.from({ length: climbs * 3 }, (_, i) =>
        dartRow({
          sessionId,
          exerciseRulesetVersionKey: "DOUBLES_SNAKES_LADDERS_V1",
          configuration: {},
          turnSequence: Math.floor(i / 3) + 1,
          dartNumber: (i % 3) + 1,
          intendedTargetNumber: Math.floor(i / 3) + 1,
          intendedZoneKey: "DOUBLE",
          hitTargetNumber: Math.floor(i / 3) + 1,
          hitZoneKey: "DOUBLE",
          score: 0,
        }),
      );

    const single = foldStepResult("DOUBLES_SNAKES_LADDERS", run("sl", 2));
    expect(single.metrics).toEqual({
      highestLevel: 3,
      rounds: 2,
      finishes: 0,
      darts: 6,
      hits: 6,
    });

    const merged = foldStepResult("DOUBLES_SNAKES_LADDERS", [
      ...run("sl-a", 2),
      ...run("sl-b", 4),
    ]);
    expect(merged.metrics).toEqual({
      highestLevel: 5,
      rounds: 6,
      finishes: 0,
      darts: 18,
      hits: 18,
    });
    expect(merged.sessions).toBe(2);
  });

  it("replays a two-stage session in stage pre-order, never interleaving the stages' turns", () => {
    const ROOT = "01900000-0000-7000-9000-0000000000a1";
    const CHILD = "01900000-0000-7000-9000-0000000000a2";
    const dart = (
      stageId: string,
      turnSequence: number,
      dartNumber: number,
      hit: boolean,
    ) =>
      dartRow({
        sessionId: "ts-staged",
        exerciseRulesetVersionKey: "TARGET_SCORING_V1",
        configuration: { targets: [20] },
        stageId,
        stageSequence: 1,
        parentStageId: stageId === CHILD ? ROOT : null,
        turnSequence,
        dartNumber,
        intendedTargetNumber: 20,
        intendedZoneKey: "TREBLE" as DartZoneKey,
        hitTargetNumber: hit ? 20 : 5,
        hitZoneKey: "SINGLE" as DartZoneKey,
        score: hit ? 1 : 0,
      });
    const rowsInQueryOrder = [
      dart(ROOT, 1, 1, true),
      dart(CHILD, 1, 1, true),
      dart(ROOT, 1, 2, true),
      dart(ROOT, 2, 1, false),
      dart(CHILD, 2, 1, true),
    ];

    const result = foldStepResult("TARGET_SCORING", rowsInQueryOrder);

    expect(result.metrics).toEqual({ bestChain: 2, darts: 5, hits: 4 });
    expect(result.sessions).toBe(1);
  });

  it("folds the same two-stage session identically whatever order its rows arrive in", () => {
    const ROOT = "01900000-0000-7000-9000-0000000000b1";
    const rows = [1, 2, 3].map((turnSequence) =>
      dartRow({
        sessionId: "ts-reversed",
        exerciseRulesetVersionKey: "TARGET_SCORING_V1",
        configuration: { targets: [20] },
        stageId: ROOT,
        turnSequence,
        dartNumber: 1,
        intendedTargetNumber: 20,
        intendedZoneKey: "TREBLE" as DartZoneKey,
        hitTargetNumber: turnSequence === 2 ? 5 : 20,
        hitZoneKey: "SINGLE" as DartZoneKey,
        score: turnSequence === 2 ? 0 : 1,
      }),
    );

    expect(foldStepResult("TARGET_SCORING", rows.slice().reverse())).toEqual(
      foldStepResult("TARGET_SCORING", rows),
    );
  });

  it("skips a session whose ruleset has no registered engine, without throwing, a retired ruleset key included", () => {
    const rows = switchingSession("session-a", "2026-01-05T00:00:00.000Z", [
      { target: 20, hitTargetNumber: 20, hitZoneKey: "TREBLE" as DartZoneKey },
    ]).map((row) => ({
      ...row,
      exerciseRulesetVersionKey: "RETIRED_EXERCISE_RULESET_V1",
    }));

    const result = foldStepResult("SWITCHING:STANDARD", rows);

    expect(result).toEqual({
      metrics: { points: 0, darts: 0, hits: 0 },
      headlineMin: null,
      headlineMax: null,
      sessions: 0,
      skippedSessions: 1,
    });
  });

  it("skips a session with no exerciseRulesetVersionKey, without throwing", () => {
    const rows = switchingSession("session-a", "2026-01-05T00:00:00.000Z", [
      { target: 20, hitTargetNumber: 20, hitZoneKey: "TREBLE" as DartZoneKey },
    ]).map((row) => ({
      ...row,
      exerciseRulesetVersionKey: null,
    }));

    const result = foldStepResult("SWITCHING:STANDARD", rows);

    expect(result).toEqual({
      metrics: { points: 0, darts: 0, hits: 0 },
      headlineMin: null,
      headlineMax: null,
      sessions: 0,
      skippedSessions: 1,
    });
  });

  it("skips a session whose stored configuration fails the ruleset's own schema, without throwing", () => {
    const rows = switchingSession("session-a", "2026-01-05T00:00:00.000Z", [
      { target: 20, hitTargetNumber: 20, hitZoneKey: "TREBLE" as DartZoneKey },
    ]).map((row) => ({ ...row, configuration: null }));

    const result = foldStepResult("SWITCHING:STANDARD", rows);

    expect(result).toEqual({
      metrics: { points: 0, darts: 0, hits: 0 },
      headlineMin: null,
      headlineMax: null,
      sessions: 0,
      skippedSessions: 1,
    });
  });

  it("skips a session whose replayed engine state doesn't match the requested kind's metrics, without throwing", () => {
    // A real Switching session replayed as if it were BULL_UP: the engine
    // state that comes back has no `throws`/`bullseyes`/`bulls` fields, so
    // `stepMetrics` throws -- proving that throw is caught, not just the
    // engine-create one.
    const rows = switchingSession("session-a", "2026-01-05T00:00:00.000Z", [
      { target: 20, hitTargetNumber: 20, hitZoneKey: "TREBLE" as DartZoneKey },
    ]);

    const result = foldStepResult("BULL_UP", rows);

    expect(result).toEqual({
      metrics: { throws: 0, bullseyes: 0, bulls: 0 },
      headlineMin: null,
      headlineMax: null,
      sessions: 0,
      skippedSessions: 1,
    });
  });

  it("folds one session and skips another in the same scope", () => {
    // Cycling starts at targets[0] every fresh session: dart 1 intends 20
    // (TREBLE hit, scoring.treble = 3), dart 2 intends 19 (SINGLE hit,
    // scoring.single = 1) -- 4 points, 2 darts, 2 hits.
    const folded = switchingSession("session-a", "2026-01-05T00:00:00.000Z", [
      { target: 20, hitTargetNumber: 20, hitZoneKey: "TREBLE" as DartZoneKey },
      { target: 19, hitTargetNumber: 19, hitZoneKey: "SINGLE" as DartZoneKey },
    ]);
    const skipped = switchingSession("session-b", "2026-01-06T00:00:00.000Z", [
      { target: 20, hitTargetNumber: 20, hitZoneKey: "TREBLE" as DartZoneKey },
    ]).map((row) => ({ ...row, exerciseRulesetVersionKey: "MADE_UP_V1" }));

    const result = foldStepResult("SWITCHING:STANDARD", [
      ...folded,
      ...skipped,
    ]);

    expect(result.metrics).toEqual({ points: 4, darts: 2, hits: 2 });
    expect(result.sessions).toBe(1);
    expect(result.skippedSessions).toBe(1);
  });

  it("returns a zeroed result for no sessions in scope", () => {
    expect(foldStepResult("SWITCHING:STANDARD", [])).toEqual({
      metrics: { points: 0, darts: 0, hits: 0 },
      headlineMin: null,
      headlineMax: null,
      sessions: 0,
      skippedSessions: 0,
    });
  });
});

describe("stepResultBuckets", () => {
  /** One dart hitting cycling target 20 on the treble -- 3 points, 1 dart, 1 hit. */
  function onePointSession(sessionId: string, completedAt: string) {
    return switchingSession(sessionId, completedAt, [
      { target: 20, hitTargetNumber: 20, hitZoneKey: "TREBLE" as DartZoneKey },
    ]);
  }

  it("groups rows by bucket and folds each bucket's own sessions independently", () => {
    const bucketA = onePointSession(
      "session-a",
      "2026-01-05T00:00:00.000Z",
    ).map((row) => ({
      ...row,
      bucketStart: "2026-01-01T00:00:00.000Z",
      bucketEnd: "2026-02-01T00:00:00.000Z",
    }));
    const bucketB = [
      ...onePointSession("session-b", "2026-02-10T00:00:00.000Z"),
      ...onePointSession("session-c", "2026-02-12T00:00:00.000Z"),
    ].map((row) => ({
      ...row,
      bucketStart: "2026-02-01T00:00:00.000Z",
      bucketEnd: "2026-03-01T00:00:00.000Z",
    }));

    const buckets = stepResultBuckets(
      "SWITCHING:STANDARD",
      [...bucketA, ...bucketB],
      {
        to: "2026-03-01T00:00:00.000Z",
        now: new Date("2026-03-15T00:00:00.000Z"),
      },
    );

    expect(buckets).toHaveLength(2);
    expect(buckets[0]).toMatchObject({
      start: "2026-01-01T00:00:00.000Z",
      end: "2026-02-01T00:00:00.000Z",
      closed: true,
      sampleSize: 1,
      metrics: { metrics: { points: 3, darts: 1, hits: 1 }, sessions: 1 },
    });
    expect(buckets[1]).toMatchObject({
      start: "2026-02-01T00:00:00.000Z",
      end: "2026-03-01T00:00:00.000Z",
      closed: true,
      sampleSize: 2,
      metrics: { metrics: { points: 6, darts: 2, hits: 2 }, sessions: 2 },
    });
  });

  it("returns no buckets for no rows in scope", () => {
    expect(
      stepResultBuckets("SWITCHING:STANDARD", [], {
        to: "2026-03-01T00:00:00.000Z",
        now: new Date("2026-03-15T00:00:00.000Z"),
      }),
    ).toEqual([]);
  });

  it("marks a still-open bucket unclosed", () => {
    const row = bucketRow(
      "2026-03-01T00:00:00.000Z",
      "2026-04-01T00:00:00.000Z",
    );

    const [bucket] = stepResultBuckets("SWITCHING:STANDARD", [row], {
      to: "2026-04-01T00:00:00.000Z",
      now: new Date("2026-03-15T00:00:00.000Z"),
    });

    expect(bucket!.closed).toBe(false);
  });
});

describe("foldStepResult 170 Practice", () => {
  const PATH = [
    { number: 20, zone: "TREBLE" },
    { number: 20, zone: "TREBLE" },
    { number: 25, zone: "INNER_BULL" },
  ] as const;
  const visit = (sessionId: string, turn: number, hits: boolean[]) =>
    hits.map((hit, i) =>
      dartRow({
        sessionId,
        exerciseRulesetVersionKey: "VISIT_PATH_V1",
        configuration: {},
        turnSequence: turn,
        dartNumber: i + 1,
        intendedTargetNumber: PATH[i].number,
        intendedZoneKey: PATH[i].zone,
        hitTargetNumber: hit ? PATH[i].number : null,
        hitZoneKey: hit ? PATH[i].zone : "MISS",
        score: 0,
      }),
    );

  it("replays checkouts, attempts and the path's hits across sessions", () => {
    const result = foldStepResult("VISIT_PATH", [
      ...visit("a", 1, [true, true, true]),
      ...visit("a", 2, [true, false, true]),
      ...visit("b", 1, [false, false, false]),
    ]);
    expect(result.metrics).toEqual({
      checkouts: 1,
      attempts: 3,
      twoOfThree: 2,
      trebles: 3,
      bullseyes: 2,
      darts: 9,
    });
    expect(result.sessions).toBe(2);
  });
});

describe("foldStepResult A1 Routine", () => {
  const visit = (
    sessionId: string,
    turn: number,
    target: number,
    hits: number,
  ) =>
    [0, 1, 2].map((i) =>
      dartRow({
        sessionId,
        exerciseRulesetVersionKey: "MARKS_TO_CLOSE_V1",
        configuration: {},
        turnSequence: turn,
        dartNumber: i + 1,
        intendedTargetNumber: null,
        intendedZoneKey: null,
        hitTargetNumber: i < hits ? target : null,
        hitZoneKey: i < hits ? "SINGLE" : "MISS",
        score: 0,
      }),
    );

  it("replays marks, closed targets, darts and hits; an unfinished run has no finish rounds", () => {
    const result = foldStepResult("MARKS_TO_CLOSE", [
      ...visit("a", 1, 20, 3),
      ...visit("a", 2, 19, 1),
      ...visit("b", 1, 20, 2),
    ]);
    expect(result.metrics).toEqual({
      marks: 3,
      closed: 0,
      finishes: 0,
      darts: 9,
      hits: 6,
    });
    expect(result.headlineMin).toBeNull();
    expect(result.sessions).toBe(2);
  });
});

describe("foldStepResult Bullseye 500", () => {
  const thrown = (sessionId: string, zones: string) =>
    [...zones].map((zone, i) =>
      dartRow({
        sessionId,
        exerciseRulesetVersionKey: "BULL_RUN_V1",
        configuration: {},
        turnSequence: Math.floor(i / 3) + 1,
        dartNumber: (i % 3) + 1,
        intendedTargetNumber: 25,
        intendedZoneKey: "INNER_BULL",
        hitTargetNumber: zone === "M" ? null : 25,
        hitZoneKey:
          zone === "M" ? "MISS" : zone === "B" ? "INNER_BULL" : "OUTER_BULL",
        score: 0,
      }),
    );

  it("keeps the best total of every session and sums the rest", () => {
    const result = foldStepResult("BULL_RUN", [
      ...thrown("a", "BOMO"),
      ...thrown("b", "BBBM"),
    ]);
    expect(result.metrics).toEqual({
      bestTotal: 150,
      resets: 2,
      bullseyes: 4,
      finishes: 0,
      darts: 8,
      hits: 6,
    });
    expect(result.sessions).toBe(2);
  });
});

describe("foldStepResult Finishing Pyramid", () => {
  const visit = (
    sessionId: string,
    turnSequence: number,
    doubles: readonly number[],
  ) =>
    doubles.map((number, i) =>
      dartRow({
        sessionId,
        exerciseRulesetVersionKey: "CHECKOUT_PYRAMID_V1",
        configuration: {},
        turnSequence,
        dartNumber: i + 1,
        intendedTargetNumber: null,
        intendedZoneKey: null,
        hitTargetNumber: number,
        hitZoneKey: "DOUBLE",
        score: 2 * number,
      }),
    );

  it("keeps the highest level of every session and sums the rest", () => {
    const result = foldStepResult("CHECKOUT_PYRAMID", [
      ...visit("a", 1, [10, 20]),
      ...visit("a", 2, [15, 20]),
      ...visit("b", 1, [20, 20]),
    ]);
    expect(result.metrics).toEqual({
      highestLevel: 70,
      checkouts: 2,
      attempts: 3,
      finishes: 0,
      darts: 6,
    });
    expect(result.sessions).toBe(2);
  });
});

describe("foldStepResult Frustration", () => {
  const visit = (
    sessionId: string,
    turnSequence: number,
    trebles: number,
    finish?: number,
  ) =>
    [
      { hitTargetNumber: 20, hitZoneKey: "TREBLE" as DartZoneKey, score: 60 },
      trebles === 2
        ? {
            hitTargetNumber: 20,
            hitZoneKey: "TREBLE" as DartZoneKey,
            score: 60,
          }
        : {
            hitTargetNumber: 1,
            hitZoneKey: "INNER_SINGLE" as DartZoneKey,
            score: 1,
          },
      ...(finish === undefined
        ? []
        : [
            {
              hitTargetNumber: finish,
              hitZoneKey: "DOUBLE" as DartZoneKey,
              score: 2 * finish,
            },
          ]),
    ].map((hit, i) =>
      dartRow({
        sessionId,
        exerciseRulesetVersionKey: "SETUP_FINISH_V1",
        configuration: {},
        turnSequence,
        dartNumber: i + 1,
        intendedTargetNumber: null,
        intendedZoneKey: null,
        ...hit,
      }),
    );

  it("keeps the most targets cleared in a session and sums the rest", () => {
    const result = foldStepResult("SETUP_FINISH", [
      ...visit("a", 1, 2, 1),
      ...visit("a", 2, 2, 2),
      ...visit("a", 3, 1),
      ...visit("b", 1, 2, 1),
    ]);
    expect(result.metrics).toEqual({
      cleared: 2,
      attempts: 4,
      setups: 3,
      hits: 3,
      finishes: 0,
      darts: 11,
    });
    expect(result.sessions).toBe(2);
  });
});

describe("foldStepResult Halving Doubles", () => {
  it("sums points and doubles hit, headlining the most doubles in a session", () => {
    const visit = (sessionId: string, turnSequence: number, number: number) =>
      dartRow({
        sessionId,
        exerciseRulesetVersionKey: "HALVING_DOUBLES_V1",
        configuration: {},
        turnSequence,
        dartNumber: 1,
        intendedTargetNumber: number,
        intendedZoneKey: "DOUBLE",
        hitTargetNumber: number,
        hitZoneKey: "DOUBLE",
        score: 2 * number,
      });
    const result = foldStepResult("HALVING_DOUBLES", [
      visit("a", 1, 20),
      visit("a", 2, 18),
      visit("b", 1, 20),
    ]);
    expect(result.metrics).toEqual({
      points: 9,
      checkouts: 3,
      attempts: 3,
      finishes: 0,
      darts: 3,
    });
    expect(result.headlineMax).toBe(2);
  });
});

describe("foldStepResult Hubbe", () => {
  it("sums points and headlines the best session", () => {
    const thrown = (
      sessionId: string,
      dartNumber: number,
      hitTargetNumber: number,
      hitZoneKey: "TREBLE" | "INNER_SINGLE" | "DOUBLE",
      score: number,
    ) =>
      dartRow({
        sessionId,
        exerciseRulesetVersionKey: "CHECKOUT_TIERS_V1",
        configuration: {},
        turnSequence: 1,
        dartNumber,
        hitTargetNumber,
        hitZoneKey,
        score,
      });
    const result = foldStepResult("CHECKOUT_TIERS", [
      thrown("a", 1, 20, "TREBLE", 60),
      thrown("a", 2, 1, "INNER_SINGLE", 1),
      thrown("a", 3, 20, "DOUBLE", 40),
      thrown("b", 1, 20, "TREBLE", 60),
      thrown("b", 2, 1, "INNER_SINGLE", 1),
      thrown("b", 3, 20, "INNER_SINGLE", 20),
    ]);
    expect(result.metrics).toEqual({
      points: 8,
      checkouts: 1,
      attempts: 2,
      finishes: 0,
      darts: 6,
    });
    expect(result.headlineMax).toBe(5);
  });
});

describe("foldStepResult JDC Challenge", () => {
  it("sums the totals and headlines the best session", () => {
    const thrown = (
      sessionId: string,
      dartNumber: number,
      hitZoneKey: "TREBLE" | "INNER_SINGLE" | "DOUBLE",
      score: number,
    ) =>
      dartRow({
        sessionId,
        exerciseRulesetVersionKey: "JDC_CHALLENGE_V1",
        configuration: {},
        turnSequence: 1,
        dartNumber,
        hitTargetNumber: 10,
        hitZoneKey,
        score,
      });
    const result = foldStepResult("JDC_CHALLENGE", [
      thrown("a", 1, "TREBLE", 30),
      thrown("a", 2, "INNER_SINGLE", 10),
      thrown("a", 3, "DOUBLE", 20),
      thrown("b", 1, "TREBLE", 30),
    ]);
    expect(result.metrics).toEqual({
      points: 190,
      shanghais: 1,
      doublesHit: 0,
      doublesThrown: 0,
      finishes: 0,
      darts: 4,
    });
    expect(result.headlineMax).toBe(160);
  });
});

/** A finished Mikko's Megatrain session: two hits, then a third, on each target. */
const megatrainRows = (sessionId: string, visits: number) =>
  CLOSE_SEQUENCE_PATH.slice(0, visits).flatMap((target, visit) =>
    [1, 2, 3].map((dartNumber) =>
      dartRow({
        sessionId,
        exerciseRulesetVersionKey: "CLOSE_SEQUENCE_V1",
        configuration: {},
        turnSequence: visit + 1,
        dartNumber,
        hitTargetNumber: "number" in target ? target.number : 25,
        hitZoneKey:
          target.kind === "TREBLE" || target.kind === "DOUBLE"
            ? target.kind
            : "INNER_BULL",
        score: 0,
      }),
    ),
  );

describe("foldStepResult Mikko's Megatrain", () => {
  it("counts only a finished run's darts as the headline", () => {
    const result = foldStepResult("CLOSE_SEQUENCE", [
      ...megatrainRows("a", 20),
      ...megatrainRows("b", 4),
    ]);
    expect(result.metrics).toEqual({
      finishDarts: 60,
      closed: 20,
      finishes: 1,
      darts: 72,
      hits: 72,
    });
    expect(result.headlineMin).toBe(60);
  });
});

describe("foldStepResult Nine Dart Century", () => {
  it("sums successes and headlines the best session", () => {
    const thrown = (
      sessionId: string,
      turnSequence: number,
      dartNumber: number,
      hitZoneKey: "TREBLE" | "DOUBLE",
      score: number,
    ) =>
      dartRow({
        sessionId,
        exerciseRulesetVersionKey: "EXACT_TOTAL_V1",
        configuration: {},
        turnSequence,
        dartNumber,
        hitTargetNumber: 20,
        hitZoneKey,
        score,
      });
    const century = (sessionId: string, turn: number) => [
      thrown(sessionId, turn, 1, "TREBLE", 60),
      thrown(sessionId, turn, 2, "DOUBLE", 40),
    ];
    const result = foldStepResult("EXACT_TOTAL", [
      ...century("a", 1),
      ...century("a", 2),
      ...century("b", 1),
    ]);
    expect(result.metrics).toEqual({
      successes: 3,
      attempts: 3,
      successDarts: 6,
      darts: 6,
    });
    expect(result.headlineMax).toBe(2);
  });
});

describe("foldStepResult Cricket Numbers", () => {
  it("sums closed numbers and capped marks, and headlines the best session", () => {
    const treble = (sessionId: string, dartNumber: number, target: number) =>
      dartRow({
        sessionId,
        exerciseRulesetVersionKey: "CRICKET_NUMBERS_V1",
        configuration: {},
        turnSequence: 1,
        dartNumber,
        intendedTargetNumber: target,
        intendedZoneKey: null,
        hitTargetNumber: target,
        hitZoneKey: "TREBLE",
        score: target * 3,
      });
    const result = foldStepResult("CRICKET_NUMBERS", [
      treble("a", 1, 20),
      treble("a", 2, 19),
      treble("b", 1, 20),
    ]);
    expect(result.metrics).toEqual({ closed: 3, marks: 9, hits: 3, darts: 3 });
    expect(result.headlineMax).toBe(2);
  });
});

describe("foldStepResult Random Targets", () => {
  it("sums darts and headlines the best session's hits, redrawing from the stored seed", () => {
    const miss = (sessionId: string, dartNumber: number) =>
      dartRow({
        sessionId,
        exerciseRulesetVersionKey: "RANDOM_TARGETS_V1",
        configuration: { drawSeed: 1 },
        turnSequence: 1,
        dartNumber,
        intendedTargetNumber: 17,
        intendedZoneKey: "TREBLE",
        hitTargetNumber: null,
        hitZoneKey: "MISS",
        score: 0,
      });
    const t17 = {
      hitTargetNumber: 17,
      hitZoneKey: "TREBLE",
      score: 51,
    } as const;
    const result = foldStepResult("RANDOM_TARGETS", [
      { ...miss("a", 1), ...t17 },
      miss("a", 2),
      miss("b", 1),
    ]);
    expect(result.metrics).toEqual({
      hits: 1,
      rightNumbers: 1,
      perfectVisits: 0,
      darts: 3,
    });
    expect(result.headlineMax).toBe(1);
  });
});

describe("foldStepResult 420", () => {
  const round = (sessionId: string, turn: number, hits: number) =>
    [0, 1, 2].map((i) =>
      dartRow({
        sessionId,
        exerciseRulesetVersionKey: "DOUBLES_COUNTDOWN_V1",
        configuration: {},
        turnSequence: turn,
        dartNumber: i + 1,
        intendedTargetNumber: turn,
        intendedZoneKey: "DOUBLE",
        hitTargetNumber: i < hits ? turn : null,
        hitZoneKey: i < hits ? "DOUBLE" : "MISS",
        score: 0,
      }),
    );

  it("replays rounds, darts and hits; an unfinished run has no final remaining", () => {
    const result = foldStepResult("DOUBLES_COUNTDOWN", [
      ...round("a", 1, 2),
      ...round("a", 2, 0),
      ...round("b", 1, 1),
    ]);
    expect(result.metrics).toEqual({
      rounds: 3,
      finishes: 0,
      darts: 9,
      hits: 3,
    });
    expect(result.headlineMin).toBeNull();
    expect(result.sessions).toBe(2);
  });
});

describe("foldStepResult Snakes & Ladders finish rounds", () => {
  const cut = (sessionId: string) =>
    Array.from({ length: 3 }, (_, i) =>
      dartRow({
        sessionId,
        exerciseRulesetVersionKey: "DOUBLES_SNAKES_LADDERS_V1",
        configuration: {},
        turnSequence: 1,
        dartNumber: i + 1,
        intendedTargetNumber: 1,
        intendedZoneKey: "DOUBLE",
        hitTargetNumber: 1,
        hitZoneKey: "DOUBLE",
        score: 0,
      }),
    );

  it("leaves finishRounds and the headline extremes empty when no run finished", () => {
    const result = foldStepResult("DOUBLES_SNAKES_LADDERS", cut("a"));
    expect("finishRounds" in result.metrics).toBe(false);
    expect(result.headlineMin).toBeNull();
    expect(result.headlineMax).toBeNull();
    expect(result.sessions).toBe(1);
  });

  it("zeroes no finishRounds when every session is skipped", () => {
    const result = foldStepResult("DOUBLES_SNAKES_LADDERS", []);
    expect("finishRounds" in result.metrics).toBe(false);
    expect(result.metrics.rounds).toBe(0);
  });
});
