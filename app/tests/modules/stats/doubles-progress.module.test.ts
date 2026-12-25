import { describe, expect, it } from "vitest";
import {
  compareDoubles,
  doublesCounts,
  doublesWindow,
} from "@modules/stats/doubles-progress.module";
import type { DoubleCountRow, DoubleDartRow } from "@modules/types";

/** A dart at D20, `dx`/`dy` millimetres off the centre of the bed (0, -166). */
function dart(dx: number, dy: number, hit = false): DoubleDartRow {
  return {
    intendedTargetNumber: 20,
    hit,
    locationX: dx,
    locationY: -166 + dy,
  };
}

const unlocated: DoubleDartRow = {
  intendedTargetNumber: 20,
  hit: false,
  locationX: null,
  locationY: null,
};

function group(darts: number, dy: number): DoubleDartRow[] {
  return Array.from({ length: darts }, () => dart(0, dy));
}

describe("doublesWindow", () => {
  it("measures from the centre of the double", () => {
    expect(doublesWindow([dart(0, 0, true)])).toEqual({
      darts: 1,
      hits: 1,
      medianMm: 0,
      driftX: 0,
      driftY: 0,
    });
  });

  it("reads right and low as positive drift", () => {
    expect(doublesWindow([dart(4, 0)]).driftX).toBeCloseTo(4);
    expect(doublesWindow([dart(0, 4)]).driftY).toBeCloseTo(4);
  });

  it("averages the two middle values of an even count", () => {
    const window = doublesWindow([dart(0, 2), dart(0, 6), dart(0, 90)]);
    expect(window.medianMm).toBeCloseTo(6);
    expect(doublesWindow([dart(0, 2), dart(0, 6)]).medianMm).toBeCloseTo(4);
  });

  it("counts a dart without a landing point but measures nothing for it", () => {
    const window = doublesWindow([unlocated, dart(0, 8)]);
    expect(window.darts).toBe(2);
    expect(window.medianMm).toBeCloseTo(8);
  });

  it("has no distance or drift without a located dart", () => {
    expect(doublesWindow([unlocated])).toEqual({
      darts: 1,
      hits: 0,
      medianMm: null,
      driftX: null,
      driftY: null,
    });
  });
});

describe("compareDoubles", () => {
  it("has no earlier group below 600 darts", () => {
    const result = compareDoubles(group(599, 10));
    expect(result.latest.darts).toBe(599);
    expect(result.previous).toBeNull();
    expect(result.verdict).toBeNull();
  });

  it("splits 600 darts, newest first, into two groups of 300", () => {
    const result = compareDoubles([...group(300, 10), ...group(300, 20)]);
    expect(result.latest).toMatchObject({ darts: 300, medianMm: 10 });
    expect(result.previous).toMatchObject({ darts: 300, medianMm: 20 });
  });

  it.each([
    [20, 23.5, "BETTER"],
    [20, 23.25, "SAME"],
    [23.5, 20, "WORSE"],
    [23.25, 20, "SAME"],
  ])("reads %d mm after %d mm as %s", (latest, previous, verdict) => {
    expect(
      compareDoubles([...group(300, latest), ...group(300, previous)]).verdict,
    ).toBe(verdict);
  });

  it("has no verdict when a group has no landing points", () => {
    const blind = Array.from({ length: 300 }, () => unlocated);
    expect(compareDoubles([...group(300, 5), ...blind]).verdict).toBeNull();
  });
});

describe("doublesCounts", () => {
  function row(
    intendedTargetNumber: number,
    dartNumber: number,
    outcome: DoubleCountRow["outcome"],
    darts: number,
  ): DoubleCountRow {
    return { intendedTargetNumber, dartNumber, outcome, darts };
  }

  it("sums per double, miss side and dart in the visit", () => {
    expect(
      doublesCounts([
        row(16, 1, "HIT", 2),
        row(16, 2, "INSIDE", 3),
        row(8, 1, "OUTSIDE", 4),
        row(8, 3, "OTHER", 1),
        row(8, 3, "HIT", 5),
      ]),
    ).toEqual({
      darts: 15,
      doubles: [
        { number: 8, darts: 10, hits: 5 },
        { number: 16, darts: 5, hits: 2 },
      ],
      misses: { inside: 3, outside: 4, other: 1 },
      byDart: [
        { dartNumber: 1, darts: 6, hits: 2 },
        { dartNumber: 2, darts: 3, hits: 0 },
        { dartNumber: 3, darts: 6, hits: 5 },
      ],
    });
  });

  it("is all zeros without darts", () => {
    expect(doublesCounts([])).toEqual({
      darts: 0,
      doubles: [],
      misses: { inside: 0, outside: 0, other: 0 },
      byDart: [1, 2, 3].map((dartNumber) => ({
        dartNumber,
        darts: 0,
        hits: 0,
      })),
    });
  });
});
