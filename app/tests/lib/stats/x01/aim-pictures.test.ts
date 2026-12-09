import { describe, expect, it } from "vitest";
import {
  driftMarks,
  pictureBars,
  ringDash,
  trebleShares,
} from "@lib/stats/x01/aim-pictures";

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

  it("places the mean dart off the centre, right and up for +x and -y", () => {
    expect(driftMarks(row, 100)).toEqual({ x: 55, y: 47.5, r: 25 });
  });

  it("keeps a wide spread inside the picture", () => {
    expect(driftMarks({ ...row, spread: 200 }, 100)?.r).toBe(48);
  });

  it("is null without a mean", () => {
    expect(driftMarks({ ...row, meanDx: null }, 100)).toBeNull();
    expect(driftMarks(undefined, 100)).toBeNull();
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
