import { describe, it, expect } from "vitest";
import {
  previousScoreDisplay,
  dartsThrownCount,
  perVisitAverageDisplay,
  threeDartAverageDisplay,
  accuracyDisplay,
  checkoutPercentageDisplay,
  wholePercentageDisplay,
  dartsPerSuccessDisplay,
  marksPerVisitDisplay,
  firstNineAverageDisplay,
  highestVisitScore,
  visitScoreBandCounts,
  tallyScoreBands,
  completedVisitsTotal,
  dartsLeftForSeat,
} from "@lib/game/play-visit-stats";

describe("previousScoreDisplay", () => {
  it('returns "—" when there are no turns', () => {
    expect(previousScoreDisplay([])).toBe("—");
  });

  it("returns the last turn totalScore as a string", () => {
    expect(previousScoreDisplay([{ totalScore: 60 }, { totalScore: 45 }])).toBe(
      "45",
    );
  });
});

const done = (totalScore: number) => ({
  totalScore,
  completedAt: "2026-08-09T00:00:00.000Z",
  darts: [],
});

describe("dartsThrownCount", () => {
  it("returns 0 for zero turns", () => {
    expect(dartsThrownCount([], 3)).toBe(0);
  });

  it("multiplies completed turn count by maxDartsPerTurn", () => {
    expect(dartsThrownCount([done(60), done(45)], 3)).toBe(6);
  });

  it("honours a non-default maxDartsPerTurn", () => {
    expect(dartsThrownCount([done(60), done(45)], 4)).toBe(8);
  });

  it("counts a quick-score turn with no completedAt field as complete", () => {
    expect(dartsThrownCount([{ totalScore: 60 }, { totalScore: 45 }], 3)).toBe(
      6,
    );
  });

  it("counts only the darts actually thrown in the visit still open", () => {
    const turns = [
      done(60),
      { totalScore: 60, completedAt: null, darts: [{}] },
    ];
    expect(dartsThrownCount(turns, 3)).toBe(4);
  });

  it("counts a completed visit's own darts when it resolved early", () => {
    const checkoutOnTwo = {
      totalScore: 80,
      completedAt: "2026-08-09T00:00:00.000Z",
      darts: [{}, {}],
    };
    expect(dartsThrownCount([checkoutOnTwo], 3)).toBe(2);
  });

  it("mixes board visits of differing lengths with the open visit", () => {
    const boardVisit = (dartCount: number) => ({
      totalScore: 60,
      completedAt: "2026-08-09T00:00:00.000Z",
      darts: Array.from({ length: dartCount }, () => ({})),
    });
    const turns = [
      boardVisit(3),
      boardVisit(1),
      { totalScore: 20, completedAt: null, darts: [{}] },
    ];
    expect(dartsThrownCount(turns, 3)).toBe(5);
  });

  it("still charges maxDartsPerTurn to a completed visit carrying no darts", () => {
    const turns = [done(60), { totalScore: 45, darts: [] }];
    expect(dartsThrownCount(turns, 3)).toBe(6);
  });
});

describe("perVisitAverageDisplay", () => {
  it('returns "0.0" when there are no turns', () => {
    expect(perVisitAverageDisplay([])).toBe("0.0");
  });

  it("returns the per-visit average to one decimal place", () => {
    expect(
      perVisitAverageDisplay([{ totalScore: 60 }, { totalScore: 45 }]),
    ).toBe("52.5");
  });
});

describe("threeDartAverageDisplay", () => {
  it('returns "0.0" when there are no darts', () => {
    expect(threeDartAverageDisplay([], 3)).toBe("0.0");
  });

  it("matches per-visit average under turn×max dart counting", () => {
    const turns = [{ totalScore: 60 }, { totalScore: 45 }];
    expect(threeDartAverageDisplay(turns, 3)).toBe("52.5");
    expect(threeDartAverageDisplay(turns, 3)).toBe(
      perVisitAverageDisplay(turns),
    );
  });

  it("divides by the darts actually thrown when a visit resolves early", () => {
    const turns = [
      { totalScore: 60, completedAt: "t", darts: [{}, {}, {}] },
      { totalScore: 40, completedAt: "t", darts: [{}] },
    ];
    expect(threeDartAverageDisplay(turns, 3)).toBe("75.0");
  });
});

/**
 * Board sessions leave the visit being thrown open until its third dart. Every
 * completed-visit statistic must exclude it: an open turn carries a running
 * total, not a result, so folding it in reports the middle of a visit as the
 * end of one. Quick-score turns are stamped complete when written, so none of
 * this changes their behaviour — pinned below.
 */
describe("open visits are excluded from completed-visit statistics", () => {
  const complete = (totalScore: number) => ({
    totalScore,
    completedAt: "2026-08-09T00:00:00.000Z",
    darts: [{}, {}, {}],
  });
  const openWith = (totalScore: number, dartCount: number) => ({
    totalScore,
    completedAt: null,
    darts: Array.from({ length: dartCount }, () => ({})),
  });

  it("previousScoreDisplay reports the last COMPLETED visit, not the open one's running total", () => {
    expect(previousScoreDisplay([complete(45), openWith(60, 1)])).toBe("45");
  });

  it('previousScoreDisplay is "—" when only an open visit exists', () => {
    expect(previousScoreDisplay([openWith(60, 1)])).toBe("—");
  });

  it("threeDartAverageDisplay ignores the open visit rather than averaging a third of it", () => {
    expect(threeDartAverageDisplay([complete(60), openWith(60, 1)], 3)).toBe(
      "60.0",
    );
  });

  it('threeDartAverageDisplay is "0.0" when only an open visit exists', () => {
    expect(threeDartAverageDisplay([openWith(180, 3)], 3)).toBe("0.0");
  });

  it("perVisitAverageDisplay ignores the open visit", () => {
    expect(perVisitAverageDisplay([complete(60), openWith(20, 1)])).toBe(
      "60.0",
    );
  });

  it("leaves a quick-score session unchanged — no turn is ever open", () => {
    const quickScore = [complete(60), complete(45), complete(81)];
    expect(previousScoreDisplay(quickScore)).toBe("81");
    expect(perVisitAverageDisplay(quickScore)).toBe("62.0");
    expect(threeDartAverageDisplay(quickScore, 3)).toBe("62.0");
    expect(dartsThrownCount(quickScore, 3)).toBe(9);
  });
});

describe("accuracyDisplay", () => {
  it('returns "0.00%" when no darts have been thrown', () => {
    expect(accuracyDisplay(0, 0)).toBe("0.00%");
  });

  it("formats an exact percentage to 2 decimal places", () => {
    expect(accuracyDisplay(1, 2)).toBe("50.00%");
  });

  it("formats a repeating-decimal percentage to 2 decimal places, not rounded to a whole number", () => {
    expect(accuracyDisplay(1, 3)).toBe("33.33%");
  });

  it("formats 100% with 2 decimal places", () => {
    expect(accuracyDisplay(63, 63)).toBe("100.00%");
  });
});

describe("firstNineAverageDisplay", () => {
  it('returns "0.0" when there are no completed visits', () => {
    expect(firstNineAverageDisplay([])).toBe("0.0");
  });

  it("averages a single completed visit", () => {
    expect(firstNineAverageDisplay([done(60)])).toBe("60.0");
  });

  it("averages exactly the first 3 completed visits, ignoring later ones", () => {
    const turns = [done(60), done(45), done(30), done(180)];
    expect(firstNineAverageDisplay(turns)).toBe("45.0");
  });

  it("averages over fewer than 3 visits when only 2 have completed", () => {
    expect(firstNineAverageDisplay([done(60), done(30)])).toBe("45.0");
  });

  it("ignores an open visit at the end", () => {
    const turns = [
      done(60),
      done(45),
      { totalScore: 20, completedAt: null, darts: [{}] },
    ];
    expect(firstNineAverageDisplay(turns)).toBe("52.5");
  });
});

describe("highestVisitScore", () => {
  it("returns 0 when there are no completed visits", () => {
    expect(highestVisitScore([])).toBe(0);
  });

  it("returns the single completed visit's score", () => {
    expect(highestVisitScore([done(60)])).toBe(60);
  });

  it("returns the max across several completed visits, not the last one", () => {
    expect(highestVisitScore([done(60), done(180), done(45)])).toBe(180);
  });

  it("ignores an open visit's running total", () => {
    const turns = [
      done(60),
      { totalScore: 180, completedAt: null, darts: [{}] },
    ];
    expect(highestVisitScore(turns)).toBe(60);
  });
});

describe("completedVisitsTotal", () => {
  it("sums only completed visits, excluding an open one", () => {
    const turns = [
      done(60),
      done(45),
      { totalScore: 999, completedAt: null, darts: [{}] },
    ];
    expect(completedVisitsTotal(turns)).toBe(105);
  });

  it("returns 0 for an empty turn list", () => {
    expect(completedVisitsTotal([])).toBe(0);
  });
});

describe("visitScoreBandCounts", () => {
  it("returns all-zero counts for no completed visits", () => {
    expect(visitScoreBandCounts([])).toEqual({
      sixtyPlus: 0,
      hundredPlus: 0,
      oneTwentyPlus: 0,
      oneFortyPlus: 0,
      oneEighties: 0,
    });
  });

  it("does not count a visit below 60 in any band", () => {
    expect(visitScoreBandCounts([done(59)])).toEqual({
      sixtyPlus: 0,
      hundredPlus: 0,
      oneTwentyPlus: 0,
      oneFortyPlus: 0,
      oneEighties: 0,
    });
  });

  it("counts a 60-99 visit as sixtyPlus only", () => {
    expect(visitScoreBandCounts([done(65)])).toEqual({
      sixtyPlus: 1,
      hundredPlus: 0,
      oneTwentyPlus: 0,
      oneFortyPlus: 0,
      oneEighties: 0,
    });
  });

  it("counts a visit in exactly its own band, not any lower one — the exclusive-band case (D238)", () => {
    expect(visitScoreBandCounts([done(125)])).toEqual({
      sixtyPlus: 0,
      hundredPlus: 0,
      oneTwentyPlus: 1,
      oneFortyPlus: 0,
      oneEighties: 0,
    });
  });

  it("a 100+ visit does not also increment sixtyPlus — the exclusive-band case extended", () => {
    expect(visitScoreBandCounts([done(105)])).toEqual({
      sixtyPlus: 0,
      hundredPlus: 1,
      oneTwentyPlus: 0,
      oneFortyPlus: 0,
      oneEighties: 0,
    });
  });

  it("tallies one visit into each of the four bands independently", () => {
    const turns = [done(105), done(125), done(145), done(180)];
    expect(visitScoreBandCounts(turns)).toEqual({
      sixtyPlus: 0,
      hundredPlus: 1,
      oneTwentyPlus: 1,
      oneFortyPlus: 1,
      oneEighties: 1,
    });
  });

  it("a 180 counts only as oneEighties, not also the lower three bands", () => {
    expect(visitScoreBandCounts([done(180)])).toEqual({
      sixtyPlus: 0,
      hundredPlus: 0,
      oneTwentyPlus: 0,
      oneFortyPlus: 0,
      oneEighties: 1,
    });
  });

  it("a total above 180 still counts as oneEighties — the function's own 'highest threshold' contract, exercised directly since the engine cannot produce one today", () => {
    expect(visitScoreBandCounts([done(200)])).toEqual({
      sixtyPlus: 0,
      hundredPlus: 0,
      oneTwentyPlus: 0,
      oneFortyPlus: 0,
      oneEighties: 1,
    });
  });

  it("ignores an open visit even if its running total would clear a band", () => {
    const turns = [{ totalScore: 180, completedAt: null, darts: [{}] }];
    expect(visitScoreBandCounts(turns)).toEqual({
      sixtyPlus: 0,
      hundredPlus: 0,
      oneTwentyPlus: 0,
      oneFortyPlus: 0,
      oneEighties: 0,
    });
  });
});

describe("checkoutPercentageDisplay", () => {
  it("dashes when no dart was ever thrown at a double", () => {
    expect(checkoutPercentageDisplay(0, 0)).toBe("—");
  });

  it("formats a real rate to two decimals", () => {
    expect(checkoutPercentageDisplay(1, 4)).toBe("25.00%");
  });

  it("reports a genuine zero as zero, not a dash", () => {
    expect(checkoutPercentageDisplay(0, 3)).toBe("0.00%");
  });
});

describe("dartsLeftForSeat", () => {
  const OPEN = {
    totalScore: 0,
    completedAt: null,
    participantRef: "p1",
    darts: [{}, {}],
  };

  it("returns the full budget when there are no turns at all", () => {
    expect(dartsLeftForSeat([], "p1", 3)).toBe(3);
  });

  it("returns the full budget when the trailing visit is already closed", () => {
    expect(
      dartsLeftForSeat(
        [
          {
            totalScore: 60,
            completedAt: "2026-09-19T10:00:00.000Z",
            participantRef: "p1",
            darts: [{}, {}, {}],
          },
        ],
        "p1",
        3,
      ),
    ).toBe(3);
  });

  it("returns the full budget when the open visit belongs to another seat", () => {
    expect(dartsLeftForSeat([OPEN], "p2", 3)).toBe(3);
  });

  it("subtracts the open visit's own darts for the seat throwing it", () => {
    expect(dartsLeftForSeat([OPEN], "p1", 3)).toBe(1);
  });

  it("honours a non-default visit budget", () => {
    expect(dartsLeftForSeat([OPEN], "p1", 6)).toBe(4);
  });
});

describe("tallyScoreBands", () => {
  const bands = [
    { min: 10, key: "low" },
    { min: 20, key: "high" },
  ] as const;

  it("starts every band at 0, in the bands' order", () => {
    const counts = tallyScoreBands([], bands);
    expect(counts).toEqual({ low: 0, high: 0 });
    expect(Object.keys(counts)).toEqual(["low", "high"]);
  });

  it("counts each score in only the highest band it meets", () => {
    expect(tallyScoreBands([9, 10, 19, 20, 99], bands)).toEqual({
      low: 2,
      high: 2,
    });
  });

  it("reads any iterable of scores", () => {
    expect(tallyScoreBands(new Set([15, 25]), bands)).toEqual({
      low: 1,
      high: 1,
    });
  });
});

describe("visitScoreBandCounts key order and bounds", () => {
  it("keys the bands lowest first and counts each threshold in its own band", () => {
    const counts = visitScoreBandCounts(
      [60, 99, 100, 119, 120, 139, 140, 179, 180].map((totalScore) => ({
        totalScore,
        completedAt: "2026-01-01T00:00:00.000Z",
      })),
    );
    expect(Object.keys(counts)).toEqual([
      "sixtyPlus",
      "hundredPlus",
      "oneTwentyPlus",
      "oneFortyPlus",
      "oneEighties",
    ]);
    expect(counts).toEqual({
      sixtyPlus: 2,
      hundredPlus: 2,
      oneTwentyPlus: 2,
      oneFortyPlus: 2,
      oneEighties: 1,
    });
  });
});

describe("dartsPerSuccessDisplay", () => {
  it("averages to one decimal, and is a dash without a success", () => {
    expect(dartsPerSuccessDisplay(13, 2)).toBe("6.5");
    expect(dartsPerSuccessDisplay(0, 0)).toBe("—");
  });
});

describe("marksPerVisitDisplay", () => {
  it("scales marks to three darts, one decimal, and is a dash before a dart", () => {
    expect(marksPerVisitDisplay(6, 5)).toBe("3.6");
    expect(marksPerVisitDisplay(0, 3)).toBe("0.0");
    expect(marksPerVisitDisplay(0, 0)).toBe("—");
  });
});

describe("wholePercentageDisplay", () => {
  it("rounds to whole percentages, and shows a dash over no attempts", () => {
    expect(wholePercentageDisplay(2, 3)).toBe("67%");
    expect(wholePercentageDisplay(0, 4)).toBe("0%");
    expect(wholePercentageDisplay(0, 0)).toBe("—");
  });
});
