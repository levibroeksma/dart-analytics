import { beforeEach, describe, expect, it, vi } from "vitest";

const readSessionPage = vi.fn();
const fetchGameSessions = vi.fn();

vi.mock("@client/stats-cache/cache", () => ({
  readSessionPage: (...args: unknown[]) => readSessionPage(...args),
}));
vi.mock("@client/api/statistics", () => ({
  fetchGameSessions: (...args: unknown[]) => fetchGameSessions(...args),
}));

const { gameSessionList } =
  await import("@lib/stats/sections/game-session-list.data");

import { gameScopeKey } from "@modules/stats/routine-scope.module";
import { shapeOf, sharedStateKeys } from "../../../support/factory-shape";
import { heatmapWindow } from "@lib/stats/sections/score-trend-window";

const NOW = new Date("2026-10-01T10:00:00.000Z");

function item(id: string) {
  return {
    sessionId: id,
    rulesetVersionKey: "SCORE_TRAINING_V1",
    statusKey: "COMPLETED",
    contextKey: "STANDALONE",
    neverStarted: false,
    startedAt: "2026-10-01T09:00:00.000Z",
    completedAt: "2026-10-01T09:30:00.000Z",
    durationSeconds: 600,
    turnCount: 10,
    dartCount: 30,
    countedScore: 90,
  };
}

function page(ids: string[], nextCursor: string | null, totalCount?: number) {
  return { items: ids.map(item), nextCursor, totalCount, dataVersion: "v1" };
}

function section(game = "SCORE_TRAINING_V1") {
  const watchers: Record<string, () => void> = {};
  const data = {
    rangeKey: "30d" as "30d" | "90d" | "1y" | "all",
    game,
    variation: 501,
  };
  const own = gameSessionList();
  const s = Object.assign(own, {
    $data: data,
    $watch: (key: "rangeKey" | "game" | "variation", cb: () => void) => {
      watchers[key] = cb;
    },
  });
  return { s, watchers, data };
}

beforeEach(() => {
  readSessionPage.mockReset();
  fetchGameSessions.mockReset();
  readSessionPage.mockImplementation(
    (_p: string, _s: string, _q: unknown, fetcher: () => unknown) => fetcher(),
  );
  fetchGameSessions.mockResolvedValue(page([], null));
});

describe("gameSessionList", () => {
  it("fetches the first page over the current period", async () => {
    fetchGameSessions.mockResolvedValue(page(["a", "b"], "next"));
    const { s } = section();
    await s.load(NOW);
    expect(fetchGameSessions).toHaveBeenCalledWith("SCORE_TRAINING", {
      ...heatmapWindow("30d", NOW),
      status: "completed",
      limit: 5,
    });
    expect(s.rows.map((r) => r.id)).toEqual(["a", "b"]);
    expect(s.hasNext).toBe(true);
    expect(s.hasPrevious).toBe(false);
    expect(s.loading).toBe(false);
  });

  it("reads six per page on a tablet", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const { s } = section();
    vi.unstubAllGlobals();
    await s.load(NOW);
    expect(fetchGameSessions).toHaveBeenCalledWith(
      "SCORE_TRAINING",
      expect.objectContaining({ limit: 6 }),
    );
  });

  it("walks to the next page and back by cursor", async () => {
    fetchGameSessions.mockResolvedValueOnce(page(["a"], "c1"));
    fetchGameSessions.mockResolvedValueOnce(page(["b"], null));
    const { s } = section();
    await s.load(NOW);
    await s.next();
    expect(fetchGameSessions).toHaveBeenLastCalledWith(
      "SCORE_TRAINING",
      expect.objectContaining({ cursor: "c1", limit: 5 }),
    );
    expect(s.rows.map((r) => r.id)).toEqual(["b"]);
    expect(s.hasNext).toBe(false);
    expect(s.hasPrevious).toBe(true);
    expect(s.pageNumber).toBe(2);
    fetchGameSessions.mockResolvedValueOnce(page(["a"], "c1"));
    await s.previous();
    expect(fetchGameSessions.mock.calls[2][1]).not.toHaveProperty("cursor");
    expect(s.rows.map((r) => r.id)).toEqual(["a"]);
    expect(s.pageNumber).toBe(1);
  });

  it("derives the page count from the server total", async () => {
    fetchGameSessions.mockResolvedValue(page(["a"], "c1", 26));
    const { s } = section();
    await s.load(NOW);
    expect(s.totalPages).toBe(6);
    fetchGameSessions.mockResolvedValue(page(["a"], null, 5));
    await s.load(NOW);
    expect(s.totalPages).toBe(1);
  });

  it("labels the shown range against the server total", async () => {
    fetchGameSessions.mockResolvedValueOnce(
      page(["a", "b", "c", "d", "e"], "c1", 7),
    );
    fetchGameSessions.mockResolvedValueOnce(page(["f", "g"], null, 7));
    const { s } = section();
    await s.load(NOW);
    expect(s.rangeLabel).toBe("1–5 of 7");
    await s.next();
    expect(s.rangeLabel).toBe("6–7 of 7");
  });

  it("lists the pager's page numbers around the current page", async () => {
    fetchGameSessions.mockResolvedValue(page(["a"], "c1", 60));
    const { s } = section();
    await s.load(NOW);
    expect(s.pageItems).toEqual([1, 2, 3, 4, 5, "…", 12]);
  });

  it("has no range label without a server total", async () => {
    fetchGameSessions.mockResolvedValue(page(["a"], null));
    const { s } = section();
    await s.load(NOW);
    expect(s.rangeLabel).toBe("");
  });

  it("jumps to a numbered page by walking the cursors it does not know yet", async () => {
    fetchGameSessions.mockImplementation(
      (_game: string, params: { cursor?: string }) => {
        const at = params.cursor === undefined ? 0 : Number(params.cursor);
        return Promise.resolve(
          page([`p${at}`], at < 3 ? String(at + 1) : null, 16),
        );
      },
    );
    const { s } = section();
    await s.load(NOW);
    await s.goToPage(3);
    expect(s.pageNumber).toBe(3);
    expect(s.rows.map((r) => r.id)).toEqual(["p2"]);
    await s.goToPage(1);
    expect(s.pageNumber).toBe(1);
    expect(s.rows.map((r) => r.id)).toEqual(["p0"]);
    await s.goToPage(9);
    expect(s.pageNumber).toBe(1);
  });

  it("has no page count when the page carries no total", async () => {
    fetchGameSessions.mockResolvedValue(page(["a"], null));
    const { s } = section();
    await s.load(NOW);
    expect(s.totalPages).toBeNull();
  });

  it("ignores next without a cursor", async () => {
    const { s } = section();
    await s.load(NOW);
    await s.next();
    await s.previous();
    expect(fetchGameSessions).toHaveBeenCalledTimes(1);
  });

  it("reports a load failure", async () => {
    fetchGameSessions.mockRejectedValue(new Error("boom"));
    const { s } = section();
    await s.load(NOW);
    expect(s.error).toBe("boom");
    expect(s.loading).toBe(false);
  });

  it("reloads when the page period changes", async () => {
    const { s, watchers } = section();
    s.init();
    await vi.waitFor(() => expect(s.loading).toBe(false));
    watchers.rangeKey();
    await vi.waitFor(() => expect(fetchGameSessions).toHaveBeenCalledTimes(2));
  });

  it("fetches the page-level game's sessions", async () => {
    const { s } = section("501_V1");
    await s.load(NOW);
    expect(fetchGameSessions).toHaveBeenCalledWith(
      "501",
      expect.objectContaining({ status: "completed", limit: 5 }),
    );
  });

  it("scopes the cache per game", async () => {
    const { s } = section("BOBS27_V1");
    await s.load(NOW);
    expect(readSessionPage.mock.calls[0][1]).toBe(
      `${gameScopeKey("BOBS27")}:counted`,
    );
  });

  it("reloads when the page game changes", async () => {
    const { s, watchers } = section();
    s.init();
    await vi.waitFor(() => expect(s.loading).toBe(false));
    watchers.game();
    await vi.waitFor(() => expect(fetchGameSessions).toHaveBeenCalledTimes(2));
  });

  it("shows the average for Score Training only", async () => {
    fetchGameSessions.mockResolvedValue(page(["a"], null));
    const score = section();
    await score.s.load(NOW);
    expect(score.s.caption(score.s.rows[0])).toBe("9.0 avg · 30 darts");
    const other = section("501_V1");
    await other.s.load(NOW);
    expect(other.s.caption(other.s.rows[0])).toBe("30 darts");
  });

  it("is empty when no sessions returned", async () => {
    const { s } = section();
    await s.load(NOW);
    expect(s.isEmpty).toBe(true);
  });
});

describe("gameSessionList variation", () => {
  it("refetches with variation=301 after the page variation changes", async () => {
    const { s, watchers, data } = section("501_V1");
    s.init();
    await vi.waitFor(() => expect(s.loading).toBe(false));
    expect(fetchGameSessions.mock.calls[0][1].variation).toBe(501);
    data.variation = 301;
    watchers.variation();
    await vi.waitFor(() => expect(fetchGameSessions).toHaveBeenCalledTimes(2));
    expect(fetchGameSessions.mock.calls[1][1].variation).toBe(301);
    expect(readSessionPage.mock.calls[1][2].variation).toBe(301);
  });

  it("drops a stale response after a quick 301 → 501 switch", async () => {
    let resolveFirst: (v: unknown) => void = () => {};
    fetchGameSessions
      .mockImplementationOnce(
        () => new Promise((resolve) => (resolveFirst = resolve)),
      )
      .mockResolvedValueOnce(page(["new"], null));
    const { s, data } = section("501_V1");
    data.variation = 301;
    const first = s.load(NOW);
    data.variation = 501;
    await s.load(NOW);
    resolveFirst(page(["old"], null));
    await first;
    expect(s.rows.map((r) => r.id)).toEqual(["new"]);
  });

  it("does not send variation for a non-501 game", async () => {
    const { s, data } = section("TUOD_V1");
    data.variation = 301;
    await s.load(NOW);
    expect(fetchGameSessions.mock.calls[0][1].variation).toBeUndefined();
    expect(readSessionPage.mock.calls[0][2].variation).toBeUndefined();
  });
});

describe("gameSessionList shape", () => {
  it("keeps its keys, in order", () => {
    expect(shapeOf(gameSessionList())).toMatchSnapshot();
  });

  it("shares no per-instance state between two instances", () => {
    expect(
      sharedStateKeys(gameSessionList(), gameSessionList()),
    ).toMatchInlineSnapshot(`[]`);
  });
});
