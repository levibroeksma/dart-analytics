import { describe, expect, it } from "vitest";
import {
  dartTargetsNote,
  fullVisits,
  landedTrebles,
  randomTargetsFigures,
  switchingDrift,
  switchingHero,
} from "@lib/stats/skills/switching-view";
import { DOUBLE, NO_AIM, SEGMENT, SWITCHING } from "./switching-fixture";

describe("switchingHero", () => {
  it("judges a segment on its sideways distance", () => {
    expect(switchingHero(SEGMENT, "segment")).toMatchObject({
      total: "959 darts",
      rate: "54.3%",
      verdict: "Same",
      comparison: {
        distanceLabel: "Sideways",
        distance: "15.5 mm",
        change: "0.5 mm closer",
        sentence:
          "Judged on distance to the middle of the segment. It counts as better from 3.5 mm closer.",
      },
    });
  });

  it("asks for more darts at the aim itself", () => {
    const { rate, untilComparison } = switchingHero(NO_AIM, "treble");
    expect(rate).toBe("–");
    expect(untilComparison!.sentence).toContain(
      "600 more routine darts at trebles",
    );
  });
});

describe("landedTrebles", () => {
  it("shows for segment hits only", () => {
    expect(landedTrebles(SEGMENT, "segment")).toEqual({
      count: "19",
      detail: "of 163 hits",
    });
    expect(landedTrebles(DOUBLE, "double")).toBeNull();
    expect(landedTrebles(NO_AIM, "segment")).toBeNull();
  });
});

describe("dartTargetsNote", () => {
  it("names three different targets, the bull included", () => {
    expect(dartTargetsNote(SEGMENT, "segment")).toBe(
      "Dart 1 was nearly always at the 20, dart 2 at the 19 and dart 3 at the 18.",
    );
    const [first, second, third] = SEGMENT.byDart;
    const byDart = [first!, second!, { ...third!, target: 25 }];
    expect(dartTargetsNote({ ...SEGMENT, byDart }, "segment")).toContain(
      "dart 3 at the bull.",
    );
  });

  it("says nothing when a dart has no fixed target or two share one", () => {
    const [first, second, third] = SEGMENT.byDart;
    for (const target of [null, 20]) {
      const byDart = [first!, second!, { ...third!, target }];
      expect(dartTargetsNote({ ...SEGMENT, byDart }, "segment")).toBeNull();
    }
    expect(dartTargetsNote(SEGMENT, "double")).toBeNull();
  });
});

describe("switchingDrift", () => {
  it("lists segments by darts, with the neighbour they drift to", () => {
    const rows = switchingDrift(SEGMENT, "segment");
    expect(rows.map(({ name, rate, text }) => [name, rate, text])).toEqual([
      ["20", "54.7%", "3 mm to the 5"],
      ["19", "50.3%", "in the middle"],
      ["18", "52.2%", "3 mm to the 4"],
    ]);
    expect(rows[0]!.track!.marker).toBeCloseTo(44.5);
    expect(rows[1]!.track).toMatchObject({
      left: "7: 70 misses",
      right: "3: 1 miss",
    });
    expect(rows[0]!.point).toBeNull();
  });

  it("lists doubles by hit rate, the point kept inside its circle", () => {
    const rows = switchingDrift(DOUBLE, "double");
    expect(rows.map(({ name, detail, text }) => [name, detail, text])).toEqual([
      ["D8", "15 of 80", "3 mm left, 3 mm high"],
      ["D5", "5 of 82", "5 mm right, 40 mm low"],
      ["D3", "4 of 70", "4 mm left"],
      ["D9", "0 of 4", "–"],
    ]);
    expect(rows[1]!.point).toEqual({ x: 5, y: 13 });
    expect(rows[3]!.point).toBeNull();
  });

  it("names the bull", () => {
    const beds = [
      { number: 25, darts: 3, hits: 1, drift: { x: 0, y: 6 }, sides: null },
    ];
    expect(switchingDrift({ ...SEGMENT, beds }, "segment")[0]).toMatchObject({
      name: "Bull",
      text: "6 mm low",
      track: null,
    });
  });
});

describe("fullVisits", () => {
  it("reads from three hits down to none", () => {
    const view = fullVisits(SEGMENT)!;
    expect([view.rate, view.detail]).toEqual(["14.6%", "46 of 316 visits"]);
    expect(view.rows.map(({ name, visits }) => [name, visits])).toEqual([
      ["3 hits", 46],
      ["2 hits", 130],
      ["1 hit", 98],
      ["0 hits", 42],
    ]);
    expect(fullVisits(NO_AIM)).toBeNull();
  });
});

describe("randomTargetsFigures", () => {
  it("is empty before the first dart", () => {
    expect(randomTargetsFigures(SWITCHING.randomTargets)).toEqual([]);
  });

  it("shows singles, the bull and full visits", () => {
    const figures = randomTargetsFigures({
      single: { darts: 129, hits: 53 },
      bull: { darts: 0, hits: 0 },
      visits: 129,
      fullVisits: 1,
    });
    expect(figures.map(({ rate, detail }) => [rate, detail])).toEqual([
      ["41.1%", "53 of 129"],
      ["–", "0 of 0"],
      ["0.8%", "1 of 129"],
    ]);
  });
});
