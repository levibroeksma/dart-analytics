import { describe, expect, it } from "vitest";
import {
  mergeStepMetrics,
  mergeStepResult,
  stepMetrics,
  STEP_METRIC_SPECS,
} from "@modules/stats/step-metrics.module";
import { switchingEngineFactory } from "@modules/training/exercises/switching.engine.module";
import { doublePatternEngineFactory } from "@modules/training/exercises/double-pattern.engine.module";
import { targetScoringEngineFactory } from "@modules/training/exercises/target-scoring.engine.module";
import { switchingChainEngineFactory } from "@modules/training/exercises/switching-chain.engine.module";
import { scoreThresholdEngineFactory } from "@modules/training/exercises/score-threshold.engine.module";
import { bullseyeCheckoutEngineFactory } from "@modules/training/exercises/bullseye-checkout.engine.module";
import { bullUpEngineFactory } from "@modules/training/exercises/bull-up.engine.module";
import { checkoutSequenceEngineFactory } from "@modules/training/exercises/checkout-sequence.engine.module";
import { randomCheckoutEngineFactory } from "@modules/training/exercises/random-checkout.engine.module";
import { hitCountEngineFactory } from "@modules/training/exercises/hit-count.engine.module";
import { doublesLockEngineFactory } from "@modules/training/exercises/doubles-lock.engine.module";
import { halveItEngineFactory } from "@modules/training/exercises/halve-it.engine.module";
import { marksToCloseEngineFactory } from "@modules/training/exercises/marks-to-close.engine.module";
import { bullRunEngineFactory } from "@modules/training/exercises/bull-run.engine.module";
import { checkoutPyramidEngineFactory } from "@modules/training/exercises/checkout-pyramid.engine.module";
import { setupFinishEngineFactory } from "@modules/training/exercises/setup-finish.engine.module";
import { halvingDoublesEngineFactory } from "@modules/training/exercises/halving-doubles.engine.module";
import { checkoutTiersEngineFactory } from "@modules/training/exercises/checkout-tiers.engine.module";
import { jdcChallengeEngineFactory } from "@modules/training/exercises/jdc-challenge.engine.module";
import { closeSequenceEngineFactory } from "@modules/training/exercises/close-sequence.engine.module";
import { exactTotalEngineFactory } from "@modules/training/exercises/exact-total.engine.module";
import { cricketNumbersEngineFactory } from "@modules/training/exercises/cricket-numbers.engine.module";
import { doubleDownEngineFactory } from "@modules/training/exercises/double-down.engine.module";
import { randomTargetsEngineFactory } from "@modules/training/exercises/random-targets.engine.module";
import { doublesCountdownEngineFactory } from "@modules/training/exercises/doubles-countdown.engine.module";
import { visitPathEngineFactory } from "@modules/training/exercises/visit-path.engine.module";
import { snakesLaddersEngineFactory } from "@modules/training/exercises/snakes-ladders.engine.module";
import { switchbladeEngineFactory } from "@modules/training/exercises/switchblade.engine.module";
import type {
  DartExerciseKind,
  DartObservation,
  EngineFacts,
  StepResultMetric,
} from "@modules/types";

function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartObservation["hitZoneKey"],
): DartObservation {
  return { hitTargetNumber, hitZoneKey, locationX: null, locationY: null };
}

/**
 * One kind's scripted engine run: real engine, real darts, so `stepMetrics`
 * is proved against the same numbers the engine itself derives — never a
 * hand-built state fixture standing in for one.
 */
type Fixture = {
  kind: DartExerciseKind;
  state: unknown;
  facts: EngineFacts;
  expected: Record<string, number>;
};

function fixtures(): Fixture[] {
  const switching = switchingEngineFactory.create({
    targets: [20, 19, 18],
    scoring: { single: 1, double: 2, treble: 3 },
  });
  switching.record(dart(20, "TREBLE"));
  switching.record(dart(19, "SINGLE"));
  switching.record(dart(5, "SINGLE"));
  switching.record(dart(20, "DOUBLE"));

  const doublePattern = doublePatternEngineFactory.create({
    patterns: [
      [20, 10, 5],
      [16, 8, 4],
    ],
  });
  doublePattern.record(dart(20, "DOUBLE"));
  doublePattern.record(dart(10, "SINGLE"));
  doublePattern.record(dart(5, "DOUBLE"));
  doublePattern.record(dart(16, "DOUBLE"));
  doublePattern.record(dart(8, "SINGLE"));
  doublePattern.record(dart(4, "DOUBLE"));

  const targetScoring = targetScoringEngineFactory.create({
    targets: [20, 19, 18, 25],
  });
  targetScoring.record(dart(20, "TREBLE"));
  targetScoring.record(dart(20, "SINGLE"));
  targetScoring.record(dart(5, "SINGLE"));
  targetScoring.record(dart(19, "TREBLE"));
  targetScoring.record(dart(1, "SINGLE"));

  const switchingChain = switchingChainEngineFactory.create({
    targets: [20, 19, 18],
  });
  switchingChain.record(dart(20, "TREBLE"));
  switchingChain.record(dart(19, "TREBLE"));
  switchingChain.record(dart(18, "TREBLE"));
  switchingChain.record(dart(5, "SINGLE"));
  switchingChain.record(dart(20, "TREBLE"));

  const scoreThreshold = scoreThresholdEngineFactory.create({
    threshold: 65,
  });
  scoreThreshold.record(dart(20, "TREBLE"));
  scoreThreshold.record(dart(20, "TREBLE"));
  scoreThreshold.record(dart(20, "TREBLE"));
  scoreThreshold.record(dart(5, "SINGLE"));
  scoreThreshold.record(dart(5, "SINGLE"));
  scoreThreshold.record(dart(5, "SINGLE"));
  scoreThreshold.record(dart(10, "SINGLE"));

  const bullseyeCheckout = bullseyeCheckoutEngineFactory.create({
    startScore: 81,
  });
  bullseyeCheckout.record(dart(19, "SINGLE"));
  bullseyeCheckout.record(dart(12, "SINGLE"));
  bullseyeCheckout.record(dart(25, "INNER_BULL"));
  bullseyeCheckout.record(dart(20, "TREBLE"));
  bullseyeCheckout.record(dart(5, "SINGLE"));
  bullseyeCheckout.record(dart(25, "INNER_BULL"));
  bullseyeCheckout.record(dart(5, "SINGLE"));

  const bullUp = bullUpEngineFactory.create({});
  bullUp.record(dart(25, "INNER_BULL"));
  bullUp.record(dart(25, "OUTER_BULL"));
  bullUp.record(dart(5, "SINGLE"));

  const checkoutSequence = checkoutSequenceEngineFactory.create({
    firstOutshot: 61,
    lastOutshot: 100,
    dartLimit: 6,
  });
  [
    dart(15, "TREBLE"),
    dart(8, "DOUBLE"),
    dart(20, "SINGLE"),
    dart(null, "MISS"),
    dart(null, "MISS"),
    dart(20, "TREBLE"),
    dart(20, "SINGLE"),
  ].forEach((d) => checkoutSequence.record(d));

  const randomCheckout = randomCheckoutEngineFactory.create({
    minStart: 40,
    maxStart: 170,
    drawSeed: 774,
  });
  [
    dart(20, "DOUBLE"),
    dart(null, "MISS"),
    dart(null, "MISS"),
    dart(null, "MISS"),
    dart(20, "SINGLE"),
  ].forEach((d) => randomCheckout.record(d));

  const hitCount = hitCountEngineFactory.create({
    targets: [{ kind: "TREBLE", number: 20 }],
    dartsPerTarget: 3,
  });
  [
    dart(20, "TREBLE"),
    dart(20, "SINGLE"),
    dart(20, "TREBLE"),
    dart(null, "MISS"),
  ].forEach((d) => hitCount.record(d));

  const switchblade = switchbladeEngineFactory.create({});
  [
    dart(20, "TREBLE"),
    dart(20, "SINGLE"),
    dart(null, "MISS"),
    dart(20, "TREBLE"),
  ].forEach((d) => switchblade.record(d));

  const doublesLock = doublesLockEngineFactory.create({});
  [
    dart(20, "DOUBLE"),
    dart(20, "DOUBLE"),
    dart(null, "MISS"),
    dart(19, "DOUBLE"),
  ].forEach((d) => doublesLock.record(d));

  const halveIt = halveItEngineFactory.create({});
  [
    dart(20, "TREBLE"),
    dart(20, "SINGLE"),
    dart(null, "MISS"),
    dart(null, "MISS"),
    dart(null, "MISS"),
    dart(null, "MISS"),
  ].forEach((d) => halveIt.record(d));

  const snakesLadders = snakesLaddersEngineFactory.create({});
  [
    dart(1, "DOUBLE"),
    dart(1, "DOUBLE"),
    dart(1, "DOUBLE"),
    dart(2, "DOUBLE"),
    dart(2, "DOUBLE"),
    dart(2, "DOUBLE"),
    dart(null, "MISS"),
    dart(null, "MISS"),
    dart(null, "MISS"),
  ].forEach((d) => snakesLadders.record(d));

  const visitPath = visitPathEngineFactory.create({});
  [
    dart(20, "TREBLE"),
    dart(20, "TREBLE"),
    dart(25, "INNER_BULL"),
    dart(20, "TREBLE"),
    dart(null, "MISS"),
    dart(25, "INNER_BULL"),
    dart(20, "TREBLE"),
  ].forEach((d) => visitPath.record(d));

  const countdown = doublesCountdownEngineFactory.create({});
  [
    dart(1, "DOUBLE"),
    dart(1, "DOUBLE"),
    dart(null, "MISS"),
    dart(2, "DOUBLE"),
    dart(null, "MISS"),
    dart(null, "MISS"),
  ].forEach((d) => countdown.record(d));

  const marksToClose = marksToCloseEngineFactory.create({});
  [
    dart(20, "SINGLE"),
    dart(20, "TREBLE"),
    dart(null, "MISS"),
    dart(19, "SINGLE"),
    dart(null, "MISS"),
    dart(null, "MISS"),
  ].forEach((d) => marksToClose.record(d));

  const bullRun = bullRunEngineFactory.create({});
  [
    dart(25, "INNER_BULL"),
    dart(25, "OUTER_BULL"),
    dart(null, "MISS"),
    dart(25, "INNER_BULL"),
  ].forEach((d) => bullRun.record(d));

  const checkoutPyramid = checkoutPyramidEngineFactory.create({});
  [
    dart(20, "SINGLE"),
    dart(20, "DOUBLE"),
    dart(20, "TREBLE"),
    dart(20, "SINGLE"),
    dart(20, "SINGLE"),
  ].forEach((d) => checkoutPyramid.record(d));

  const setupFinish = setupFinishEngineFactory.create({});
  [
    dart(20, "TREBLE"),
    dart(20, "SINGLE"),
    dart(1, "DOUBLE"),
    dart(20, "TREBLE"),
    dart(20, "TREBLE"),
    dart(1, "DOUBLE"),
    dart(20, "SINGLE"),
    dart(20, "SINGLE"),
  ].forEach((d) => setupFinish.record(d));

  const halvingDoubles = halvingDoublesEngineFactory.create({});
  [
    dart(20, "DOUBLE"),
    dart(18, "SINGLE"),
    dart(9, "SINGLE"),
    dart(16, "DOUBLE"),
  ].forEach((d) => halvingDoubles.record(d));

  const checkoutTiers = checkoutTiersEngineFactory.create({});
  [
    dart(20, "TREBLE"),
    dart(1, "SINGLE"),
    dart(20, "DOUBLE"),
    dart(20, "TREBLE"),
    dart(10, "SINGLE"),
    dart(1, "SINGLE"),
  ].forEach((d) => checkoutTiers.record(d));

  const jdcChallenge = jdcChallengeEngineFactory.create({});
  [
    dart(10, "SINGLE"),
    dart(10, "DOUBLE"),
    dart(10, "TREBLE"),
    ...Array.from({ length: 15 }, () => dart(null, "MISS")),
    dart(1, "DOUBLE"),
    dart(2, "SINGLE"),
  ].forEach((d) => jdcChallenge.record(d));

  const closeSequence = closeSequenceEngineFactory.create({});
  [
    dart(20, "TREBLE"),
    dart(20, "SINGLE"),
    dart(20, "TREBLE"),
    dart(20, "DOUBLE"),
  ].forEach((d) => closeSequence.record(d));

  const exactTotal = exactTotalEngineFactory.create({});
  [
    dart(20, "TREBLE"),
    dart(20, "DOUBLE"),
    dart(20, "TREBLE"),
    dart(20, "TREBLE"),
    dart(1, "SINGLE"),
  ].forEach((d) => exactTotal.record(d));

  const cricketNumbers = cricketNumbersEngineFactory.create({});
  [
    dart(20, "TREBLE"),
    dart(19, "DOUBLE"),
    dart(19, "TREBLE"),
    dart(null, "MISS"),
  ].forEach((d) => cricketNumbers.record(d));

  const doubleDown = doubleDownEngineFactory.create({ drawSeed: 1 });
  Array.from({ length: 3 }, () => dart(null, "MISS")).forEach((d) =>
    doubleDown.record(d),
  );

  const randomTargets = randomTargetsEngineFactory.create({ drawSeed: 1 });
  Array.from({ length: 4 }, () => dart(null, "MISS")).forEach((d) =>
    randomTargets.record(d),
  );

  return [
    {
      kind: "SWITCHING:STANDARD",
      state: switching.state(),
      facts: switching.facts(),
      expected: { points: 6, darts: 4, hits: 3 },
    },
    {
      kind: "DOUBLE_PATTERN",
      state: doublePattern.state(),
      facts: doublePattern.facts(),
      expected: { hits: 4, darts: 6 },
    },
    {
      kind: "TARGET_SCORING",
      state: targetScoring.state(),
      facts: targetScoring.facts(),
      expected: { bestChain: 4, darts: 5, hits: 3 },
    },
    {
      kind: "SWITCHING:CHAIN",
      state: switchingChain.state(),
      facts: switchingChain.facts(),
      expected: { bestChain: 9, sequences: 1, darts: 5, hits: 4 },
    },
    {
      kind: "SCORE_THRESHOLD",
      state: scoreThreshold.state(),
      facts: scoreThreshold.facts(),
      expected: { beats: 1, visits: 2, darts: 7 },
    },
    {
      kind: "BULLSEYE_CHECKOUT",
      state: bullseyeCheckout.state(),
      facts: bullseyeCheckout.facts(),
      expected: { checkouts: 1, visits: 2, darts: 7 },
    },
    {
      kind: "BULL_UP",
      state: bullUp.state(),
      facts: bullUp.facts(),
      expected: { throws: 3, bullseyes: 1, bulls: 2 },
    },
    {
      kind: "CHECKOUT_SEQUENCE",
      state: checkoutSequence.state(),
      facts: checkoutSequence.facts(),
      expected: { points: 3, checkouts: 1, attempts: 2, darts: 7 },
    },
    {
      kind: "RANDOM_CHECKOUT",
      state: randomCheckout.state(),
      facts: randomCheckout.facts(),
      expected: { checkouts: 1, attempts: 2, darts: 5 },
    },
    {
      kind: "HIT_COUNT",
      state: hitCount.state(),
      facts: hitCount.facts(),
      expected: { hits: 2, darts: 4 },
    },
    {
      kind: "SWITCHBLADE",
      state: switchblade.state(),
      facts: switchblade.facts(),
      expected: { points: 140, darts: 4, hits: 3 },
    },
    {
      kind: "DOUBLES_LOCK",
      state: doublesLock.state(),
      facts: doublesLock.facts(),
      expected: { bonus: 50, locks: 1, darts: 4, hits: 3 },
    },
    {
      kind: "HALVE_IT",
      state: halveIt.state(),
      facts: halveIt.facts(),
      expected: { points: 40, halvings: 1, darts: 6, hits: 2 },
    },
    {
      kind: "DOUBLES_SNAKES_LADDERS",
      state: snakesLadders.state(),
      facts: snakesLadders.facts(),
      expected: { highestLevel: 3, rounds: 3, finishes: 0, darts: 9, hits: 6 },
    },
    {
      kind: "VISIT_PATH",
      state: visitPath.state(),
      facts: visitPath.facts(),
      expected: {
        checkouts: 1,
        attempts: 2,
        twoOfThree: 2,
        trebles: 3,
        bullseyes: 2,
        darts: 7,
      },
    },
    {
      kind: "DOUBLES_COUNTDOWN",
      state: countdown.state(),
      facts: countdown.facts(),
      expected: { rounds: 2, finishes: 0, darts: 6, hits: 3 },
    },
    {
      kind: "MARKS_TO_CLOSE",
      state: marksToClose.state(),
      facts: marksToClose.facts(),
      expected: { marks: 2, closed: 0, finishes: 0, darts: 6, hits: 3 },
    },
    {
      kind: "BULL_RUN",
      state: bullRun.state(),
      facts: bullRun.facts(),
      expected: {
        bestTotal: 75,
        resets: 1,
        bullseyes: 2,
        finishes: 0,
        darts: 4,
        hits: 3,
      },
    },
    {
      kind: "CHECKOUT_PYRAMID",
      state: checkoutPyramid.state(),
      facts: checkoutPyramid.facts(),
      expected: {
        highestLevel: 60,
        checkouts: 1,
        attempts: 2,
        finishes: 0,
        darts: 5,
      },
    },
    {
      kind: "SETUP_FINISH",
      state: setupFinish.state(),
      facts: setupFinish.facts(),
      expected: {
        cleared: 1,
        attempts: 3,
        setups: 2,
        hits: 1,
        finishes: 0,
        darts: 8,
      },
    },
    {
      kind: "HALVING_DOUBLES",
      state: halvingDoubles.state(),
      facts: halvingDoubles.facts(),
      expected: {
        points: -30,
        checkouts: 2,
        attempts: 3,
        finishes: 0,
        darts: 4,
      },
    },
    {
      kind: "CHECKOUT_TIERS",
      state: checkoutTiers.state(),
      facts: checkoutTiers.facts(),
      expected: {
        points: 8,
        checkouts: 1,
        attempts: 2,
        finishes: 0,
        darts: 6,
      },
    },
    {
      kind: "JDC_CHALLENGE",
      state: jdcChallenge.state(),
      facts: jdcChallenge.facts(),
      expected: {
        points: 210,
        shanghais: 1,
        doublesHit: 1,
        doublesThrown: 2,
        finishes: 0,
        darts: 20,
      },
    },
    {
      kind: "CLOSE_SEQUENCE",
      state: closeSequence.state(),
      facts: closeSequence.facts(),
      expected: { closed: 1, finishes: 0, darts: 4, hits: 3 },
    },
    {
      kind: "EXACT_TOTAL",
      state: exactTotal.state(),
      facts: exactTotal.facts(),
      expected: { successes: 1, attempts: 2, successDarts: 2, darts: 5 },
    },
    {
      kind: "CRICKET_NUMBERS",
      state: cricketNumbers.state(),
      facts: cricketNumbers.facts(),
      expected: { closed: 2, marks: 6, hits: 3, darts: 4 },
    },
    {
      kind: "DOUBLE_DOWN",
      state: doubleDown.state(),
      facts: doubleDown.facts(),
      expected: { checkouts: 0, attempts: 1, darts: 3 },
    },
    {
      kind: "RANDOM_TARGETS",
      state: randomTargets.state(),
      facts: randomTargets.facts(),
      expected: { hits: 0, rightNumbers: 0, perfectVisits: 0, darts: 4 },
    },
  ];
}

describe("stepMetrics", () => {
  it.each(fixtures())(
    "reads $kind's metrics off its own engine state",
    ({ kind, state, facts, expected }) => {
      expect(stepMetrics(kind, state, facts)).toEqual(expected);
    },
  );

  it("counts Switching's hits from the darts' own intended/hit pair, not the engine's scoring config", () => {
    const engine = switchingEngineFactory.create({
      targets: [20],
      scoring: { single: 0, double: 0, treble: 0 },
    });
    engine.record(dart(20, "SINGLE"));
    engine.record(dart(5, "SINGLE"));

    expect(
      stepMetrics("SWITCHING:STANDARD", engine.state(), engine.facts()),
    ).toEqual({
      points: 0,
      darts: 2,
      hits: 1,
    });
  });

  it("throws when a state is missing a field its kind's metrics need", () => {
    expect(() =>
      stepMetrics("BULL_UP", { throws: 1 }, { stages: [], turns: [] }),
    ).toThrow();
  });

  it("names the state field a kind's metric reads when it is missing", () => {
    const noFacts = { stages: [], turns: [] };
    expect(() =>
      stepMetrics("SWITCHBLADE", { dartsThrown: 1, hits: 1 }, noFacts),
    ).toThrow('state is missing numeric field "total"');
    expect(() =>
      stepMetrics("DOUBLE_PATTERN", { dartsThrown: 1 }, noFacts),
    ).toThrow('state is missing numeric field "totalPoints"');
  });

  it("returns exactly the spec's keys for every kind (a new kind with no extractor fails here)", () => {
    const byKind = new Map(fixtures().map((f) => [f.kind, f]));

    for (const kind of Object.keys(STEP_METRIC_SPECS) as DartExerciseKind[]) {
      const fixture = byKind.get(kind);
      expect(fixture, `no fixture for kind ${kind}`).toBeDefined();
      const result = stepMetrics(kind, fixture!.state, fixture!.facts);
      expect(Object.keys(result).sort()).toEqual(
        Object.entries(STEP_METRIC_SPECS[kind].metrics)
          .filter(([, merge]) => merge !== "min")
          .map(([key]) => key)
          .sort(),
      );
    }
  });
});

describe("mergeStepMetrics", () => {
  it("sums 'sum' keys and takes the max of 'max' keys", () => {
    const spec = STEP_METRIC_SPECS["SWITCHING:CHAIN"];

    const merged = mergeStepMetrics(
      spec,
      { bestChain: 9, sequences: 1, darts: 5, hits: 4 },
      { bestChain: 12, sequences: 3, darts: 8, hits: 6 },
    );

    expect(merged).toEqual({
      bestChain: 12,
      sequences: 4,
      darts: 13,
      hits: 10,
    });
  });
});

describe("mergeStepMetrics for Snakes & Ladders", () => {
  it("keeps the highest level and sums the rest", () => {
    const merged = mergeStepMetrics(
      STEP_METRIC_SPECS.DOUBLES_SNAKES_LADDERS,
      { highestLevel: 5, rounds: 4, finishes: 0, darts: 12, hits: 7 },
      { highestLevel: 9, rounds: 6, finishes: 1, darts: 18, hits: 11 },
    );
    expect(merged).toEqual({
      highestLevel: 9,
      rounds: 10,
      finishes: 1,
      darts: 30,
      hits: 18,
    });
  });
});

describe("mergeStepResult", () => {
  const spec = STEP_METRIC_SPECS["SWITCHING:STANDARD"];

  function metric(overrides: Partial<StepResultMetric>): StepResultMetric {
    return {
      metrics: { points: 0, darts: 0, hits: 0 },
      headlineMin: null,
      headlineMax: null,
      sessions: 0,
      skippedSessions: 0,
      ...overrides,
    };
  }

  it("sums metrics, sessions and skippedSessions, and takes the tighter/wider headline extreme", () => {
    const a = metric({
      metrics: { points: 6, darts: 3, hits: 3 },
      headlineMin: 6,
      headlineMax: 6,
      sessions: 1,
      skippedSessions: 1,
    });
    const b = metric({
      metrics: { points: 4, darts: 3, hits: 2 },
      headlineMin: 4,
      headlineMax: 4,
      sessions: 1,
      skippedSessions: 0,
    });

    expect(mergeStepResult(spec, a, b)).toEqual({
      metrics: { points: 10, darts: 6, hits: 5 },
      headlineMin: 4,
      headlineMax: 6,
      sessions: 2,
      skippedSessions: 1,
    });
  });

  it("treats a null headline as the merge identity", () => {
    const empty = metric({});
    const some = metric({
      metrics: { points: 6, darts: 3, hits: 3 },
      headlineMin: 6,
      headlineMax: 6,
      sessions: 1,
    });

    expect(mergeStepResult(spec, empty, some)).toEqual(some);
    expect(mergeStepResult(spec, some, empty)).toEqual(some);
  });
});

describe("Snakes & Ladders rounds to finish", () => {
  const spec = STEP_METRIC_SPECS.DOUBLES_SNAKES_LADDERS;

  function finishedRun(extraRounds: number) {
    const engine = snakesLaddersEngineFactory.create({});
    for (let level = 1; level <= 20; level += 1)
      for (let i = 0; i < 3; i += 1) engine.record(dart(level, "DOUBLE"));
    for (let i = 0; i < 3; i += 1) engine.record(dart(25, "INNER_BULL"));
    return { engine, extraRounds };
  }

  it("heads the kind with finishRounds, lower reading better", () => {
    expect(spec.headline).toBe("finishRounds");
    expect(spec.direction).toBe("lower");
    expect(spec.metrics.finishRounds).toBe("min");
  });

  it("supplies finishRounds only for a finished run", () => {
    const { engine } = finishedRun(0);
    const finished = stepMetrics(
      "DOUBLES_SNAKES_LADDERS",
      engine.state(),
      engine.facts(),
    );
    expect(finished.finishes).toBe(1);
    expect(finished.finishRounds).toBe(finished.rounds);

    const cut = snakesLaddersEngineFactory.create({});
    for (let i = 0; i < 3; i += 1) cut.record(dart(1, "DOUBLE"));
    expect(
      "finishRounds" in
        stepMetrics("DOUBLES_SNAKES_LADDERS", cut.state(), cut.facts()),
    ).toBe(false);
  });

  it("merges finishRounds to the smaller, ignoring a side with none", () => {
    const base = {
      highestLevel: 21,
      rounds: 30,
      finishes: 1,
      darts: 90,
      hits: 60,
    };
    expect(
      mergeStepMetrics(
        spec,
        { ...base, finishRounds: 40 },
        { ...base, finishRounds: 30 },
      ).finishRounds,
    ).toBe(30);
    expect(
      mergeStepMetrics(
        spec,
        { ...base, finishRounds: 40 },
        { ...base, finishes: 0 },
      ).finishRounds,
    ).toBe(40);
    expect(
      "finishRounds" in
        mergeStepMetrics(
          spec,
          { ...base, finishes: 0 },
          { ...base, finishes: 0 },
        ),
    ).toBe(false);
  });
});
