import { describe, it, expect } from "vitest";
import {
  summariseSwitching,
  summariseDoublePattern,
  summariseTargetScoring,
  summariseSwitchingChain,
  summariseScoreThreshold,
  summariseBullseyeCheckout,
  summariseBullUp,
  summariseMarksRuns,
  summariseHitCount,
} from "@modules/training/routines/routine-summary.module";
import { hitCountEngineFactory } from "@modules/training/exercises/hit-count.engine.module";
import type {
  EngineFacts,
  SwitchingState,
  DoublePatternState,
  TargetScoringState,
  SwitchingChainState,
  ScoreThresholdState,
  BullseyeCheckoutState,
  BullUpState,
} from "@modules/types";
import type {} from "@lib/types";

function dart(
  sequence: number,
  intended: number,
  hit: number | null,
  score: number,
) {
  return {
    sequence,
    intendedTargetNumber: intended,
    intendedZoneKey: null,
    hitTargetNumber: hit,
    hitZoneKey: "SINGLE" as const,
    score,
    locationX: null,
    locationY: null,
  };
}

function factsWith(darts: ReturnType<typeof dart>[]): EngineFacts {
  return {
    stages: [],
    turns: [
      {
        clientKey: "t1",
        sequence: 1,
        participantRef: "pt1",
        stageClientKey: "s1",
        totalScore: 0,
        completedAt: null,
        darts,
      },
    ],
  } as unknown as EngineFacts;
}

const SWITCHING_STATE: SwitchingState = {
  currentTargetNumber: 20,
  targetIndex: 0,
  totalPoints: 7,
  dartsThrown: 4,
  status: "COMPLETE",
};

describe("summariseSwitching", () => {
  it("reports points, darts and the share of darts that hit their intended target", () => {
    const facts = factsWith([
      dart(1, 20, 20, 1),
      dart(2, 19, 19, 3),
      dart(3, 18, 5, 0),
      dart(4, 20, 20, 3),
    ]);

    expect(summariseSwitching(SWITCHING_STATE, facts)).toEqual({
      stepKey: "SWITCHING:STANDARD",
      label: "Switching",
      rows: [
        { label: "Points", value: "7" },
        { label: "Darts", value: "4" },
        { label: "Hit rate", value: "75.00%" },
      ],
    });
  });

  it("reports an em dash rather than 0% when no dart was thrown", () => {
    const state: SwitchingState = {
      ...SWITCHING_STATE,
      totalPoints: 0,
      dartsThrown: 0,
    };

    expect(summariseSwitching(state, factsWith([])).rows[2]).toEqual({
      label: "Hit rate",
      value: "—",
    });
  });
});

describe("summariseDoublePattern", () => {
  it("reads the engine's points as the count of doubles hit", () => {
    const state: DoublePatternState = {
      patternIndex: 0,
      targetWithinPattern: 0,
      currentDoubleNumber: 20,
      totalPoints: 3,
      dartsThrown: 12,
      status: "COMPLETE",
    };

    expect(summariseDoublePattern(state)).toEqual({
      stepKey: "DOUBLE_PATTERN",
      label: "Doubles",
      rows: [
        { label: "Doubles hit", value: "3" },
        { label: "Darts", value: "12" },
        { label: "Hit rate", value: "25.00%" },
      ],
    });
  });

  it("reports an em dash rather than 0% when no dart was thrown", () => {
    const state: DoublePatternState = {
      patternIndex: 0,
      targetWithinPattern: 0,
      currentDoubleNumber: 20,
      totalPoints: 0,
      dartsThrown: 0,
      status: "COMPLETE",
    };

    expect(summariseDoublePattern(state).rows[2]).toEqual({
      label: "Hit rate",
      value: "—",
    });
  });
});

describe("summariseTargetScoring", () => {
  const STATE: TargetScoringState = {
    currentTargetNumber: 19,
    targetIndex: 1,
    currentChain: 2,
    bestChain: 7,
    markToBeat: null,
    bestChainByTarget: [
      { targetNumber: 20, bestChain: 7 },
      { targetNumber: 19, bestChain: 2 },
      { targetNumber: 25, bestChain: 0 },
    ],
    hits: 6,
    dartsThrown: 8,
    status: "COMPLETE",
  };

  it("reports the best chain, the best per target, darts and hit rate", () => {
    expect(summariseTargetScoring(STATE)).toEqual({
      stepKey: "TARGET_SCORING",
      label: "Target Scoring",
      rows: [
        { label: "Best chain", value: "7" },
        { label: "Best on 20", value: "7" },
        { label: "Best on 19", value: "2" },
        { label: "Best on Bull", value: "0" },
        { label: "Darts", value: "8" },
        { label: "Hit rate", value: "75.00%" },
      ],
    });
  });

  it("reads a dash for the hit rate of an untouched run", () => {
    const summary = summariseTargetScoring({
      ...STATE,
      hits: 0,
      dartsThrown: 0,
    });

    expect(summary.rows.at(-1)).toEqual({ label: "Hit rate", value: "—" });
  });
});

describe("summariseSwitchingChain", () => {
  const STATE: SwitchingChainState = {
    currentTargetNumber: 19,
    targetIndex: 1,
    currentChain: 4,
    bestChain: 9,
    markToBeat: 9,
    completedSequences: 2,
    hits: 9,
    dartsThrown: 12,
    status: "COMPLETE",
  };

  it("reports the best chain, sequences, darts and hit rate", () => {
    expect(summariseSwitchingChain(STATE)).toEqual({
      stepKey: "SWITCHING:CHAIN",
      label: "Switching Chain",
      rows: [
        { label: "Best chain", value: "9" },
        { label: "Sequences", value: "2" },
        { label: "Darts", value: "12" },
        { label: "Hit rate", value: "75.00%" },
      ],
    });
  });
});

describe("summariseScoreThreshold", () => {
  const STATE: ScoreThresholdState = {
    threshold: 65,
    beats: 3,
    visits: 8,
    lastVisitTotal: 41,
    currentVisitTotal: 20,
    dartsInVisit: 1,
    dartsThrown: 25,
    status: "COMPLETE",
  };

  it("reports beats, visits, beat rate and darts", () => {
    expect(summariseScoreThreshold(STATE)).toEqual({
      stepKey: "SCORE_THRESHOLD",
      label: "65 or More",
      rows: [
        { label: "Beats", value: "3" },
        { label: "Visits", value: "8" },
        { label: "Beat rate", value: "37.50%" },
        { label: "Darts", value: "25" },
      ],
    });
  });

  it("reports a dash for the beat rate before any visit is judged", () => {
    const summary = summariseScoreThreshold({
      ...STATE,
      beats: 0,
      visits: 0,
    });
    expect(summary.rows[2]).toEqual({ label: "Beat rate", value: "—" });
  });
});

describe("summariseBullseyeCheckout", () => {
  const STATE: BullseyeCheckoutState = {
    startScore: 81,
    checkouts: 3,
    visits: 8,
    lastVisitCheckout: false,
    currentLeft: 62,
    dartsInVisit: 1,
    dartsThrown: 25,
    status: "COMPLETE",
  };

  it("reports checkouts, visits, checkout rate and darts", () => {
    expect(summariseBullseyeCheckout(STATE)).toEqual({
      stepKey: "BULLSEYE_CHECKOUT",
      label: "Bullseye Checkouts",
      rows: [
        { label: "Checkouts", value: "3" },
        { label: "Visits", value: "8" },
        { label: "Checkout rate", value: "37.50%" },
        { label: "Darts", value: "25" },
      ],
    });
  });

  it("shows no rate before any visit is judged", () => {
    const rows = summariseBullseyeCheckout({
      ...STATE,
      checkouts: 0,
      visits: 0,
    }).rows;
    expect(rows[2]).toEqual({ label: "Checkout rate", value: "—" });
  });
});

describe("summariseBullUp", () => {
  const STATE: BullUpState = {
    throws: 4,
    bullseyes: 1,
    bulls: 2,
    lastTier: "MISS",
    dartsThrown: 4,
    status: "COMPLETE",
  };

  it("reports throws, bullseyes, bulls and both rates", () => {
    expect(summariseBullUp(STATE)).toEqual({
      stepKey: "BULL_UP",
      label: "Bull Up Practice",
      rows: [
        { label: "Throws", value: "4" },
        { label: "Bullseyes", value: "1" },
        { label: "Bulls", value: "2" },
        { label: "Bullseye rate", value: "25.00%" },
        { label: "Bull rate", value: "50.00%" },
      ],
    });
  });

  it("shows no rate before the first throw", () => {
    expect(
      summariseBullUp({
        ...STATE,
        throws: 0,
        bullseyes: 0,
        bulls: 0,
        lastTier: null,
        dartsThrown: 0,
      }).rows,
    ).toEqual([
      { label: "Throws", value: "0" },
      { label: "Bullseyes", value: "0" },
      { label: "Bulls", value: "0" },
      { label: "Bullseye rate", value: "—" },
      { label: "Bull rate", value: "—" },
    ]);
  });
});

describe("hit rate row", () => {
  it("a hit rate over no darts reads as a dash", () => {
    const summary = summariseHitCount(
      hitCountEngineFactory
        .create({
          targets: [{ kind: "TREBLE", number: 20 }],
          dartsPerTarget: 3,
        })
        .state(),
    );
    expect(summary.rows.at(-1)).toEqual({ label: "Hit rate", value: "—" });
  });
});

describe("summariseMarksRuns", () => {
  it("counts the runs under the game's own label, with a dash for a missing best run", () => {
    const seat = { marksPerRound: "1.50", darts: 12 };
    expect(
      summariseMarksRuns("Cricket", { ...seat, runs: 2, bestRun: 19 }),
    ).toEqual({
      label: "Cricket",
      rows: [
        { label: "Runs completed", value: "2" },
        { label: "Best run", value: "19 darts" },
        { label: "Marks / round", value: "1.50" },
        { label: "Darts", value: "12" },
      ],
    });
    const open = summariseMarksRuns("Cricket", { ...seat, bestRun: null });
    expect(open.rows.slice(0, 2).map((row) => row.value)).toEqual(["0", "—"]);
  });
});
