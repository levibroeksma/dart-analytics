import { describe, expect, it } from "vitest";
import { compareGroups, median } from "@modules/stats/skill-progress.module";

const windowOf = (rows: readonly number[]) => ({
  darts: rows.length,
  hits: 0,
  medianMm: median(rows),
});

const group = (value: number) => Array.from({ length: 300 }, () => value);

describe("median", () => {
  it.each([
    [[], null],
    [[7], 7],
    [[9, 1, 5], 5],
    [[1, 9, 5, 3], 4],
  ])("of %j is %s", (values, expected) => {
    expect(median(values)).toBe(expected);
  });
});

describe("compareGroups", () => {
  it("has one group and no verdict one dart short of two groups", () => {
    const result = compareGroups(
      [...group(10), ...group(20)].slice(1),
      windowOf,
    );
    expect(result).toMatchObject({
      latest: { darts: 599 },
      previous: null,
      verdict: null,
    });
  });

  it.each([
    [10, 13.5, "BETTER"],
    [10, 13.4, "SAME"],
    [13.4, 10, "SAME"],
    [13.5, 10, "WORSE"],
  ])("latest %s mm against %s mm is %s", (latest, previous, verdict) => {
    const rows = [...group(latest), ...group(previous), ...group(99)];
    expect(compareGroups(rows, windowOf)).toEqual({
      latest: { darts: 300, hits: 0, medianMm: latest },
      previous: { darts: 300, hits: 0, medianMm: previous },
      verdict,
    });
  });
});
