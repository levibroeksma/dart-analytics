import { describe, it, expect, vi } from "vitest";

vi.mock("@client/api/sessions");
vi.mock("@lib/game/play-lifecycle", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  playUploadAndCompleteSession: vi.fn(
    async (
      ctx: { resultsSnapshot: unknown; engine: { state(): unknown } },
      build: (state: unknown) => unknown,
    ) => {
      ctx.resultsSnapshot = build(ctx.engine.state());
    },
  ),
}));

import {
  numberBullMissBoardPlay,
  seatRaceBoardPlay,
  seatRaceResults,
  storeFoldedState,
} from "@lib/game/seat-race-play";
import { numberBullMissTapActions } from "@lib/game/marks-play.data";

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
