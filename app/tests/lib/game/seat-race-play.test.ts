import { describe, it, expect, vi } from "vitest";

vi.mock("@client/api/sessions");
vi.mock("@lib/game/play-lifecycle", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  runPlayAgain: vi.fn(),
  playUploadAndCompleteSession: vi.fn(
    async (
      ctx: { resultsSnapshot: unknown; engine: { state(): unknown } },
      build: (state: unknown) => unknown,
    ) => {
      ctx.resultsSnapshot = build(ctx.engine.state());
    },
  ),
}));
vi.mock("@lib/game/play-visit", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  playCommitDart: vi.fn(),
}));

import {
  numberBullMissBoardPlay,
  openTargetReadouts,
  storedStandings,
  seatRaceBoardPlay,
  seatRaceResults,
  seatJudgedPreview,
  stopKeyActions,
  throwerMarksBar,
  storeFoldedState,
} from "@lib/game/seat-race-play";
import { numberBullMissTapActions } from "@lib/game/marks-play.data";
import { runPlayAgain } from "@lib/game/play-lifecycle";
import { playCommitDart } from "@lib/game/play-visit";

const SEATS = [
  { participantRef: "p1", sideKey: "A", displayName: "You" },
  { participantRef: "p2", sideKey: "B", displayName: "Guest" },
];

describe("numberBullMissBoardPlay", () => {
  it("starts on the single ring with the shared tap handlers and no engine", () => {
    const play = numberBullMissBoardPlay({
      gameTypeKey: "CASTLE",
      rulesetVersionKey: "CASTLE_V1",
      isEngine: (_candidate): _candidate is never => false,
    });
    expect(play.ring).toBe("SINGLE");
    expect(play.resultsSnapshot).toBeNull();
    for (const key of Object.keys(numberBullMissTapActions()))
      expect(play).toHaveProperty(key);
    expect(typeof play.playAgain).toBe("function");
  });

  it("resends a setup choice on Play Again when given `wire`, else the plain preset", async () => {
    const isEngine = (_candidate: unknown): _candidate is never => false;
    const spec = {
      gameTypeKey: "X",
      rulesetVersionKey: "CASTLE_V1",
      isEngine,
    } as const;
    const ctx = {
      $store: { game: { rulesetVersionKey: "CASTLE_V1" } },
    } as never;
    await numberBullMissBoardPlay(spec).playAgain.call(ctx);
    expect(vi.mocked(runPlayAgain).mock.calls[0][4]).toBeUndefined();
    await numberBullMissBoardPlay<never, never, { rounds: number }>({
      ...spec,
      wire: (prior) => ({ rounds: prior.rounds }),
    }).playAgain.call(ctx);
    const build = vi.mocked(runPlayAgain).mock.calls[1][4]!;
    const prior = { rounds: 7, seats: [] };
    expect(build(prior as never)).toEqual({
      snapshot: prior,
      wire: { rounds: 7 },
    });
  });

  it("replays a settings session on its own version with every setting resent", async () => {
    const spec = {
      gameTypeKey: "X",
      rulesetVersionKey: "GOLD_HUNT_V1",
      settingsVersionKey: "GOLD_HUNT_V2",
      isEngine: (_candidate: unknown): _candidate is never => false,
    } as const;
    const replay = async (rulesetVersionKey: string) => {
      vi.mocked(runPlayAgain).mockClear();
      await numberBullMissBoardPlay(spec).playAgain.call({
        $store: { game: { rulesetVersionKey } },
      } as never);
      return vi.mocked(runPlayAgain).mock.calls[0];
    };
    expect((await replay("GOLD_HUNT_V1")).slice(2, 5)[0]).toBe("GOLD_HUNT_V1");
    const [, , key, , build] = await replay("GOLD_HUNT_V2");
    expect(key).toBe("GOLD_HUNT_V2");
    const settings = { rounds: 7, equalGold: "EXTRA_ROUND" };
    expect(build!({ ...settings, seats: [] } as never)).toEqual({
      snapshot: settings,
      wire: { rounds: 7, equal_gold: "EXTRA_ROUND" },
    });
  });
});

describe("numberBullMissBoardPlay previewHit", () => {
  it("adds a visit preview only when given, marking darts by it", () => {
    const spec = {
      gameTypeKey: "X",
      rulesetVersionKey: "CASTLE_V1",
      isEngine: (_candidate: unknown): _candidate is never => false,
    } as const;
    expect(numberBullMissBoardPlay(spec)).not.toHaveProperty("previewSegments");
    const play = numberBullMissBoardPlay<never, never, { target: number }>({
      ...spec,
      previewHit: (dart, config) => dart.hitTargetNumber === config?.target,
    });
    const dart = (hitTargetNumber: number) => ({ hitTargetNumber });
    const ctx = {
      hiddenTurnKey: null,
      $store: {
        game: {
          configSnapshot: { target: 5, seats: [] },
          turns: [{ clientKey: "t1", darts: [dart(5), dart(6)] }],
        },
      },
    };
    expect(
      play.previewSegments!.call(ctx as never).map((seg) => seg.status),
    ).toEqual(["hit", "miss", "empty"]);
  });

  it("hands previewHit the thrower's zero-based visit index", () => {
    const seen: number[] = [];
    const play = numberBullMissBoardPlay({
      gameTypeKey: "X",
      rulesetVersionKey: "CASTLE_V1",
      isEngine: (_candidate: unknown): _candidate is never => false,
      previewHit: (_dart, _config, visitIndex) => {
        seen.push(visitIndex);
        return true;
      },
    });
    const turn = (clientKey: string, participantRef: string) => ({
      clientKey,
      participantRef,
      darts: [{ hitTargetNumber: 1 }],
    });
    const ctx = {
      hiddenTurnKey: null,
      $store: {
        game: {
          configSnapshot: null,
          turns: [turn("t1", "p1"), turn("t2", "p2"), turn("t3", "p1")],
        },
      },
    };
    play.previewSegments!.call(ctx as never);
    expect(seen).toEqual([1]);
  });

  it("narrows the strip to previewDarts for a shorter visit", () => {
    const play = numberBullMissBoardPlay({
      gameTypeKey: "X",
      rulesetVersionKey: "LAWN_DARTS_V1",
      isEngine: (_candidate: unknown): _candidate is never => false,
      previewHit: () => true,
      previewDarts: 2,
    });
    const ctx = {
      hiddenTurnKey: null,
      $store: {
        game: {
          configSnapshot: null,
          turns: [{ clientKey: "t1", darts: [{ hitTargetNumber: 25 }] }],
        },
      },
    };
    expect(
      play.previewSegments!.call(ctx as never).map((seg) => seg.status),
    ).toEqual(["hit", "empty"]);
  });
});

describe("seatRaceResults", () => {
  const results = seatRaceResults((seat: { participantRef: string }) => ({
    ref: seat.participantRef,
  }));

  it("titles the winner, or a plain completion before results exist", () => {
    const ctx = (winningSideKey: string | null | undefined) =>
      ({
        $store: { game: { seats: SEATS } },
        resultsSnapshot:
          winningSideKey === undefined
            ? null
            : { status: "COMPLETE", winningSideKey, seats: [] },
      }) as never;
    expect(results.resultsTitle.call(ctx("B"))).toBe("Guest wins!");
    expect(results.resultsTitle.call(ctx(undefined))).toBe("Session complete");
    expect(results.resultsTitle.call(ctx(null))).toBe("Session complete");
  });

  it("titles a finished game without a winner with `noWinner`", () => {
    const drawn = seatRaceResults(() => ({}), "Draw");
    const ctx = {
      $store: { game: { seats: SEATS } },
      resultsSnapshot: { status: "COMPLETE", winningSideKey: null, seats: [] },
    } as never;
    expect(drawn.resultsTitle.call(ctx)).toBe("Draw");
  });

  it("stores each folded seat's row with the winning side", async () => {
    const ctx = {
      $store: { game: { seats: SEATS } },
      engine: {
        state: () => ({ winningSideKey: "A", seats: SEATS }),
      },
    } as never as { resultsSnapshot: unknown };
    await results.uploadAndCompleteSession.call(ctx as never);
    expect(ctx.resultsSnapshot).toEqual({
      status: "COMPLETE",
      winningSideKey: "A",
      seats: [{ ref: "p1" }, { ref: "p2" }],
    });
  });
});

describe("storeFoldedState", () => {
  const state = storeFoldedState(
    (facts: { turns: unknown[] }, config: { n: number }) =>
      facts.turns.length * config.n,
  );

  it("folds the store's facts with its config, null before the config loads", () => {
    const ctx = (configSnapshot: { n: number } | null) =>
      ({
        $store: { game: { configSnapshot, stages: [], turns: [{}, {}] } },
      }) as never;
    expect(state.call(ctx({ n: 3 }))).toBe(6);
    expect(state.call(ctx(null))).toBeNull();
  });
});

describe("seatJudgedPreview", () => {
  const dart = { hitZoneKey: "INNER_SINGLE" } as never;
  const turn = (participantRef: string, clientKey: string) =>
    ({ participantRef, clientKey, darts: [dart, dart] }) as never;
  const fold = vi.fn((facts: { turns: unknown[] }) => ({
    seats: [{ participantRef: "p1", seen: facts.turns.length }],
  }));

  it("judges the last visit's darts against its thrower's seat before it", () => {
    const judge = vi.fn(() => [true, false]);
    const previewSegments = seatJudgedPreview(fold, judge);
    const segments = previewSegments.call({
      hiddenTurnKey: null,
      $store: {
        game: {
          configSnapshot: {},
          stages: [],
          turns: [turn("p2", "a"), turn("p1", "b")],
        },
      },
    });
    expect(judge).toHaveBeenCalledWith(
      { participantRef: "p1", seen: 1 },
      [dart, dart],
      {},
    );
    expect(segments.map((each) => each.status)).toEqual([
      "hit",
      "miss",
      "empty",
    ]);
  });

  it("judges nothing before the config loads", () => {
    const judge = vi.fn(() => [true]);
    seatJudgedPreview(fold, judge).call({
      hiddenTurnKey: null,
      $store: {
        game: { configSnapshot: null, stages: [], turns: [turn("p1", "b")] },
      },
    });
    expect(judge).not.toHaveBeenCalled();
  });
});

describe("seatRaceBoardPlay", () => {
  it("is the board play, the readouts, then the seat-race results", () => {
    const play = seatRaceBoardPlay(
      {
        gameTypeKey: "HARE_AND_HOUNDS",
        rulesetVersionKey: "HARE_AND_HOUNDS_V1",
        isEngine: (_candidate): _candidate is never => false,
        seatResult: (seat: { participantRef: string }) => seat,
        noWinner: "Draw",
      },
      { extra: 1 },
    );
    const keys = Object.keys(play);
    expect(play.ring).toBe("SINGLE");
    expect(play.extra).toBe(1);
    expect(keys.indexOf("playAgain")).toBeLessThan(keys.indexOf("extra"));
    expect(keys.indexOf("extra")).toBeLessThan(keys.indexOf("resultsTitle"));
    const ctx = {
      $store: { game: { seats: SEATS } },
      resultsSnapshot: { status: "COMPLETE", winningSideKey: null, seats: [] },
    } as never;
    expect(play.resultsTitle.call(ctx)).toBe("Draw");
  });
});

describe("openTargetReadouts", () => {
  const on = (open: number[] | null) => ({
    ...openTargetReadouts,
    state: () => (open ? { open } : null),
  });

  it("counts the open targets and reads each one's state", () => {
    expect(on([20, 25]).openCountLabel()).toBe("2");
    expect(on([20, 25]).isOpen(25)).toBe(true);
    expect(on([20, 25]).isOpen(19)).toBe(false);
  });

  it("reads blank and every target open before the state folds", () => {
    expect(on(null).openCountLabel()).toBe("");
    expect(on(null).isOpen(1)).toBe(true);
  });
});

describe("storedStandings", () => {
  const standings = storedStandings(
    (rows: readonly { total: number }[], names: readonly string[]) =>
      rows.map((row, index) => `${names[index]}:${row.total}`),
  );
  const seats = [{ displayName: "Levi" }, { displayName: "Sam" }];

  it("ranks the stored rows with the seat names in stored order", () => {
    const context = {
      resultsSnapshot: { seats: [{ total: 3 }, { total: 5 }] },
      $store: { game: { seats } },
      standings,
    };
    expect(context.standings()).toEqual(["Levi:3", "Sam:5"]);
  });

  it("is empty before results", () => {
    const context = {
      resultsSnapshot: null,
      $store: { game: { seats } },
      standings,
    };
    expect(context.standings()).toEqual([]);
  });
});

describe("stopKeyActions", () => {
  const STICK = { kind: "STICK" };
  function context(state: { darts: number } | null, finished = false) {
    return {
      ...stopKeyActions<{ darts: number }>(STICK, (each) => each.darts > 0),
      state: () => state,
      finished,
    } as unknown as { canStop(): boolean; stop(): Promise<void> };
  }

  it("opens once the folded state holds a dart, never when finished or unfolded", () => {
    expect(context({ darts: 1 }).canStop()).toBe(true);
    expect(context({ darts: 0 }).canStop()).toBe(false);
    expect(context({ darts: 1 }, true).canStop()).toBe(false);
    expect(context(null).canStop()).toBe(false);
  });

  it("records the action through the engine only while open", async () => {
    vi.mocked(playCommitDart).mockClear();
    const closed = context({ darts: 0 });
    await closed.stop.call(closed as never);
    expect(playCommitDart).not.toHaveBeenCalled();
    const open = context({ darts: 2 });
    await open.stop.call(open as never);
    expect(playCommitDart).toHaveBeenCalledWith(open, STICK);
  });
});

describe("throwerMarksBar", () => {
  const seat = { participantRef: "p2", sideKey: "B", marks: [3, 1, 0] };
  const bar = throwerMarksBar<typeof seat>({
    loading: 3,
    what: "beds",
    closed: (each) => each.marks.filter((marks) => marks >= 3).length,
    cellLabel: (_each, index) => String(index + 1),
  });
  const context = (folded: boolean) => ({
    state: () =>
      folded ? { activeParticipantRef: "p2", seats: [seat] } : null,
    $store: { game: { seats: [{ participantRef: "p2", displayName: "Sam" }] } },
  });

  it("reads the thrower's closed slots, caption and cells", () => {
    const ctx = context(true);
    expect(bar.targetLabel.call(ctx)).toBe("1/3");
    expect(bar.targetCaption.call(ctx)).toBe("Sam's beds · 2 to close");
    expect(bar.ladder.call(ctx).map((cell) => cell.state)).toEqual([
      "closed",
      "current",
      "ahead",
    ]);
  });

  it("is blank, with loading cells, before the state folds", () => {
    const ctx = context(false);
    expect(bar.targetLabel.call(ctx)).toBe("");
    expect(bar.targetCaption.call(ctx)).toBe("");
    expect(bar.ladder.call(ctx).map((cell) => cell.state)).toEqual([
      "loading",
      "loading",
      "loading",
    ]);
  });
});
