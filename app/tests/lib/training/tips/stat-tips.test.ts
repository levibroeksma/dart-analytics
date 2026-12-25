import { describe, expect, it, vi, beforeEach } from "vitest";
import { loadGameSection } from "@lib/stats/load-game-section";
import { TIP_MAX_CHARS } from "@lib/training/tips/tip-pick";
import { loadStatTips, statTips } from "@lib/training/tips/stat-tips";
import type { StatTipRow } from "@lib/types";

vi.mock("@lib/stats/load-game-section", () => ({ loadGameSection: vi.fn() }));

const NOW = new Date("2026-12-25T12:00:00Z");
const NO_SIDES = { left: 0, right: 0, high: 0, low: 0 };

function row(over: Partial<StatTipRow>): StatTipRow {
  return { label: "D16", darts: 40, hits: 10, sides: NO_SIDES, ...over };
}

function sections(byId: Record<string, unknown>) {
  vi.mocked(loadGameSection).mockImplementation(async (_game, id) => {
    if (!(id in byId)) throw new Error(`unexpected section ${id}`);
    return { buckets: [{ metrics: byId[id] }] } as never;
  });
}

beforeEach(() => {
  vi.mocked(loadGameSection).mockReset();
});

describe("statTips", () => {
  const weak = row({ label: "D16", darts: 40, hits: 3 });
  const strong = row({ label: "D20", darts: 45, hits: 18 });

  it("names the weakest and the best target with their counts", () =>
    expect(statTips([strong, weak], false)).toEqual([
      "D16 is your hardest target lately: 3 hits in 40 darts. Take your time there.",
      "D20 is your best target lately: 18 hits in 45 darts. Throw every dart like that.",
    ]));

  it("turns the best double into a leave in a checkout game", () =>
    expect(statTips([strong, weak], true)).toEqual([
      "D16 is your hardest double lately: 3 hits in 40 darts. Leave another one when you can.",
      "D20 is your best double lately: 18 hits in 45 darts. Leave it when you can.",
    ]));

  it("ignores a target with fewer than 30 darts", () =>
    expect(
      statTips([row({ label: "D1", darts: 29, hits: 0 }), weak, strong], false),
    ).toHaveLength(2));

  it("compares nothing with one measured target or equal rates", () => {
    expect(statTips([weak], false)).toEqual([]);
    expect(statTips([weak, { ...weak, label: "D8" }], false)).toEqual([]);
  });

  it.each([
    ["left", "left", "to the right"],
    ["right", "right", "to the left"],
    ["high", "high", "lower"],
    ["low", "low", "higher"],
  ])("names the side most misses fall on: %s", (side, seen, fix) =>
    expect(
      statTips(
        [row({ sides: { ...NO_SIDES, high: 5, low: 5, [side]: 20 } })],
        false,
      ),
    ).toEqual([`Most of your misses at D16 go ${seen}. Aim a touch ${fix}.`]),
  );

  it("stays silent about the side without a majority or with few misses", () => {
    expect(
      statTips(
        [row({ sides: { left: 10, right: 10, high: 5, low: 0 } })],
        false,
      ),
    ).toEqual([]);
    expect(statTips([row({ sides: { ...NO_SIDES, left: 9 } })], false)).toEqual(
      [],
    );
  });

  it("names the side of the target with the most misses that lean one way", () =>
    expect(
      statTips(
        [
          row({ label: "D16", sides: { ...NO_SIDES, left: 12 } }),
          row({ label: "D8", sides: { ...NO_SIDES, right: 25 } }),
        ],
        false,
      ),
    ).toEqual([
      "Most of your misses at D8 go right. Aim a touch to the left.",
    ]));

  it("fits the copy limit with the longest label and counts", () => {
    const tips = statTips(
      [
        row({
          label: "20 outer",
          darts: 10_000,
          hits: 1000,
          sides: { ...NO_SIDES, left: 9000 },
        }),
        row({ label: "19 outer", darts: 10_000, hits: 9999 }),
      ],
      true,
    );
    expect(tips).toHaveLength(3);
    for (const tip of tips)
      expect(tip.length).toBeLessThanOrEqual(TIP_MAX_CHARS);
  });
});

describe("loadStatTips", () => {
  it("reads targets and misses for a target game over 90 days", async () => {
    sections({
      "target-accuracy": {
        "DOUBLE:16": { attempts: 40, hits: 3 },
        "DOUBLE:20": { attempts: 45, hits: 18 },
      },
      "miss-direction": {
        "DOUBLE:16": [{ sector: 6, radial: "OUTSIDE", darts: 30 }],
      },
    });
    expect(await loadStatTips("DOUBLES_TRAINING_V1", NOW)).toEqual([
      expect.stringContaining("D16 is your hardest target"),
      expect.stringContaining("D20 is your best target"),
      "Most of your misses at D16 go left. Aim a touch to the right.",
    ]);
    const { from, to } = vi.mocked(loadGameSection).mock.calls[0][2];
    const days = (Date.parse(to) - Date.parse(from)) / 86_400_000;
    expect(days).toBeGreaterThanOrEqual(89);
    expect(days).toBeLessThanOrEqual(92);
  });

  it.each(["121_V2", "TUOD_V1", "GAME:121_V2"])(
    "reads double-performance for %s",
    async (key) => {
      sections({
        "double-performance": {
          "DOUBLE:16": { attempts: 40, hits: 3 },
          "DOUBLE:20": { attempts: 45, hits: 18 },
        },
      });
      expect(await loadStatTips(key, NOW)).toEqual([
        expect.stringContaining("D16 is your hardest double"),
        expect.stringContaining("D20 is your best double"),
      ]);
    },
  );

  it("reads the inferred double-accuracy for 501", async () => {
    sections({
      "double-accuracy": {
        "DOUBLE:16|clear|HIT": { darts: 3 },
        "DOUBLE:16|clear|MISS|OUTSIDE|2": { darts: 37 },
        "DOUBLE:20|clear|HIT": { darts: 18 },
        "DOUBLE:20|clear|MISS|INSIDE|0": { darts: 14 },
        "DOUBLE:20|clear|MISS|INSIDE|4": { darts: 13 },
      },
    });
    expect(await loadStatTips("501_V3", NOW)).toEqual([
      expect.stringContaining(
        "D16 is your hardest double lately: 3 hits in 40",
      ),
      expect.stringContaining("D20 is your best double lately: 18 hits in 45"),
      "Most of your misses at D16 go right. Aim a touch to the left.",
    ]);
  });

  it.each(["SCORE_TRAINING_V1", "WARM_UP", "QUICK_SUBTRACT", null, undefined])(
    "requests nothing for %s",
    async (key) => {
      expect(await loadStatTips(key, NOW)).toEqual([]);
      expect(loadGameSection).not.toHaveBeenCalled();
    },
  );

  it("gives no tips when a read fails", async () => {
    vi.mocked(loadGameSection).mockRejectedValue(new Error("offline"));
    expect(await loadStatTips("121_V2", NOW)).toEqual([]);
  });
});
