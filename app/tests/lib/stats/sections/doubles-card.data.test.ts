import { describe, expect, it, vi } from "vitest";
import { aimOpenRows } from "@lib/stats/x01/aim-open-rows";
import { pictureBars } from "@lib/stats/x01/aim-pictures";
import { loadedAimCard, oneBucket } from "../../../support/aim-card-scope";

vi.mock("@lib/stats/load-game-section", () => ({
  loadGameSection: vi.fn().mockResolvedValue(
    oneBucket({
      "DOUBLE:16|SOLE|HIT": { darts: 20 },
      "DOUBLE:16|SOLE|MISS|INSIDE|0": { darts: 20 },
    }),
  ),
}));

const { doublesCardSection } =
  await import("@lib/stats/sections/doubles-card.data");

describe("doublesCardSection", () => {
  it("exposes headline, caption and overlay lines", async () => {
    const s = await loadedAimCard(doublesCardSection);
    expect(s.headline).toBe("50.0%");
    expect(s.caption).toBe("Doubles, 40 darts");
    expect(s.table[0]).toEqual({
      label: "D16",
      count: 40,
      cells: ["50.0%", "20/0/0", "20 0 0 0 0 0 0 0"],
    });
  });

  it("draws the hit rate per double as bars, the best one marked", async () => {
    const s = await loadedAimCard(doublesCardSection);
    expect(s.picture).toEqual(
      pictureBars(
        s.card.rows.map((row) => ({ label: row.label, value: row.rate })),
        64,
      ),
    );
    expect(s.picture.find((bar) => bar.on)?.label).toBe("16");
  });

  it("opens to rate rows with misses and a miss-sector strip", async () => {
    const s = await loadedAimCard(doublesCardSection);
    expect(s.openRows).toEqual(
      aimOpenRows(
        s.table,
        ["Hit", "Misses in/within/out", "Miss sectors 0-7"],
        {
          value: 0,
          sectors: 2,
        },
      ),
    );
    expect(s.openRows[0]?.bar).toBe(50);
  });
});
