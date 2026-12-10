import { describe, expect, it } from "vitest";
import { aimOpenRows } from "@lib/stats/x01/aim-open-rows";

describe("aimOpenRows", () => {
  it("puts the value cell on the right with its bar and labels the other cells", () => {
    const rows = aimOpenRows(
      [{ label: "D20", count: 48, cells: ["12", "25.0%", "18/114"] }],
      ["Split away", "Split rate", "Hits/attempts"],
      { value: 1 },
    );
    expect(rows).toEqual([
      {
        group: null,
        label: "D20",
        count: 48,
        value: "25.0%",
        bar: 25,
        shares: [],
        cells: [
          { label: "Split away", value: "12" },
          { label: "Hits/attempts", value: "18/114" },
        ],
        sectors: [],
      },
    ]);
  });

  it("draws no bar for a missing rate and no value without a value cell", () => {
    const [missing] = aimOpenRows(
      [{ label: "T19", count: 0, cells: ["—", "—"] }],
      ["Treble", "Single"],
      { value: 0 },
    );
    expect(missing?.bar).toBeNull();
    const [plain] = aimOpenRows(
      [{ label: "Dart 1", count: 40, cells: ["-4.0 mm", "2.0 mm"] }],
      ["Across", "Down"],
      { value: null },
    );
    expect(plain?.value).toBeNull();
    expect(plain?.bar).toBeNull();
    expect(plain?.cells.map((cell) => cell.label)).toEqual(["Across", "Down"]);
  });

  it("turns a miss-sector cell into a strip of bars, the most-missed one on", () => {
    const [row] = aimOpenRows(
      [{ label: "D2", count: 118, cells: ["22.0%", "52/2/38", "2 8 4 0"] }],
      ["Hit", "Misses in/within/out", "Miss sectors 0-7"],
      { value: 0, sectors: 2 },
    );
    expect(row?.cells).toEqual([
      { label: "Misses in/within/out", value: "52/2/38" },
    ]);
    expect(row?.sectors.map((bar) => bar.height)).toEqual([4, 16, 8, 0]);
    expect(row?.sectors.map((bar) => bar.on)).toEqual([
      false,
      true,
      false,
      false,
    ]);
  });

  it("splits `basis · rest` labels into groups, heading only the first row of each", () => {
    const rows = aimOpenRows(
      [
        { label: "Dart 1", count: 40, cells: [] },
        { label: "Dart 2", count: 40, cells: [] },
        { label: "LARGE_TARGET · dart 1", count: 30, cells: [] },
        { label: "LARGE_TARGET · dart 2", count: 30, cells: [] },
      ],
      [],
      { value: null, group: "All targets" },
    );
    expect(rows.map((row) => [row.group, row.label])).toEqual([
      ["All targets", "Dart 1"],
      [null, "Dart 2"],
      ["Large target", "Dart 1"],
      [null, "Dart 2"],
    ]);
  });

  it("writes upper-case basis labels in sentence case when not grouping", () => {
    const [row] = aimOpenRows(
      [{ label: "SETUP · SINGLE", count: 420, cells: ["80.0%", "336/420"] }],
      ["Hit", "Hits/attempts"],
      { value: 0 },
    );
    expect(row?.label).toBe("Setup · single");
  });

  it("carries each row's share split", () => {
    const share = { key: "treble", label: "Treble", percent: 20 };
    const [row] = aimOpenRows(
      [{ label: "T20", count: 40, cells: ["20.0%"] }],
      ["Treble"],
      { value: 0, shares: [[share]] },
    );
    expect(row?.shares).toEqual([share]);
  });
});
