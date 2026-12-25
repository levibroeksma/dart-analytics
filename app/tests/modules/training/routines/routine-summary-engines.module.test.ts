import { describe, expect, it } from "vitest";
import {
  summariseSwitching,
  summariseDoublePattern,
  summariseTargetScoring,
  summariseSwitchingChain,
  summariseScoreThreshold,
  summariseBullseyeCheckout,
  summariseBullUp,
  summariseCheckoutSequence,
  summariseRandomCheckout,
  summariseHitCount,
  summariseSwitchblade,
  summariseDoublesLock,
  summariseHalveIt,
  summariseSnakesLadders,
  summariseVisitPath,
  summariseDoublesCountdown,
  summariseMarksToClose,
  summariseBullRun,
  summariseCheckoutPyramid,
  summariseSetupFinish,
  summariseHalvingDoubles,
  summariseCheckoutTiers,
  summariseJdcChallenge,
  summariseCloseSequence,
  summariseExactTotal,
  summariseCricketNumbers,
  summariseDoubleDown,
  summariseRandomTargets,
} from "@modules/training/routines/routine-summary.module";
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
import { switchbladeEngineFactory } from "@modules/training/exercises/switchblade.engine.module";
import { doublesLockEngineFactory } from "@modules/training/exercises/doubles-lock.engine.module";
import { snakesLaddersEngineFactory } from "@modules/training/exercises/snakes-ladders.engine.module";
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
import { halveItEngineFactory } from "@modules/training/exercises/halve-it.engine.module";
import type { DartObservation } from "@modules/types";

/**
 * `routine-summary.module.test.ts` proves every `summarise*` against
 * hand-built state fixtures and is held unedited (phase 6b Task 2 brief):
 * `stepMetrics` now sits underneath those functions, and this file is what
 * proves the delegation end to end — a real engine driven by real darts,
 * through `stepMetrics`, through `summarise*`, to the exact display rows.
 * Complements, never replaces, the frozen fixture-based suite.
 */

function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartObservation["hitZoneKey"],
): DartObservation {
  return { hitTargetNumber, hitZoneKey, locationX: null, locationY: null };
}

describe("summarise* over a real engine run", () => {
  it("summariseSwitching reads points, darts and hit rate off a played run", () => {
    const engine = switchingEngineFactory.create({
      targets: [20, 19, 18],
      scoring: { single: 1, double: 2, treble: 3 },
    });
    engine.record(dart(20, "TREBLE"));
    engine.record(dart(19, "SINGLE"));
    engine.record(dart(5, "SINGLE"));
    engine.record(dart(20, "DOUBLE"));

    expect(summariseSwitching(engine.state(), engine.facts())).toEqual({
      stepKey: "SWITCHING:STANDARD",
      label: "Switching",
      rows: [
        { label: "Points", value: "6" },
        { label: "Darts", value: "4" },
        { label: "Hit rate", value: "75.00%" },
      ],
    });
  });

  it("summariseDoublePattern reads hits and darts off a played run", () => {
    const engine = doublePatternEngineFactory.create({
      patterns: [
        [20, 10, 5],
        [16, 8, 4],
      ],
    });
    engine.record(dart(20, "DOUBLE"));
    engine.record(dart(10, "SINGLE"));
    engine.record(dart(5, "DOUBLE"));
    engine.record(dart(16, "DOUBLE"));
    engine.record(dart(8, "SINGLE"));
    engine.record(dart(4, "DOUBLE"));

    expect(summariseDoublePattern(engine.state())).toEqual({
      stepKey: "DOUBLE_PATTERN",
      label: "Doubles",
      rows: [
        { label: "Doubles hit", value: "4" },
        { label: "Darts", value: "6" },
        { label: "Hit rate", value: "66.67%" },
      ],
    });
  });

  it("summariseTargetScoring reads the best chain, per-target bests, darts and hit rate off a played run", () => {
    const engine = targetScoringEngineFactory.create({
      targets: [20, 19, 18, 25],
    });
    engine.record(dart(20, "TREBLE"));
    engine.record(dart(20, "SINGLE"));
    engine.record(dart(5, "SINGLE"));
    engine.record(dart(19, "TREBLE"));
    engine.record(dart(1, "SINGLE"));

    expect(summariseTargetScoring(engine.state())).toEqual({
      stepKey: "TARGET_SCORING",
      label: "Target Scoring",
      rows: [
        { label: "Best chain", value: "4" },
        { label: "Best on 20", value: "4" },
        { label: "Best on 19", value: "3" },
        { label: "Best on 18", value: "0" },
        { label: "Best on Bull", value: "0" },
        { label: "Darts", value: "5" },
        { label: "Hit rate", value: "60.00%" },
      ],
    });
  });

  it("summariseSwitchingChain reads the best chain, sequences, darts and hit rate off a played run", () => {
    const engine = switchingChainEngineFactory.create({
      targets: [20, 19, 18],
    });
    engine.record(dart(20, "TREBLE"));
    engine.record(dart(19, "TREBLE"));
    engine.record(dart(18, "TREBLE"));
    engine.record(dart(5, "SINGLE"));
    engine.record(dart(20, "TREBLE"));

    expect(summariseSwitchingChain(engine.state())).toEqual({
      stepKey: "SWITCHING:CHAIN",
      label: "Switching Chain",
      rows: [
        { label: "Best chain", value: "9" },
        { label: "Sequences", value: "1" },
        { label: "Darts", value: "5" },
        { label: "Hit rate", value: "80.00%" },
      ],
    });
  });

  it("summariseScoreThreshold reads beats, visits, beat rate and darts off a played run", () => {
    const engine = scoreThresholdEngineFactory.create({ threshold: 65 });
    engine.record(dart(20, "TREBLE"));
    engine.record(dart(20, "TREBLE"));
    engine.record(dart(20, "TREBLE"));
    engine.record(dart(5, "SINGLE"));
    engine.record(dart(5, "SINGLE"));
    engine.record(dart(5, "SINGLE"));
    engine.record(dart(10, "SINGLE"));

    expect(summariseScoreThreshold(engine.state())).toEqual({
      stepKey: "SCORE_THRESHOLD",
      label: "65 or More",
      rows: [
        { label: "Beats", value: "1" },
        { label: "Visits", value: "2" },
        { label: "Beat rate", value: "50.00%" },
        { label: "Darts", value: "7" },
      ],
    });
  });

  it("summariseBullseyeCheckout reads checkouts, visits, checkout rate and darts off a played run", () => {
    const engine = bullseyeCheckoutEngineFactory.create({ startScore: 81 });
    engine.record(dart(19, "SINGLE"));
    engine.record(dart(12, "SINGLE"));
    engine.record(dart(25, "INNER_BULL"));
    engine.record(dart(20, "TREBLE"));
    engine.record(dart(5, "SINGLE"));
    engine.record(dart(25, "INNER_BULL"));
    engine.record(dart(5, "SINGLE"));

    expect(summariseBullseyeCheckout(engine.state())).toEqual({
      stepKey: "BULLSEYE_CHECKOUT",
      label: "Bullseye Checkouts",
      rows: [
        { label: "Checkouts", value: "1" },
        { label: "Visits", value: "2" },
        { label: "Checkout rate", value: "50.00%" },
        { label: "Darts", value: "7" },
      ],
    });
  });

  it("summariseBullUp reads throws, bullseyes, bulls and both rates off a played run", () => {
    const engine = bullUpEngineFactory.create({});
    engine.record(dart(25, "INNER_BULL"));
    engine.record(dart(25, "OUTER_BULL"));
    engine.record(dart(5, "SINGLE"));

    expect(summariseBullUp(engine.state())).toEqual({
      stepKey: "BULL_UP",
      label: "Bull Up Practice",
      rows: [
        { label: "Throws", value: "3" },
        { label: "Bullseyes", value: "1" },
        { label: "Bulls", value: "2" },
        { label: "Bullseye rate", value: "33.33%" },
        { label: "Bull rate", value: "66.67%" },
      ],
    });
  });

  it("summariseCheckoutSequence reads points, checkouts, attempts, rate and darts off a played run", () => {
    const engine = checkoutSequenceEngineFactory.create({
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
    ].forEach((d) => engine.record(d));

    expect(summariseCheckoutSequence(engine.state())).toEqual({
      stepKey: "CHECKOUT_SEQUENCE",
      label: "Catch 40",
      rows: [
        { label: "Points", value: "3" },
        { label: "Checkouts", value: "1" },
        { label: "Attempts", value: "2" },
        { label: "Checkout rate", value: "50.00%" },
        { label: "Darts", value: "7" },
      ],
    });
  });

  it("summariseCheckoutSequence shows no rate before an attempt resolves", () => {
    const engine = checkoutSequenceEngineFactory.create({
      firstOutshot: 61,
      lastOutshot: 100,
      dartLimit: 6,
    });

    expect(summariseCheckoutSequence(engine.state()).rows[3]).toEqual({
      label: "Checkout rate",
      value: "—",
    });
  });

  it("summariseRandomCheckout reads checkouts, attempts, rate and darts off a played run", () => {
    const engine = randomCheckoutEngineFactory.create({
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
    ].forEach((d) => engine.record(d));

    expect(summariseRandomCheckout(engine.state())).toEqual({
      stepKey: "RANDOM_CHECKOUT",
      label: "Random Checkout",
      rows: [
        { label: "Checkouts", value: "1" },
        { label: "Attempts", value: "2" },
        { label: "Checkout rate", value: "50.00%" },
        { label: "Darts", value: "5" },
      ],
    });
  });

  it("summariseRandomCheckout shows no rate before an attempt resolves", () => {
    const engine = randomCheckoutEngineFactory.create({
      minStart: 40,
      maxStart: 170,
      drawSeed: 774,
    });

    expect(summariseRandomCheckout(engine.state()).rows[2]).toEqual({
      label: "Checkout rate",
      value: "—",
    });
  });

  it("Catch 40 and Random Checkout list the same checkout rows in the same order, Catch 40 after Points", () => {
    const sequence = checkoutSequenceEngineFactory.create({
      firstOutshot: 61,
      lastOutshot: 100,
      dartLimit: 6,
    });
    const random = randomCheckoutEngineFactory.create({
      minStart: 40,
      maxStart: 170,
      drawSeed: 774,
    });
    const labels = (rows: { label: string }[]) => rows.map((row) => row.label);

    expect(labels(summariseCheckoutSequence(sequence.state()).rows)).toEqual([
      "Points",
      "Checkouts",
      "Attempts",
      "Checkout rate",
      "Darts",
    ]);
    expect(labels(summariseRandomCheckout(random.state()).rows)).toEqual([
      "Checkouts",
      "Attempts",
      "Checkout rate",
      "Darts",
    ]);
  });

  it("summariseHitCount reads hits, per-target hits, passes, darts and rate", () => {
    const engine = hitCountEngineFactory.create({
      targets: [
        { kind: "TREBLE", number: 20 },
        { kind: "DOUBLE", number: 16 },
      ],
      dartsPerTarget: 3,
    });
    [
      dart(20, "TREBLE"),
      dart(20, "SINGLE"),
      dart(20, "TREBLE"),
      dart(16, "DOUBLE"),
      dart(null, "MISS"),
      dart(null, "MISS"),
      dart(20, "TREBLE"),
    ].forEach((d) => engine.record(d));

    expect(summariseHitCount(engine.state())).toEqual({
      stepKey: "HIT_COUNT",
      label: "Hit Count",
      rows: [
        { label: "Hits", value: "4" },
        { label: "Hits on T20", value: "3" },
        { label: "Hits on D16", value: "1" },
        { label: "Passes", value: "1" },
        { label: "Darts", value: "7" },
        { label: "Hit rate", value: "57.14%" },
      ],
    });
  });

  it("summariseHitCount shows no rate before a dart", () => {
    const engine = hitCountEngineFactory.create({
      targets: [{ kind: "BULL" }],
      dartsPerTarget: 3,
    });
    expect(summariseHitCount(engine.state()).rows.at(-1)).toEqual({
      label: "Hit rate",
      value: "—",
    });
  });

  it("summariseSwitchblade reads total, round totals, passes, darts and rate", () => {
    const engine = switchbladeEngineFactory.create({});
    [
      dart(20, "TREBLE"),
      dart(20, "SINGLE"),
      dart(null, "MISS"),
      dart(20, "TREBLE"),
      dart(null, "MISS"),
      dart(19, "TREBLE"),
    ].forEach((d) => engine.record(d));

    expect(summariseSwitchblade(engine.state())).toEqual({
      stepKey: "SWITCHBLADE",
      label: "SwitchBlade",
      rows: [
        { label: "Total", value: "197" },
        { label: "Round 1", value: "80" },
        { label: "Round 2", value: "117" },
        { label: "Round 3", value: "0" },
        { label: "Round 4", value: "0" },
        { label: "Round 5", value: "0" },
        { label: "Passes", value: "0" },
        { label: "Darts", value: "6" },
        { label: "Hit rate", value: "66.67%" },
      ],
    });
  });

  it("summariseSwitchblade shows no rate before a dart", () => {
    const engine = switchbladeEngineFactory.create({});
    expect(summariseSwitchblade(engine.state()).rows.at(-1)).toEqual({
      label: "Hit rate",
      value: "—",
    });
  });

  it("summariseDoublesLock reads bonus, locks, passes, best pass, darts and rate", () => {
    const engine = doublesLockEngineFactory.create({});
    [
      dart(20, "DOUBLE"),
      dart(20, "DOUBLE"),
      dart(null, "MISS"),
      dart(19, "DOUBLE"),
      dart(null, "MISS"),
      dart(null, "MISS"),
    ].forEach((d) => engine.record(d));

    expect(summariseDoublesLock(engine.state())).toEqual({
      stepKey: "DOUBLES_LOCK",
      label: "Doubles Lock",
      rows: [
        { label: "Bonus", value: "50" },
        { label: "Locks", value: "1" },
        { label: "Passes", value: "0" },
        { label: "Best pass", value: "—" },
        { label: "Darts", value: "6" },
        { label: "Hit rate", value: "50.00%" },
      ],
    });
  });

  it("summariseDoublesLock shows the best pass's darts between passes and darts once a pass is done", () => {
    const engine = doublesLockEngineFactory.create({});
    Array.from({ length: 20 }, (_, i) => 20 - i)
      .flatMap((n) => [dart(n, "DOUBLE"), dart(n, "DOUBLE"), dart(n, "DOUBLE")])
      .forEach((d) => engine.record(d));
    const rows = summariseDoublesLock(engine.state()).rows;
    expect(rows.map((r) => r.label)).toEqual([
      "Bonus",
      "Locks",
      "Passes",
      "Best pass",
      "Darts",
      "Hit rate",
    ]);
    expect(rows[3]).toEqual({ label: "Best pass", value: "60 darts" });
  });

  it("summariseHalveIt reads total, halvings, each round's hits, passes, darts and rate", () => {
    const engine = halveItEngineFactory.create({});
    [
      dart(20, "TREBLE"),
      dart(20, "SINGLE"),
      dart(null, "MISS"),
      dart(null, "MISS"),
      dart(null, "MISS"),
      dart(null, "MISS"),
    ].forEach((d) => engine.record(d));

    const summary = summariseHalveIt(engine.state());
    expect(summary.stepKey).toBe("HALVE_IT");
    expect(summary.label).toBe("Halve-It");
    expect(summary.rows.slice(0, 4)).toEqual([
      { label: "Total", value: "40" },
      { label: "Halvings", value: "1" },
      { label: "Round 1 (20)", value: "2" },
      { label: "Round 2 (16)", value: "0" },
    ]);
    expect(summary.rows[4]).toEqual({
      label: "Round 3 (Any double)",
      value: "0",
    });
    expect(summary.rows.slice(-3)).toEqual([
      { label: "Passes", value: "0" },
      { label: "Darts", value: "6" },
      { label: "Hit rate", value: "33.33%" },
    ]);
  });

  it("summariseSnakesLadders reads the highest level, rounds, finish, darts and rate", () => {
    const engine = snakesLaddersEngineFactory.create({});
    [
      ...[1, 1, 1].map((n) => dart(n, "DOUBLE")),
      ...[2, 2, 2].map((n) => dart(n, "DOUBLE")),
      dart(null, "MISS"),
      dart(null, "MISS"),
      dart(null, "MISS"),
    ].forEach((d) => engine.record(d));

    const summary = summariseSnakesLadders(engine.state());
    expect(summary.stepKey).toBe("DOUBLES_SNAKES_LADDERS");
    expect(summary.label).toBe("Doubles Snakes & Ladders");
    expect(summary.rows).toEqual([
      { label: "Highest level", value: "D3" },
      { label: "Rounds", value: "3" },
      { label: "Finished", value: "No" },
      { label: "Darts", value: "9" },
      { label: "Hit rate", value: "66.67%" },
    ]);
  });

  it("summariseSnakesLadders shows a finished run at the bull", () => {
    const engine = snakesLaddersEngineFactory.create({});
    for (let level = 1; level <= 20; level += 1)
      [0, 1, 2].forEach(() => engine.record(dart(level, "DOUBLE")));
    [0, 1, 2].forEach(() => engine.record(dart(25, "INNER_BULL")));

    const summary = summariseSnakesLadders(engine.state());
    expect(summary.rows.slice(0, 3)).toEqual([
      { label: "Highest level", value: "BULL" },
      { label: "Rounds", value: "21" },
      { label: "Finished", value: "Yes" },
    ]);
  });
});

describe("summariseVisitPath", () => {
  it("reads checkouts, attempts, the 2 of 3 rate and the path's rates", () => {
    const engine = visitPathEngineFactory.create({});
    [
      dart(20, "TREBLE"),
      dart(20, "TREBLE"),
      dart(25, "INNER_BULL"),
      dart(20, "TREBLE"),
      dart(null, "MISS"),
      dart(25, "OUTER_BULL"),
    ].forEach((d) => engine.record(d));

    const summary = summariseVisitPath(engine.state());
    expect(summary.stepKey).toBe("VISIT_PATH");
    expect(summary.label).toBe("170 Practice");
    expect(summary.rows).toEqual(VISIT_PATH_ROWS);
  });

  it("shows no rates before the first attempt", () => {
    const summary = summariseVisitPath(
      visitPathEngineFactory.create({}).state(),
    );
    expect(summary.rows.map((r) => r.value)).toEqual(EMPTY_VISIT_PATH);
  });
});

describe("summariseDoublesCountdown", () => {
  it("reads the remaining, rounds, finish, darts and rate", () => {
    const engine = doublesCountdownEngineFactory.create({});
    [
      dart(1, "DOUBLE"),
      dart(1, "DOUBLE"),
      dart(null, "MISS"),
      dart(2, "DOUBLE"),
      dart(null, "MISS"),
      dart(null, "MISS"),
    ].forEach((d) => engine.record(d));

    const summary = summariseDoublesCountdown(engine.state());
    expect(summary.stepKey).toBe("DOUBLES_COUNTDOWN");
    expect(summary.label).toBe("420");
    expect(summary.rows).toEqual(COUNTDOWN_ROWS);
  });
});

describe("summariseMarksToClose", () => {
  it("reads marks, closed targets, round, finish, darts and rate", () => {
    const engine = marksToCloseEngineFactory.create({});
    [
      dart(20, "SINGLE"),
      dart(20, "TREBLE"),
      dart(null, "MISS"),
      dart(19, "SINGLE"),
      dart(null, "MISS"),
      dart(null, "MISS"),
    ].forEach((d) => engine.record(d));

    const summary = summariseMarksToClose(engine.state());
    expect(summary.stepKey).toBe("MARKS_TO_CLOSE");
    expect(summary.label).toBe("A1 Routine");
    expect(summary.rows).toEqual(MARKS_ROWS);
  });
});

describe("summariseBullRun", () => {
  it("reads best total, resets, finish, darts and both bull rates", () => {
    const engine = bullRunEngineFactory.create({});
    [
      dart(25, "INNER_BULL"),
      dart(25, "OUTER_BULL"),
      dart(null, "MISS"),
      dart(25, "OUTER_BULL"),
    ].forEach((d) => engine.record(d));

    const summary = summariseBullRun(engine.state());
    expect(summary.stepKey).toBe("BULL_RUN");
    expect(summary.label).toBe("Bullseye 500");
    expect(summary.rows).toEqual(BULL_RUN_ROWS);
  });
});

describe("summariseCheckoutPyramid", () => {
  it("reads the highest level, finish and checkout rows", () => {
    const engine = checkoutPyramidEngineFactory.create({});
    [
      dart(20, "SINGLE"),
      dart(20, "DOUBLE"),
      dart(20, "TREBLE"),
      dart(20, "SINGLE"),
    ].forEach((d) => engine.record(d));

    const summary = summariseCheckoutPyramid(engine.state());
    expect(summary.stepKey).toBe("CHECKOUT_PYRAMID");
    expect(summary.label).toBe("Finishing Pyramid");
    expect(summary.rows).toEqual([
      { label: "Highest level", value: "60" },
      { label: "Finished", value: "No" },
      { label: "Checkouts", value: "1" },
      { label: "Attempts", value: "2" },
      { label: "Checkout rate", value: "50.00%" },
      { label: "Darts", value: "4" },
    ]);
  });

  it("shows a dash before the first checkout", () => {
    const { rows } = summariseCheckoutPyramid(
      checkoutPyramidEngineFactory.create({}).state(),
    );
    expect(rows[0]).toEqual({ label: "Highest level", value: "—" });
  });
});

describe("summariseSetupFinish", () => {
  it("reads targets cleared, attempts and both rates", () => {
    const engine = setupFinishEngineFactory.create({});
    [
      dart(20, "TREBLE"),
      dart(20, "SINGLE"),
      dart(1, "DOUBLE"),
      dart(20, "SINGLE"),
      dart(20, "SINGLE"),
    ].forEach((d) => engine.record(d));

    const summary = summariseSetupFinish(engine.state());
    expect(summary.stepKey).toBe("SETUP_FINISH");
    expect(summary.label).toBe("Frustration");
    expect(summary.rows).toEqual([
      { label: "Cleared", value: "1/21" },
      { label: "Finished", value: "No" },
      { label: "Attempts", value: "2" },
      { label: "Setup rate", value: "50.00%" },
      { label: "Finish rate", value: "100.00%" },
      { label: "Darts", value: "5" },
    ]);
  });

  it("counts out of twenty targets when the bull finish is off", () => {
    const engine = setupFinishEngineFactory.create({ bullFinish: false });
    expect(summariseSetupFinish(engine.state()).rows[0]).toEqual({
      label: "Cleared",
      value: "0/20",
    });
  });
});

describe("summariseHalvingDoubles", () => {
  it("reads points, doubles hit and the hit rate", () => {
    const engine = halvingDoublesEngineFactory.create({});
    [dart(20, "DOUBLE"), dart(18, "SINGLE"), dart(9, "SINGLE")].forEach((d) =>
      engine.record(d),
    );

    const summary = summariseHalvingDoubles(engine.state());
    expect(summary.stepKey).toBe("HALVING_DOUBLES");
    expect(summary.label).toBe("Halving Doubles");
    expect(summary.rows).toEqual([
      { label: "Points", value: "-33" },
      { label: "Doubles hit", value: "1/10" },
      { label: "Finished", value: "No" },
      { label: "Hit rate", value: "50.00%" },
      { label: "Darts", value: "3" },
    ]);
  });
});

describe("summariseCheckoutTiers", () => {
  it("reads points, the finish and the checkout rate", () => {
    const engine = checkoutTiersEngineFactory.create({});
    [
      dart(20, "TREBLE"),
      dart(1, "SINGLE"),
      dart(20, "DOUBLE"),
      dart(20, "TREBLE"),
      dart(2, "SINGLE"),
      dart(20, "SINGLE"),
    ].forEach((d) => engine.record(d));

    const summary = summariseCheckoutTiers(engine.state());
    expect(summary.stepKey).toBe("CHECKOUT_TIERS");
    expect(summary.label).toBe("Hubbe");
    expect(summary.rows).toEqual([
      { label: "Points", value: "8" },
      { label: "Finished", value: "No" },
      { label: "Checkouts", value: "1" },
      { label: "Attempts", value: "2" },
      { label: "Checkout rate", value: "50.00%" },
      { label: "Darts", value: "6" },
    ]);
  });
});

const JDC_CHALLENGE_ROWS = [
  { label: "Total", value: "210" },
  { label: "Shanghai 10–15", value: "160" },
  { label: "Doubles", value: "50" },
  { label: "Shanghai 15–20", value: "0" },
  { label: "Shanghais", value: "1" },
  { label: "Finished", value: "No" },
  { label: "Double rate", value: "50.00%" },
  { label: "Darts", value: "20" },
];

describe("summariseJdcChallenge", () => {
  it("reads the total, its parts and the doubles rate", () => {
    const engine = jdcChallengeEngineFactory.create({});
    [
      dart(10, "SINGLE"),
      dart(10, "DOUBLE"),
      dart(10, "TREBLE"),
      ...Array.from({ length: 15 }, () => dart(null, "MISS")),
      dart(1, "DOUBLE"),
      dart(2, "SINGLE"),
    ].forEach((d) => engine.record(d));

    const summary = summariseJdcChallenge(engine.state());
    expect(summary.stepKey).toBe("JDC_CHALLENGE");
    expect(summary.rows).toEqual(JDC_CHALLENGE_ROWS);
  });
});

describe("summariseCloseSequence", () => {
  it("reads targets closed, whether it finished, darts and hit rate", () => {
    const engine = closeSequenceEngineFactory.create({});
    [
      dart(20, "TREBLE"),
      dart(20, "SINGLE"),
      dart(20, "TREBLE"),
      dart(20, "SINGLE"),
    ].forEach((d) => engine.record(d));

    const summary = summariseCloseSequence(engine.state());
    expect(summary.stepKey).toBe("CLOSE_SEQUENCE");
    expect(summary.rows).toEqual([
      { label: "Closed", value: "1/20" },
      { label: "Finished", value: "No" },
      { label: "Darts", value: "4" },
      { label: "Hit rate", value: "50.00%" },
    ]);
  });
});

const BULL_RUN_ROWS = [
  { label: "Best total", value: "75" },
  { label: "Resets", value: "1" },
  { label: "Finished", value: "No" },
  { label: "Darts", value: "4" },
  { label: "Bull rate", value: "75.00%" },
  { label: "Bullseye rate", value: "25.00%" },
];

const MARKS_ROWS = [
  { label: "Marks", value: "2/45" },
  { label: "Closed", value: "0/9" },
  { label: "Rounds", value: "1" },
  { label: "Finished", value: "No" },
  { label: "Darts", value: "6" },
  { label: "Hit rate", value: "50.00%" },
];

const COUNTDOWN_ROWS = [
  { label: "Remaining", value: "412" },
  { label: "Rounds", value: "2" },
  { label: "Finished", value: "No" },
  { label: "Darts", value: "6" },
  { label: "Hit rate", value: "50.00%" },
];

const VISIT_PATH_ROWS = [
  { label: "Checkouts", value: "1" },
  { label: "Attempts", value: "2" },
  { label: "Checkout rate", value: "50.00%" },
  { label: "2 of 3", value: "50.00%" },
  { label: "T20 rate", value: "75.00%" },
  { label: "Bull rate", value: "50.00%" },
  { label: "Darts", value: "6" },
];
const EMPTY_VISIT_PATH = ["0", "0", "—", "—", "—", "—", "0"];

describe("multi-pass closing rows (passRows)", () => {
  const closing = [
    { label: "Passes", value: "0" },
    { label: "Darts", value: "0" },
    { label: "Hit rate", value: "—" },
  ];

  it("ends Hit Count, SwitchBlade and Halve-It with passes, darts and hit rate", () => {
    const hitCount = hitCountEngineFactory.create({
      targets: [{ kind: "BULL" }],
      dartsPerTarget: 3,
    });
    expect(summariseHitCount(hitCount.state()).rows.slice(-3)).toEqual(closing);
    expect(
      summariseSwitchblade(
        switchbladeEngineFactory.create({}).state(),
      ).rows.slice(-3),
    ).toEqual(closing);
    expect(
      summariseHalveIt(halveItEngineFactory.create({}).state()).rows.slice(-3),
    ).toEqual(closing);
  });
});

describe("summariseExactTotal", () => {
  it("reads successes, attempts, the rate and the darts a success took", () => {
    const engine = exactTotalEngineFactory.create({});
    [
      dart(20, "TREBLE"),
      dart(20, "DOUBLE"),
      dart(20, "TREBLE"),
      dart(20, "TREBLE"),
      dart(5, "SINGLE"),
    ].forEach((d) => engine.record(d));

    const summary = summariseExactTotal(engine.state());
    expect(summary.stepKey).toBe("EXACT_TOTAL");
    expect(summary.label).toBe("Nine Dart Century");
    expect(summary.rows).toEqual([
      { label: "Successes", value: "1" },
      { label: "Attempts", value: "2" },
      { label: "Success rate", value: "50.00%" },
      { label: "Darts per success", value: "2.0" },
      { label: "Darts", value: "5" },
    ]);
  });
});

describe("summariseCricketNumbers", () => {
  it("reads numbers closed over every lap, full laps, marks per visit and darts", () => {
    const engine = cricketNumbersEngineFactory.create({});
    [20, 19, 18, 17, 16, 15].forEach((n) => engine.record(dart(n, "TREBLE")));
    [
      dart(25, "INNER_BULL"),
      dart(25, "OUTER_BULL"),
      dart(20, "SINGLE"),
    ].forEach((d) => engine.record(d));

    expect(summariseCricketNumbers(engine.state())).toEqual({
      stepKey: "CRICKET_NUMBERS",
      label: "Cricket Numbers",
      rows: [
        { label: "Closed", value: "7" },
        { label: "Laps", value: "1" },
        { label: "Marks per visit", value: "7.3" },
        { label: "Darts", value: "9" },
      ],
    });
  });
});

describe("summariseDoubleDown", () => {
  it("reads checkouts and the rate over judged tries", () => {
    const engine = doubleDownEngineFactory.create({ drawSeed: 1 });
    [1, 2, 3].forEach(() => engine.record(dart(null, "MISS")));

    const summary = summariseDoubleDown(engine.state());
    expect(summary.stepKey).toBe("DOUBLE_DOWN");
    expect(summary.label).toBe("Double Down");
    expect(summary.rows).toEqual([
      { label: "Checkouts", value: "0" },
      { label: "Attempts", value: "1" },
      { label: "Checkout rate", value: "0.00%" },
      { label: "Darts", value: "3" },
    ]);
  });
});

describe("summariseRandomTargets", () => {
  it("reads hits, the right number, perfect visits and a rate per kind of bed", () => {
    const state = {
      ...randomTargetsEngineFactory.create({ drawSeed: 1 }).state(),
      hits: 19,
      rightNumbers: 34,
      perfectVisits: 1,
      singleHits: 13,
      singleDarts: 25,
      doubleHits: 3,
      doubleDarts: 23,
      trebleHits: 3,
      trebleDarts: 24,
      dartsThrown: 72,
    };

    expect(summariseRandomTargets(state)).toEqual({
      stepKey: "RANDOM_TARGETS",
      label: "Random Targets",
      rows: [
        { label: "Hits", value: "19" },
        { label: "Hit rate", value: "26.39%" },
        { label: "Right number", value: "47.22%" },
        { label: "Perfect visits", value: "1" },
        { label: "Single rate", value: "52.00%" },
        { label: "Double rate", value: "13.04%" },
        { label: "Treble rate", value: "12.50%" },
        { label: "Bull rate", value: "—" },
        { label: "Darts", value: "72" },
      ],
    });
  });
});
