import { describe, expect, it } from "vitest";
import {
  effectiveDartsForVisit,
  firstNineCareerAverage,
  highestGameAverage,
  medianVisitScore,
  scoreBandCounts,
  scoringVisits,
  totalDartsThrown,
  isStandardRulesVisit,
} from "@modules/stats/visit-stats.module";
import type { PlayerVisitFactRow } from "@modules/types";

function visit(
  overrides: Partial<PlayerVisitFactRow> = {},
): PlayerVisitFactRow {
  return {
    sessionId: "session-1",
    gameTypeKey: "501",
    stageId: "stage-1",
    stageTypeKey: "LEG",
    turnSequence: 1,
    totalScore: 60,
    dartCount: 3,
    configuredMaxDartsPerTurn: 3,
    configuration: { starting_score: 501 },
    ...overrides,
  };
}

describe("effectiveDartsForVisit", () => {
  it("uses the real dart count when it is present", () => {
    expect(effectiveDartsForVisit(visit({ dartCount: 1 }))).toBe(1);
  });

  it("falls back to the configured max when dartCount is 0", () => {
    expect(
      effectiveDartsForVisit(
        visit({ dartCount: 0, configuredMaxDartsPerTurn: 3 }),
      ),
    ).toBe(3);
  });

  it("falls back to 3 when neither the real count nor the configured max is known", () => {
    expect(
      effectiveDartsForVisit(
        visit({ dartCount: 0, configuredMaxDartsPerTurn: null }),
      ),
    ).toBe(3);
  });
});

describe("totalDartsThrown", () => {
  it("returns 0 for no visits", () => {
    expect(totalDartsThrown([])).toBe(0);
  });

  it("sums effective darts across visits", () => {
    const rows = [visit({ dartCount: 3 }), visit({ dartCount: 0 })];
    expect(totalDartsThrown(rows)).toBe(6);
  });
});

describe("scoreBandCounts", () => {
  it("counts each visit in exactly its highest band", () => {
    const rows = [
      visit({ totalScore: 180 }),
      visit({ totalScore: 140 }),
      visit({ totalScore: 120 }),
      visit({ totalScore: 100 }),
      visit({ totalScore: 59 }),
    ];
    expect(scoreBandCounts(rows)).toEqual({
      hundredPlus: 1,
      oneTwentyPlus: 1,
      oneFortyPlus: 1,
      oneEighties: 1,
    });
  });

  it("returns all zeros for no visits", () => {
    expect(scoreBandCounts([])).toEqual({
      hundredPlus: 0,
      oneTwentyPlus: 0,
      oneFortyPlus: 0,
      oneEighties: 0,
    });
  });
});

describe("medianVisitScore", () => {
  it("returns 0 for no visits", () => {
    expect(medianVisitScore([])).toBe(0);
  });

  it("returns the middle value for an odd count", () => {
    const rows = [
      visit({ totalScore: 10 }),
      visit({ totalScore: 60 }),
      visit({ totalScore: 30 }),
    ];
    expect(medianVisitScore(rows)).toBe(30);
  });

  it("averages the two middle values for an even count", () => {
    const rows = [
      visit({ totalScore: 10 }),
      visit({ totalScore: 20 }),
      visit({ totalScore: 30 }),
      visit({ totalScore: 40 }),
    ];
    expect(medianVisitScore(rows)).toBe(25);
  });
});

describe("highestGameAverage", () => {
  it("returns 0 for no visits", () => {
    expect(highestGameAverage([])).toBe(0);
  });

  it("picks the session with the highest 3-dart average", () => {
    const rows = [
      visit({ sessionId: "a", totalScore: 60, dartCount: 3 }),
      visit({ sessionId: "a", totalScore: 60, dartCount: 3 }),
      visit({ sessionId: "b", totalScore: 20, dartCount: 3 }),
    ];
    expect(highestGameAverage(rows)).toBe(60);
  });

  it("ignores sessions that are not a 501 start", () => {
    const rows = [
      visit({ sessionId: "a", totalScore: 60, dartCount: 3 }),
      visit({
        sessionId: "b",
        totalScore: 100,
        dartCount: 3,
        configuration: { starting_score: 301 },
      }),
      visit({
        sessionId: "c",
        totalScore: 90,
        dartCount: 3,
        configuration: null,
      }),
    ];
    expect(highestGameAverage(rows)).toBe(60);
  });

  it("ignores sessions of other game types", () => {
    const rows = [
      visit({ sessionId: "a", totalScore: 60, dartCount: 3 }),
      visit({
        sessionId: "b",
        gameTypeKey: "121",
        totalScore: 100,
        dartCount: 3,
        configuration: { starting_score: 501 },
      }),
      visit({
        sessionId: "c",
        gameTypeKey: null,
        totalScore: 90,
        dartCount: 3,
      }),
    ];
    expect(highestGameAverage(rows)).toBe(60);
  });

  it("returns 0 when no session is a 501 game", () => {
    const rows = [
      visit({
        totalScore: 100,
        dartCount: 3,
        configuration: { starting_score: 301 },
      }),
    ];
    expect(highestGameAverage(rows)).toBe(0);
  });
});

describe("firstNineCareerAverage", () => {
  it("returns 0 for no visits", () => {
    expect(firstNineCareerAverage([])).toBe(0);
  });

  it("pools only the first 3 turns of each session", () => {
    const rows = [
      visit({ sessionId: "a", turnSequence: 1, totalScore: 60 }),
      visit({ sessionId: "a", turnSequence: 2, totalScore: 60 }),
      visit({ sessionId: "a", turnSequence: 3, totalScore: 60 }),
      visit({ sessionId: "a", turnSequence: 4, totalScore: 0 }),
      visit({ sessionId: "b", turnSequence: 1, totalScore: 30 }),
    ];
    expect(firstNineCareerAverage(rows)).toBe(52.5);
  });
});

describe("scoreBandCounts key order and bounds", () => {
  it("keys the bands lowest first and never counts a 60-99 visit", () => {
    const counts = scoreBandCounts(
      [60, 99, 100, 139, 140, 179, 180, 200].map((totalScore) =>
        visit({ totalScore }),
      ),
    );
    expect(Object.keys(counts)).toEqual([
      "hundredPlus",
      "oneTwentyPlus",
      "oneFortyPlus",
      "oneEighties",
    ]);
    expect(counts).toEqual({
      hundredPlus: 1,
      oneTwentyPlus: 1,
      oneFortyPlus: 2,
      oneEighties: 2,
    });
  });
});

describe("scoringVisits", () => {
  const scoreTraining = (configuration: Record<string, unknown> | null) =>
    visit({ gameTypeKey: "SCORE_TRAINING", configuration });

  it("keeps V1, Standard and Streak Score Training visits", () => {
    const rows = [
      scoreTraining(null),
      scoreTraining({ rounds: 10 }),
      scoreTraining({ variant: "STANDARD" }),
      scoreTraining({ variant: "STREAK" }),
    ];
    expect(scoringVisits(rows)).toEqual(rows);
  });

  it.each(["BIG_BULL", "MULTIPLE_COUNT_UP", "EAGLES_EYE", "UP_DOWN"])(
    "leaves out %s visits",
    (variant) => {
      expect(scoringVisits([scoreTraining({ variant })])).toEqual([]);
    },
  );

  it("keeps every other game, whatever its variant", () => {
    const rows = [visit({ configuration: { variant: "UP_DOWN" } })];
    expect(scoringVisits(rows)).toEqual(rows);
  });
});

describe("isStandardRulesVisit", () => {
  const standard = {
    starting_score: 501,
    check_in: "STRAIGHT_IN",
    check_out: "DOUBLE_OUT",
    duration_type: "MATCH",
  };

  it.each([
    ["a snapshot without rule keys", { starting_score: 501 }],
    ["a missing snapshot", null],
    ["default 501_V3 rules", standard],
  ])("counts %s", (_name, configuration) => {
    expect(isStandardRulesVisit(visit({ configuration }))).toBe(true);
  });

  it.each([
    ["check_in", "DOUBLE_IN"],
    ["check_in", "MASTER_IN"],
    ["check_out", "MASTER_OUT"],
    ["check_out", "STRAIGHT_OUT"],
    ["duration_type", "MINUTES"],
  ])("leaves out %s %s", (key, value) => {
    const configuration = { ...standard, [key]: value };
    expect(isStandardRulesVisit(visit({ configuration }))).toBe(false);
  });

  it("counts every visit of another game", () => {
    const configuration = { duration_type: "MINUTES" };
    expect(
      isStandardRulesVisit(
        visit({ gameTypeKey: "ONE_TWENTY_ONE", configuration }),
      ),
    ).toBe(true);
  });
});
