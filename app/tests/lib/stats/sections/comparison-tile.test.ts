import { describe, expect, it } from "vitest";
import {
  compareMeasures,
  meanTile,
  ratioTile,
  withTone,
  averageTile,
} from "@lib/stats/sections/comparison-tile";

const r = (part: number, whole: number) => ({ part, whole });

describe("ratioTile", () => {
  it("shows the empty text with no whole", () => {
    expect(
      ratioTile("T", { current: r(0, 0), previous: null }, "No goes yet"),
    ).toEqual({ title: "T", value: "—", detail: "No goes yet" });
  });

  it("says no earlier period without a previous", () => {
    expect(
      ratioTile("T", { current: r(15, 30), previous: null }, "x").detail,
    ).toBe("No earlier period");
  });

  it("gives the change once both periods reach the floor", () => {
    const tile = ratioTile(
      "T",
      { current: r(15, 30), previous: { part: 12, whole: 30 } },
      "x",
      "Left ",
    );
    expect(tile.value).toBe("Left 50.0%");
    expect(tile.detail).toBe("+10.0 pp vs previous period");
  });

  it("withholds the change below the floor", () => {
    expect(
      ratioTile("T", { current: r(15, 30), previous: r(1, 5) }, "x").detail,
    ).toBe("No comparison yet");
  });
});

describe("meanTile", () => {
  const ratio = (part: number, whole: number) => ({ part, whole });

  it("shows the mean to the given decimals and its signed change", () => {
    expect(
      meanTile(
        "Marks per round",
        { current: ratio(252, 100), previous: ratio(240, 100) },
        "No darts yet",
        2,
      ),
    ).toEqual({
      title: "Marks per round",
      value: "2.52",
      detail: "+0.12 vs previous period",
    });
  });

  it("signs a fall and marks no change with ±", () => {
    expect(
      meanTile("D", { current: ratio(90, 30), previous: ratio(120, 30) }, "", 1)
        .detail,
    ).toBe("-1.0 vs previous period");
    expect(
      meanTile("D", { current: ratio(60, 30), previous: ratio(60, 30) }, "", 1)
        .detail,
    ).toBe("±0.0 vs previous period");
  });

  it("shares ratioTile's floor and earlier-period rules", () => {
    expect(
      meanTile("D", { current: ratio(60, 29), previous: ratio(60, 30) }, "", 1)
        .detail,
    ).toBe("No comparison yet");
    expect(
      meanTile("D", { current: ratio(60, 30), previous: null }, "", 1).detail,
    ).toBe("No earlier period");
  });

  it("shows the empty text with no whole", () => {
    expect(
      meanTile(
        "D",
        { current: ratio(0, 0), previous: null },
        "No darts yet",
        1,
      ),
    ).toEqual({ title: "D", value: "—", detail: "No darts yet" });
  });
});

describe("compareMeasures", () => {
  const measures = {
    hits: (m: { a: number; b: number }) => ({ part: m.a, whole: m.b }),
  };

  it("reads each measure off both periods", () => {
    expect(compareMeasures(measures, { a: 1, b: 2 }, { a: 3, b: 4 })).toEqual({
      hits: { current: { part: 1, whole: 2 }, previous: { part: 3, whole: 4 } },
    });
  });

  it("gives every previous null with no preceding period", () => {
    expect(
      compareMeasures(measures, { a: 1, b: 2 }, null).hits.previous,
    ).toBeNull();
  });
});

describe("withTone", () => {
  const tile = (detail: string) => ({ title: "T", value: "1", detail });

  it("colours a rise good when higher is better, with an up arrow", () => {
    expect(withTone(tile("+0.12 vs previous period"), "higher")).toEqual({
      title: "T",
      value: "1",
      detail: "+0.12 vs previous period",
      tone: "good",
      change: "▲ 0.12",
    });
  });

  it("colours a fall good when lower is better, with a down arrow", () => {
    const toned = withTone(tile("-2.3 pp vs previous period"), "lower");
    expect(toned.tone).toBe("good");
    expect(toned.change).toBe("▼ 2.3 pp");
  });

  it("colours a fall bad when higher is better", () => {
    expect(withTone(tile("-0.01 vs previous period"), "higher").tone).toBe(
      "bad",
    );
  });

  it("is neutral for a change that rounds to zero, shown as ±", () => {
    const toned = withTone(tile("-0.0 pp vs previous period"), "higher");
    expect([toned.tone, toned.change]).toEqual(["neutral", "±0.0 pp"]);
  });

  it("is neutral without a change and keeps no arrow", () => {
    expect(withTone(tile("±0.0 vs previous period"), "higher")).toMatchObject({
      tone: "neutral",
      change: "±0.0",
    });
    expect(withTone(tile("No comparison yet"), "lower")).toMatchObject({
      tone: "neutral",
      change: null,
    });
  });
});

describe("averageTile", () => {
  it("shows the average to one decimal with its percent change coloured by direction", () => {
    expect(averageTile("Avg", 52.34, -6.8, true, "lower")).toEqual({
      title: "Avg",
      value: "52.3",
      detail: "-6.8% vs previous period",
      tone: "good",
      change: "▼ 6.8%",
    });
  });

  it("says why there is no change: no earlier period, or no comparison yet", () => {
    expect(averageTile("Avg", null, null, false, "higher").detail).toBe(
      "No earlier period",
    );
    expect(averageTile("Avg", 50, null, true, "higher")).toMatchObject({
      value: "50.0",
      detail: "No comparison yet",
      tone: "neutral",
    });
  });
});
