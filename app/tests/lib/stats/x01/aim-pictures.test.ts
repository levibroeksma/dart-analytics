import { describe, expect, it } from "vitest";
import {
  emptyShares,
  driftMarks,
  pictureBars,
  ringDash,
  trebleShares,
} from "@lib/stats/x01/aim-pictures";

describe("emptyShares", () => {
  it("lists every segment of the split at zero, treble first", () => {
    expect(emptyShares().map((share) => [share.label, share.percent])).toEqual([
      ["Treble", 0],
      ["Single", 0],
      ["Left", 0],
      ["Right", 0],
      ["Other", 0],
    ]);
  });
});

describe("trebleShares", () => {
  it("lists the T20 split in percent, treble first", () => {
    expect(
      trebleShares({
        aim: "TREBLE:20",
        darts: 100,
        treble: 0.1,
        single: 0.5,
        left: 0.2,
        right: 0.15,
        other: 0.05,
      }),
    ).toEqual([
      { key: "treble", label: "Treble", percent: 10 },
      { key: "single", label: "Single", percent: 50 },
      { key: "left", label: "Left", percent: 20 },
      { key: "right", label: "Right", percent: 15 },
      { key: "other", label: "Other", percent: 5 },
    ]);
  });

  it("is empty when the row has too few darts to split", () => {
    expect(
      trebleShares({
        aim: "TREBLE:20",
        darts: 3,
        treble: null,
        single: null,
        left: null,
        right: null,
        other: null,
      }),
    ).toEqual([]);
    expect(trebleShares(undefined)).toEqual([]);
  });
});

describe("driftMarks", () => {
  const row = { dart: 1 as const, n: 40, meanDx: 4, meanDy: -2, spread: 20 };

  it("places the mean right and up for +x and -y on a 20 mm minimum scale", () => {
    const marks = driftMarks(row, 120)!;
    expect(marks.reach).toBe(30);
    expect(marks.x).toBeCloseTo(60 + 4 * (57 / 30));
    expect(marks.y).toBeCloseTo(60 - 2 * (57 / 30));
    expect(marks.r).toBeCloseTo(20 * (57 / 30));
  });

  it("grows the scale in 10 mm steps so a wide spread stays inside the target", () => {
    const marks = driftMarks(
      { ...row, meanDx: -8.5, meanDy: -7.5, spread: 45 },
      120,
    )!;
    expect(marks.reach).toBe(60);
    expect(
      Math.hypot(marks.x - 60, marks.y - 60) + marks.r,
    ).toBeLessThanOrEqual(57);
  });

  it("draws a ring every 10 mm inside the reach, as one path", () => {
    const radii = [
      ...driftMarks(row, 120)!.rings.matchAll(/^M[\d.]+|M[\d.]+/g),
    ].map((m) => 60 - Number(m[0].slice(1)));
    expect(radii).toEqual([19, 38]);
  });

  it("draws the spread as four arcs and a short open cross at the mean", () => {
    const marks = driftMarks(row, 120)!;
    expect(marks.arcs.match(/ A/g)).toHaveLength(4);
    const strokes = [
      ...marks.cross.matchAll(/M([\d.]+) ([\d.]+) L([\d.]+) ([\d.]+)/g),
    ].map((m) => m.slice(1).map(Number));
    expect(strokes).toHaveLength(4);
    const [x1, y1, x2] = strokes[0]!;
    expect(y1).toBeCloseTo(marks.y);
    expect(x1).toBeGreaterThan(marks.x);
    expect(x2).toBeLessThan(marks.x + marks.r);
  });

  it("is null without a mean", () => {
    expect(driftMarks({ ...row, meanDx: null }, 120)).toBeNull();
    expect(driftMarks(undefined, 120)).toBeNull();
  });
});

describe("pictureBars", () => {
  it("scales bars to the tallest value and marks it", () => {
    expect(
      pictureBars(
        [
          { label: "D20", value: 0.2 },
          { label: "D16", value: 0.1 },
          { label: "D8", value: null },
        ],
        40,
      ),
    ).toEqual([
      { label: "20", height: 40, on: true },
      { label: "16", height: 20, on: false },
      { label: "8", height: 0, on: false },
    ]);
  });

  it("draws no bars when nothing has a value", () => {
    expect(pictureBars([{ label: "D20", value: 0 }], 40)).toEqual([]);
  });
});

describe("ringDash", () => {
  it("is the rate as a dash on a 100-long ring", () => {
    expect(ringDash(0.624)).toBe("62.4 100");
  });
  it("is an empty dash for null", () => {
    expect(ringDash(null)).toBe("0 100");
  });
});
