import { describe, expect, it, vi } from "vitest";
import { driftMarks } from "@lib/stats/x01/aim-pictures";

vi.mock("@lib/stats/load-game-section", () => ({
  loadGameSection: vi.fn().mockResolvedValue({
    buckets: [
      {
        start: "a",
        end: "b",
        closed: true,
        sampleSize: 1,
        metrics: {
          "FINISH|DOUBLE:16|1|SOLE": {
            n: 40,
            sumDx: -160,
            sumDy: 80,
            sumDxDx: 1000,
            sumDyDy: 400,
            sumDxDy: 0,
          },
        },
      },
    ],
  }),
}));

const { driftCardSection } =
  await import("@lib/stats/sections/drift-card.data");
const { x01QualityStore } = await import("@stores/x01-quality.store");

describe("driftCardSection", () => {
  it("exposes headline, caption and overlay lines over the loaded rows", async () => {
    const s = Object.assign(driftCardSection(), {
      $data: { rangeKey: "30d", game: "501_V1", variation: 501 },
      $watch: () => {},
      $store: { x01Quality: x01QualityStore() },
    });
    await s.load();
    expect(s.headline).toBe("4 mm left, 2 mm low");
    expect(s.caption).toBe("1st dart drift, 40 darts");
    expect(s.table[0]).toEqual({
      label: "Dart 1",
      count: 40,
      cells: ["-4.0 mm", "2.0 mm", "3.9 mm"],
    });
    expect(s.table[1].cells).toEqual(["—", "—", "—"]);
    expect(s.table.at(-1)?.label).toBe("FINISH · dart 1");
  });

  it("lists the per-dart lines before the per-basis lines", async () => {
    const s = Object.assign(driftCardSection(), {
      $data: { rangeKey: "30d", game: "501_V1", variation: 501 },
      $watch: () => {},
      $store: { x01Quality: x01QualityStore() },
    });
    await s.load();
    expect(s.table.map((line) => line.label)).toEqual([
      "Dart 1",
      "Dart 2",
      "Dart 3",
      "FINISH · dart 1",
    ]);
  });

  it("places the 1st-dart mean for the picture", async () => {
    const s = Object.assign(driftCardSection(), {
      $data: { rangeKey: "30d", game: "501_V1", variation: 501 },
      $watch: () => {},
      $store: { x01Quality: x01QualityStore() },
    });
    await s.load();
    expect(s.picture).toEqual(driftMarks(s.card.byDart[0], 120));
    expect(s.picture?.x).toBeLessThan(60);
    expect(s.picture?.y).toBeGreaterThan(60);
  });

  it("opens to per-dart rows grouped by basis", async () => {
    const s = Object.assign(driftCardSection(), {
      $data: { rangeKey: "30d", game: "501_V1", variation: 501 },
      $watch: () => {},
      $store: { x01Quality: x01QualityStore() },
    });
    await s.load();
    expect(s.openRows[0]).toMatchObject({
      group: "All targets",
      label: "Dart 1",
      value: null,
      cells: [
        { label: "Across", value: "-4.0 mm" },
        { label: "Down", value: "2.0 mm" },
        { label: "Spread", value: "3.9 mm" },
      ],
    });
    expect(s.openRows.at(-1)).toMatchObject({ label: "Dart 1" });
    expect(s.openRows.find((row) => row.group === "Finish")?.label).toBe(
      "Dart 1",
    );
  });
});
