import { beforeEach, describe, expect, it, vi } from "vitest";
import { shapeOf, sharedStateKeys } from "../../../support/factory-shape";
import { heatmapWindow } from "@lib/stats/sections/score-trend-window";

const loadGameSection = vi.fn();

vi.mock("@lib/stats/load-game-section", () => ({
  loadGameSection: (...args: unknown[]) => loadGameSection(...args),
}));

const { gameHeatmapSection } =
  await import("@lib/stats/sections/game-heatmap.data");
const { HEAT_PEAK_ALPHA } =
  await import("@modules/stats/sections/heatmap-density.module");

const NOW = new Date("2026-10-01T10:00:00.000Z");

function series(cells: [number, number, number][]) {
  return {
    buckets:
      cells.length === 0
        ? []
        : [
            {
              start: "a",
              end: "b",
              closed: true,
              sampleSize: cells.reduce((n, [, , d]) => n + d, 0),
              metrics: { cellMm: 5, target: null, cells },
            },
          ],
  };
}

const heatmapCalls = () =>
  loadGameSection.mock.calls.filter((call) => call[1] === "heatmap");

function section() {
  const watchers: Record<string, () => void> = {};
  const page = {
    rangeKey: "30d" as "30d" | "90d" | "1y" | "all",
    game: "SCORE_TRAINING_V1",
    variation: 501,
  };
  const own = gameHeatmapSection();
  const scope = new Proxy(page, {
    get: (target, key) =>
      key in own ? Reflect.get(own, key) : target[key as "rangeKey"],
    set: (target, key, value) => Reflect.set(target, key, value),
  });
  const s = Object.assign(own, {
    $data: scope,
    $watch: (
      key: "rangeKey" | "game" | "target" | "variation",
      cb: () => void,
    ) => {
      watchers[key] = cb;
    },
  });
  return { s, watchers, page };
}

beforeEach(() => {
  loadGameSection.mockReset();
  loadGameSection.mockResolvedValue(series([]));
});

describe("gameHeatmapSection", () => {
  it("starts loading and reads the page period", () => {
    const { s, page } = section();
    expect(s.period).toBe("30d");
    page.rangeKey = "1y";
    expect(s.period).toBe("1y");
    expect(s.loading).toBe(true);
  });

  it("init loads heatmap for the page game un-bucketed over the current period", async () => {
    const { s } = section();
    s.init();
    await vi.waitFor(() => expect(s.loading).toBe(false));
    expect(loadGameSection).toHaveBeenCalledTimes(1);
    const [game, id, range] = loadGameSection.mock.calls[0];
    expect(game).toBe("SCORE_TRAINING");
    expect(id).toBe("heatmap");
    expect(range.bucket).toBe("none");
    expect(range).not.toHaveProperty("tz");
    expect(range).not.toHaveProperty("target");
  });

  it("maps the page's ruleset version to its game type", async () => {
    const { s, page } = section();
    page.game = "121_V1";
    await s.load(NOW);
    expect(loadGameSection.mock.calls[0][0]).toBe("ONE_TWENTY_ONE");
  });

  it("loads nothing for an unknown ruleset version", async () => {
    const { s, page } = section();
    page.game = "NOPE_V1";
    await s.load(NOW);
    expect(loadGameSection).not.toHaveBeenCalled();
    expect(s.loading).toBe(false);
    expect(s.isEmpty).toBe(true);
  });

  it("reloads when the game changes", async () => {
    const { s, watchers, page } = section();
    s.init();
    await vi.waitFor(() => expect(s.loading).toBe(false));
    page.game = "501_V1";
    watchers.game();
    await vi.waitFor(() => expect(heatmapCalls()).toHaveLength(2));
    expect(heatmapCalls()[1][0]).toBe("501");
  });

  it("offers target options only for stored-intent games", () => {
    const { s, page } = section();
    expect(s.targetOptions).toEqual([]);
    page.game = "BOBS27_V1";
    expect(s.targetOptions[0]).toEqual({ value: null, label: "All targets" });
    expect(s.targetOptions).toHaveLength(22);
    expect(s.targetOptions[1]).toEqual({ value: "DOUBLE:1", label: "D1" });
    page.game = "DOUBLES_TRAINING_V1";
    expect(s.targetOptions).toHaveLength(22);
  });

  it("offers NUMBER target options on a derived-intent game", () => {
    const { s, page } = section();
    page.game = "SHANGHAI_V1";
    expect(s.targetOptions).toHaveLength(21);
    expect(s.targetOptions[1]).toEqual({ value: "NUMBER:1", label: "1" });
    page.game = "SINGLES_V3";
    expect(s.targetOptions).toHaveLength(22);
  });

  it("sends the picked target and reloads when it changes", async () => {
    const { s, watchers, page } = section();
    page.game = "BOBS27_V1";
    s.init();
    await vi.waitFor(() => expect(s.loading).toBe(false));
    s.target = "DOUBLE:16";
    watchers.target();
    await vi.waitFor(() => expect(loadGameSection).toHaveBeenCalledTimes(2));
    expect(loadGameSection.mock.calls[1][2].target).toBe("DOUBLE:16");
  });

  it("clears the target when the game changes", async () => {
    const { s, watchers, page } = section();
    page.game = "BOBS27_V1";
    s.init();
    await vi.waitFor(() => expect(s.loading).toBe(false));
    s.target = "DOUBLE:16";
    page.game = "DOUBLES_TRAINING_V1";
    watchers.game();
    expect(s.target).toBeNull();
  });

  it("requests only the current period, not the doubled trend window", async () => {
    const { s } = section();
    await s.load(NOW);
    expect(loadGameSection.mock.calls[0][2].from).toBe(
      heatmapWindow("30d", NOW).from,
    );
  });

  it("reloads when rangeKey changes", async () => {
    const { s, watchers, page } = section();
    s.init();
    await vi.waitFor(() => expect(s.loading).toBe(false));
    page.rangeKey = "90d";
    watchers.rangeKey();
    await vi.waitFor(() => expect(loadGameSection).toHaveBeenCalledTimes(2));
  });

  it("derives density stamps from the loaded cells", async () => {
    loadGameSection.mockResolvedValue(
      series([
        [0, 0, 4],
        [2, -1, 2],
      ]),
    );
    const { s } = section();
    await s.load(NOW);
    expect(s.isEmpty).toBe(false);
    expect(s.stamps).toHaveLength(2);
    expect(s.stamps[0].alpha).toBe(HEAT_PEAK_ALPHA);
    expect(s.stamps[1].alpha).toBeCloseTo(HEAT_PEAK_ALPHA * Math.SQRT1_2);
  });

  it("shows empty state when no data", async () => {
    const { s } = section();
    await s.load(NOW);
    expect(s.isEmpty).toBe(true);
    expect(s.stamps).toEqual([]);
    expect(s.error).toBeNull();
  });

  it("surfaces a load failure", async () => {
    loadGameSection.mockRejectedValue(new Error("offline"));
    const { s } = section();
    await s.load(NOW);
    expect(s.error).toBe("offline");
    expect(s.loading).toBe(false);
  });

  it("ignores a stale response that resolves after a newer load", async () => {
    let resolveFirst: (v: unknown) => void = () => {};
    loadGameSection
      .mockImplementationOnce(
        () => new Promise((resolve) => (resolveFirst = resolve)),
      )
      .mockResolvedValueOnce(series([[1, 1, 1]]));
    const { s } = section();
    const first = s.load(NOW);
    await s.load(NOW);
    expect(s.stamps).toHaveLength(1);
    resolveFirst(series([]));
    await first;
    expect(s.stamps).toHaveLength(1);
  });
});

describe("gameHeatmapSection variation", () => {
  it("refetches with variation=301 after the page variation changes", async () => {
    const { s, watchers, page } = section();
    page.game = "501_V1";
    s.init();
    await vi.waitFor(() => expect(s.loading).toBe(false));
    expect(heatmapCalls()[0][2].variation).toBe(501);
    page.variation = 301;
    watchers.variation();
    await vi.waitFor(() => expect(heatmapCalls()).toHaveLength(2));
    expect(heatmapCalls()[1][2].variation).toBe(301);
  });

  it("drops a stale response after a quick 301 → 501 switch", async () => {
    let resolveFirst: (v: unknown) => void = () => {};
    loadGameSection
      .mockImplementationOnce(
        () => new Promise((resolve) => (resolveFirst = resolve)),
      )
      .mockResolvedValueOnce(series([[1, 1, 1]]));
    const { s, page } = section();
    page.game = "501_V1";
    page.variation = 301;
    const first = s.load(NOW);
    page.variation = 501;
    await s.load(NOW);
    resolveFirst(series([]));
    await first;
    expect(s.stamps).toHaveLength(1);
  });

  it("does not send variation for a non-501 game", async () => {
    const { s, page } = section();
    page.game = "TUOD_V1";
    page.variation = 301;
    await s.load(NOW);
    expect(loadGameSection.mock.calls[0][2].variation).toBeUndefined();
  });
});

describe("gameHeatmapSection shape", () => {
  it("keeps its keys, in order", () => {
    expect(shapeOf(gameHeatmapSection())).toMatchSnapshot();
  });

  it("shares no per-instance state between two instances", () => {
    expect(
      sharedStateKeys(gameHeatmapSection(), gameHeatmapSection()),
    ).toMatchInlineSnapshot(`[]`);
  });
});

function driftSeries(keys: string[]) {
  return {
    buckets: [
      {
        start: "a",
        end: "b",
        closed: true,
        sampleSize: 1,
        metrics: Object.fromEntries(keys.map((key) => [key, { n: 1 }])),
      },
    ],
  };
}

function answer(keys: string[]) {
  loadGameSection.mockImplementation(async (_game: string, id: string) =>
    id === "aim-drift" ? driftSeries(keys) : series([]),
  );
}

describe("gameHeatmapSection 501 aim picker", () => {
  it("marks the aim options as loading on 501 until they arrive", async () => {
    answer(["SETUP|TREBLE:20|1|SOLE"]);
    const { s, page } = section();
    page.game = "501_V1";
    expect(s.optionsLoading).toBe(true);
    s.init();
    await vi.waitFor(() => expect(s.targetOptions).toHaveLength(2));
    expect(s.optionsLoading).toBe(false);
  });

  it("never marks the aim options as loading on a game without them", async () => {
    const { s } = section();
    s.init();
    await vi.waitFor(() => expect(s.loading).toBe(false));
    expect(s.optionsLoading).toBe(false);
  });

  it("offers the aims found in aim-drift after All aims", async () => {
    answer(["FINISH|DOUBLE:16|1|SOLE", "SETUP|TREBLE:20|1|SOLE"]);
    const { s, page } = section();
    page.game = "501_V1";
    s.init();
    await vi.waitFor(() => expect(s.targetOptions).toHaveLength(3));
    expect(s.targetOptions.map((o) => o.label)).toEqual([
      "All aims",
      "T20",
      "D16",
    ]);
  });

  it("sends the picked aim key as target on the heatmap request", async () => {
    answer(["SETUP|TREBLE:20|1|SOLE"]);
    const { s, watchers, page } = section();
    page.game = "501_V1";
    s.init();
    await vi.waitFor(() => expect(s.targetOptions).toHaveLength(2));
    s.target = "TREBLE:20";
    watchers.target();
    await vi.waitFor(() => expect(heatmapCalls()).toHaveLength(2));
    expect(heatmapCalls()[1][2].target).toBe("TREBLE:20");
  });

  it("clears a picked aim that a variation change removes", async () => {
    answer(["SETUP|TREBLE:20|1|SOLE"]);
    const { s, watchers, page } = section();
    page.game = "501_V1";
    s.init();
    await vi.waitFor(() => expect(s.targetOptions).toHaveLength(2));
    s.target = "TREBLE:20";
    answer(["FINISH|DOUBLE:16|1|SOLE"]);
    page.variation = 301;
    watchers.variation();
    await vi.waitFor(() =>
      expect(s.targetOptions.map((o) => o.label)).toEqual(["All aims", "D16"]),
    );
    expect(s.target).toBeNull();
  });

  it("has no picker when the aim read fails", async () => {
    loadGameSection.mockImplementation(async (_game: string, id: string) => {
      if (id === "aim-drift") throw new Error("boom");
      return series([]);
    });
    const { s, page } = section();
    page.game = "501_V1";
    s.init();
    await vi.waitFor(() => expect(s.loading).toBe(false));
    expect(s.targetOptions).toEqual([]);
  });

  it("makes no aim-drift request for another game", async () => {
    const { s } = section();
    s.init();
    await vi.waitFor(() => expect(s.loading).toBe(false));
    expect(
      loadGameSection.mock.calls.filter((c) => c[1] === "aim-drift"),
    ).toHaveLength(0);
  });

  it("a stale option read does not overwrite a newer one", async () => {
    let resolveFirst: (v: unknown) => void = () => {};
    loadGameSection.mockImplementation(async (_game: string, id: string) => {
      if (id !== "aim-drift") return series([]);
      return driftSeries(["SETUP|TREBLE:20|1|SOLE"]);
    });
    const { s, page } = section();
    page.game = "501_V1";
    loadGameSection.mockImplementationOnce(
      () => new Promise((resolve) => (resolveFirst = resolve)),
    );
    const first = s.loadAimOptions(NOW);
    await s.loadAimOptions(NOW);
    resolveFirst(driftSeries(["FINISH|DOUBLE:16|1|SOLE"]));
    await first;
    expect(s.targetOptions.map((o) => o.label)).toEqual(["All aims", "T20"]);
  });
});
