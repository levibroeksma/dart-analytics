// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { REPLAY_PRESENTERS } from "@lib/stats/replay-presenters";
import type { ReplayPageSchemaData } from "@client/api/types";
import {
  PLAYER_ONE,
  PLAYER_TWO,
  playBobs27,
  playFiveOhOne,
  playScoreTraining,
  type ScriptedGame,
} from "../lib/stats/replay-games";
import { shapeOf, sharedStateKeys } from "../support/factory-shape";

const readReplayPage = vi.fn();
const apiRequest = vi.fn();

vi.mock("@client/stats-cache/cache", () => ({
  readReplayPage: (...args: unknown[]) => readReplayPage(...args),
}));
vi.mock("@client/api/client", () => ({
  apiRequest: (...args: unknown[]) => apiRequest(...args),
}));

// replay.store.ts's replayFacts import points at @modules/stats/replay.module
// now; this suite's own assertions are unchanged, only the import path moved.
const { replayStore } = await import("@stores/replay.store");

type Header = NonNullable<ReplayPageSchemaData["header"]>;

/**
 * `game`'s replay cut into pages at `cuts` (turn indices): the first page
 * carries the header, every page but the last a cursor naming its page.
 */
function pagesOf(
  game: ScriptedGame,
  cuts: readonly number[],
  header: Header = game.header,
): Map<string | undefined, ReplayPageSchemaData> {
  const bounds = [0, ...cuts, game.turns.length];
  const pages = new Map<string | undefined, ReplayPageSchemaData>();
  for (let page = 0; page < bounds.length - 1; page += 1) {
    pages.set(page === 0 ? undefined : `c${page}`, {
      header: page === 0 ? header : null,
      turns: game.turns.slice(bounds[page], bounds[page + 1]),
      nextCursor: page === bounds.length - 2 ? null : `c${page + 1}`,
    });
  }
  return pages;
}

/** Serves `pages` from the mocked cache, keyed by cursor. */
function serve(pages: Map<string | undefined, ReplayPageSchemaData>): void {
  readReplayPage.mockImplementation(
    (_sessionId: string, cursor: string | undefined) => {
      const page = pages.get(cursor);
      return page
        ? Promise.resolve(page)
        : Promise.reject(new Error(`no page ${cursor}`));
    },
  );
}

function cursorsRead(): (string | undefined)[] {
  return readReplayPage.mock.calls.map((call) => call[1]);
}

async function opened(
  game: ScriptedGame,
  cuts: readonly number[] = [],
  header?: Header,
) {
  serve(pagesOf(game, cuts, header));
  const store = replayStore();
  await store.open(game.header.sessionId);
  return store;
}

beforeEach(() => {
  readReplayPage.mockReset();
  apiRequest.mockReset();
});

describe("replayStore", () => {
  it("clears the previous session when another one opens", async () => {
    const store = await opened(playFiveOhOne(), [3]);
    store.select(1);
    const second = playBobs27();
    serve(pagesOf(second, []));

    await store.open(second.header.sessionId);

    expect(store.sessionId).toBe(second.header.sessionId);
    expect(store.header).toEqual(second.header);
    expect(store.turns).toEqual(second.turns);
    expect(store.nextCursor).toBeNull();
    expect(store.selectedIndex).toBe(0);
  });

  it("drops a page that lands after another session opened", async () => {
    const first = playFiveOhOne();
    const second = playBobs27();
    let release!: (page: ReplayPageSchemaData) => void;
    readReplayPage.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          release = resolve;
        }),
    );
    readReplayPage.mockImplementationOnce(() =>
      Promise.resolve(pagesOf(second, []).get(undefined)),
    );
    const store = replayStore();

    const stale = store.open(first.header.sessionId);
    await vi.waitFor(() => expect(readReplayPage).toHaveBeenCalledTimes(1));
    const fresh = store.open(second.header.sessionId);
    await fresh;
    release(pagesOf(first, []).get(undefined)!);
    await stale;

    expect(store.sessionId).toBe(second.header.sessionId);
    expect(store.header).toEqual(second.header);
    expect(store.turns).toEqual(second.turns);
    expect(store.loading).toBe(false);
    expect(store.error).toBeNull();
  });

  it("opens a session and loads the header plus the first page", async () => {
    const game = playFiveOhOne();
    const store = await opened(game, [3, 5]);

    expect(store.sessionId).toBe(game.header.sessionId);
    expect(readReplayPage).toHaveBeenCalledTimes(1);
    expect(readReplayPage.mock.calls[0]![0]).toBe(game.header.sessionId);
    expect(cursorsRead()).toEqual([undefined]);
    expect(store.header).toEqual(game.header);
    expect(store.turns).toEqual(game.turns.slice(0, 3));
    expect(store.nextCursor).toBe("c1");
    expect(store.fold?.ok).toBe(true);
    expect(store.loading).toBe(false);
    expect(store.error).toBeNull();
  });

  it("sets NOT_FOUND without a session id and never fetches", async () => {
    const store = replayStore();

    await store.open("");

    expect(store.error).toBe("NOT_FOUND");
    expect(readReplayPage).not.toHaveBeenCalled();
  });

  it.each(["../../profile#", "not-a-session", "01900000-0000-7000-8000"])(
    "sets NOT_FOUND for a malformed session id %j and never fetches",
    async (sessionId) => {
      const store = replayStore();

      await store.open(sessionId);

      expect(store.error).toBe("NOT_FOUND");
      expect(store.sessionId).toBeNull();
      expect(readReplayPage).not.toHaveBeenCalled();
      expect(apiRequest).not.toHaveBeenCalled();
    },
  );

  it("appends each next page in order, refolds, and stops at nextCursor null", async () => {
    const game = playFiveOhOne();
    const store = await opened(game, [3, 5]);

    await store.loadNext();
    expect(store.turns).toEqual(game.turns.slice(0, 5));
    expect(store.nextCursor).toBe("c2");

    await store.loadNext();
    expect(store.turns).toEqual(game.turns);
    expect(store.nextCursor).toBeNull();
    expect(store.fold?.ok && store.fold.steps).toHaveLength(game.turns.length);

    await store.loadNext();
    expect(cursorsRead()).toEqual([undefined, "c1", "c2"]);
    expect(store.header).toEqual(game.header);
  });

  it("serializes page loads: two quick loadNext calls read each cursor once", async () => {
    const game = playFiveOhOne();
    const store = await opened(game, [3, 5]);

    await Promise.all([store.loadNext(), store.loadNext()]);

    expect(cursorsRead()).toEqual([undefined, "c1", "c2"]);
    expect(store.turns).toEqual(game.turns);
  });

  it("maps the route's 404 to NOT_FOUND", async () => {
    readReplayPage.mockImplementation(
      (_sessionId: string, _cursor: unknown, fetcher: () => Promise<unknown>) =>
        fetcher(),
    );
    apiRequest.mockResolvedValue({
      ok: false,
      requestId: "r",
      error: { code: "NOT_FOUND", message: "Not found", retryable: false },
    });
    const store = replayStore();

    await store.open(playFiveOhOne().header.sessionId);

    expect(apiRequest.mock.calls[0]![0]).toContain(
      `/api/statistics/sessions/${playFiveOhOne().header.sessionId}/replay`,
    );
    expect(store.error).toBe("NOT_FOUND");
    expect(store.header).toBeNull();
    expect(store.loading).toBe(false);
  });

  it("fetches page 2 and later with the previous page's nextCursor, through the real fetcher", async () => {
    const game = playFiveOhOne();
    const pages = pagesOf(game, [3, 5]);
    readReplayPage.mockImplementation(
      (_sessionId: string, _cursor: unknown, fetcher: () => Promise<unknown>) =>
        fetcher(),
    );
    apiRequest.mockImplementation((path: string) => {
      const cursor =
        new URL(path, "http://localhost").searchParams.get("cursor") ??
        undefined;
      const page = pages.get(cursor);
      return Promise.resolve(
        page
          ? { ok: true, requestId: "r", data: page }
          : {
              ok: false,
              requestId: "r",
              error: {
                code: "NOT_FOUND",
                message: "Not found",
                retryable: false,
              },
            },
      );
    });
    const store = replayStore();

    await store.open(game.header.sessionId);
    await store.loadNext();
    await store.loadNext();

    expect(
      apiRequest.mock.calls.map(([path]) =>
        new URL(path as string, "http://localhost").searchParams.get("cursor"),
      ),
    ).toEqual([null, "c1", "c2"]);
    expect(store.turns).toEqual(game.turns);
    expect(store.error).toBeNull();
  });

  it("sets FAILED on any other failure", async () => {
    readReplayPage.mockRejectedValue(new Error("offline"));
    const store = replayStore();

    await store.open(playFiveOhOne().header.sessionId);

    expect(store.error).toBe("FAILED");
  });

  it("loads the first page on a retry after it failed", async () => {
    const game = playFiveOhOne();
    serve(pagesOf(game, [3]));
    readReplayPage.mockRejectedValueOnce(new Error("offline"));
    const store = replayStore();

    await store.open(game.header.sessionId);
    expect(store.error).toBe("FAILED");
    expect(store.header).toBeNull();

    await store.loadNext();

    expect(cursorsRead()).toEqual([undefined, undefined]);
    expect(store.error).toBeNull();
    expect(store.header).toEqual(game.header);
    expect(store.turns).toEqual(game.turns.slice(0, 3));
    expect(store.nextCursor).toBe("c1");
  });

  it("shows stored darts plus presenter cells for a folded turn", async () => {
    const store = await opened(playFiveOhOne());

    const view = store.turnView(0);

    expect(view.seat).toBe(PLAYER_ONE.displayName);
    expect(view.darts.map((dart) => dart.label)).toEqual(["T20", "1", "20"]);
    expect(view.total).toBe(81);
    expect(view.cells).toEqual([
      { kind: "value", label: "Remaining", value: "20" },
    ]);
    expect(store.turnView(1).seat).toBe(PLAYER_TWO.displayName);
    expect(store.derivedAvailable).toBe(true);
  });

  it("with a skipped fold, shows the stored darts and no cells", async () => {
    const game = playFiveOhOne();
    const store = await opened(game, [], {
      ...game.header,
      configuration: null,
    });

    expect(store.fold).toEqual({ ok: false, reason: "NO_SNAPSHOT" });
    expect(store.derivedAvailable).toBe(false);
    const view = store.turnView(0);
    expect(view.darts.map((dart) => dart.label)).toEqual(["T20", "1", "20"]);
    expect(view.total).toBe(81);
    expect(view.cells).toEqual([]);
    expect(store.sessionLine).toBeNull();
  });

  it("skips the cells of a turn whose presenter throws, and keeps every row", async () => {
    const game = playFiveOhOne();
    const store = await opened(game);
    const presenter = REPLAY_PRESENTERS["501"];
    const turn = presenter.turn.bind(presenter);
    const bad = store.fold?.ok ? store.fold.steps[1] : undefined;
    const spy = vi
      .spyOn(presenter, "turn")
      .mockImplementation((step, snapshot) => {
        if (step === bad) throw new Error("presenter bug");
        return turn(step, snapshot);
      });

    try {
      expect(bad).toBeDefined();
      expect(store.turnView(1).cells).toEqual([]);
      const rows = game.turns.map((_, index) => store.turnView(index));
      expect(rows[1]!.cells).toEqual([]);
      expect(rows[1]!.total).toBe(game.turns[1]!.turnTotalScore);
      expect(rows[0]!.cells).toEqual([
        { kind: "value", label: "Remaining", value: "20" },
      ]);
    } finally {
      spy.mockRestore();
    }
  });

  it("treats an unknown game like a skipped fold", async () => {
    const game = playFiveOhOne();
    const store = await opened(game, [], {
      ...game.header,
      gameTypeKey: "DARTS_GOLF",
    });

    expect(store.derivedAvailable).toBe(false);
    expect(store.turnView(0).cells).toEqual([]);
    expect(store.sessionLine).toBeNull();
  });

  it("selects the first turn once the first page loads", async () => {
    const store = await opened(playFiveOhOne(), [3]);

    expect(store.selectedIndex).toBe(0);
  });

  it("shows the selected turn with its stage heading and place among the loaded turns", async () => {
    const store = await opened(playFiveOhOne(), [3]);

    expect(store.selectedTurn).toMatchObject({
      index: 0,
      heading: "Leg 1",
      position: 1,
      count: 3,
      seat: PLAYER_ONE.displayName,
      total: 81,
      label: `Leg 1 · Turn 1 / 3 · ${PLAYER_ONE.displayName}`,
    });

    await store.loadNext();
    store.select(5);

    expect(store.selectedTurn).toMatchObject({
      index: 5,
      heading: "Leg 2",
      position: 6,
      count: 7,
    });
  });

  it("hides the heading of a session's lone exercise block", async () => {
    const game = playBobs27();
    const store = await opened(game);

    expect(game.header.stages.map((stage) => stage.stageTypeKey)).toEqual([
      "EXERCISE_BLOCK",
    ]);
    expect(store.selectedTurn?.heading).toBeNull();
    expect(store.selectedTurn?.label).toBe("Turn 1 / 3");
  });

  it("steps the selection with selectPrevious and selectNext, clamped to the loaded turns", async () => {
    const store = await opened(playFiveOhOne(), [3]);

    store.selectPrevious();
    expect(store.selectedIndex).toBe(0);
    store.selectNext();
    store.selectNext();
    store.selectNext();
    expect(store.selectedIndex).toBe(2);
  });

  it("draws one bar per loaded turn as a percent of a 180 visit, toned by selection and 100+", async () => {
    const store = await opened(playScoreTraining());
    store.select(1);

    expect(store.turnBars).toEqual([
      { index: 0, heightPercent: (60 / 180) * 100, tone: "plain" },
      { index: 1, heightPercent: (45 / 180) * 100, tone: "selected" },
      { index: 2, heightPercent: (100 / 180) * 100, tone: "ton" },
      { index: 3, heightPercent: (26 / 180) * 100, tone: "plain" },
      { index: 4, heightPercent: (81 / 180) * 100, tone: "plain" },
      { index: 5, heightPercent: (140 / 180) * 100, tone: "ton" },
    ]);
    expect(store.averageBarPercent).toBeCloseTo((452 / 6 / 180) * 100);
  });

  it("summarises each seat from stored facts, a total-only visit counting as three darts", async () => {
    const store = await opened(playScoreTraining());

    expect(store.seatSummaries).toEqual([
      {
        participantId: PLAYER_ONE.participantId,
        seat: PLAYER_ONE.displayName,
        average: "80.3",
        total: 241,
        tons: 1,
        best: 100,
      },
      {
        participantId: PLAYER_TWO.participantId,
        seat: PLAYER_TWO.displayName,
        average: "70.3",
        total: 211,
        tons: 1,
        best: 140,
      },
    ]);
  });

  it("captions the session with its start date and minutes", async () => {
    const store = await opened(playFiveOhOne());

    expect(store.caption("UTC")).toBe("20 sept. '26 · 20 min");
  });

  it("stamps every located loaded dart for the heatmap view", async () => {
    const store = await opened(playFiveOhOne(), [3]);
    const located = store.turns
      .flatMap((turn) => turn.darts)
      .filter((dart) => dart.locationX !== null).length;

    expect(store.boardView).toBe("TURNS");
    expect(store.heatStamps.length).toBeGreaterThan(0);
    expect(store.heatStamps.length).toBeLessThanOrEqual(located);
    store.showBoard("HEATMAP");
    expect(store.boardView).toBe("HEATMAP");
  });

  it("shows the session line only once every page is loaded", async () => {
    const store = await opened(playFiveOhOne(), [3]);

    expect(store.sessionLine).toBeNull();

    await store.loadNext();

    expect(store.sessionLine?.entries).toEqual([
      { participantId: PLAYER_ONE.participantId, label: "Leg 1", value: "Won" },
      { participantId: PLAYER_ONE.participantId, label: "Leg 2", value: "Won" },
    ]);
  });

  it("marks the selected turn's located darts on the board, none for a turn-total-only turn", async () => {
    const game = playFiveOhOne();
    const quick = {
      ...game.turns[1]!,
      darts: [],
    };
    const store = await opened({
      ...game,
      turns: [game.turns[0]!, quick, ...game.turns.slice(2)],
    });

    store.select(0);
    expect(store.selectedMarkers.map((marker) => marker.sequence)).toEqual([
      1, 2, 3,
    ]);
    const first = store.selectedMarkers[0]!;
    const dart = game.turns[0]!.darts[0]!;
    expect(first.leftPercent).toBeCloseTo(
      ((dart.locationX! + 220) / 440) * 100,
    );
    expect(first.topPercent).toBeCloseTo(((dart.locationY! + 220) / 440) * 100);

    store.select(1);
    expect(store.selectedMarkers).toEqual([]);
  });
});

describe("replayStore shape", () => {
  it("keeps its keys, in order", () => {
    expect(shapeOf(replayStore())).toMatchSnapshot();
  });

  it("shares no per-instance state between two instances", () => {
    expect(sharedStateKeys(replayStore(), replayStore())).toMatchInlineSnapshot(
      `[]`,
    );
  });
});
