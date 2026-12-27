import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@client/api/sessions");
vi.mock("@lib/game/play-lifecycle", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@lib/game/play-lifecycle")>()),
  runPlayAgain: vi.fn(),
}));

import { runPlayAgain } from "@lib/game/play-lifecycle";
import { acePlay } from "@lib/game/ace-play.data";
import { blackjackDartsPlay } from "@lib/game/blackjack-darts-play.data";
import { bull500Play } from "@lib/game/bull-500-play.data";
import { fivesPlay } from "@lib/game/fives-play.data";
import { goldHuntPlay } from "@lib/game/gold-hunt-play.data";
import { gotchaPlay } from "@lib/game/gotcha-play.data";
import { indy500Play } from "@lib/game/indy-500-play.data";
import { neighboursPlay } from "@lib/game/neighbours-play.data";
import type { TurnFact } from "@modules/types";

const SEATS = ["p1", "p2"].map((participantRef, index) => ({
  participantRef,
  displayName: participantRef,
  sideKey: "AB"[index],
  participantTypeKey: index === 0 ? "PLAYER" : "GUEST",
}));

type Zone = "OUTER_SINGLE" | "TREBLE" | "DOUBLE" | "MISS";
type Shot = readonly [number | null, Zone];
const RING = { OUTER_SINGLE: 1, DOUBLE: 2, TREBLE: 3, MISS: 0 };
const MISS: Shot = [null, "MISS"];

/** Closed visits in seat order, one list of shots per visit. */
const turnsOf = (visits: readonly (readonly Shot[])[]): TurnFact[] =>
  visits.map((shots, index) => {
    const darts = shots.map(([hitTargetNumber, hitZoneKey], dart) => ({
      sequence: dart + 1,
      intendedTargetNumber: null,
      intendedZoneKey: null,
      hitTargetNumber,
      hitZoneKey,
      score: (hitTargetNumber ?? 0) * RING[hitZoneKey],
      locationX: null,
      locationY: null,
    }));
    return {
      clientKey: `t${index + 1}`,
      stageClientKey: "s1",
      participantRef: SEATS[index % 2].participantRef,
      sequence: index + 1,
      totalScore: darts.reduce((sum, dart) => sum + dart.score, 0),
      completedAt: "2026-12-27T10:00:00.000Z",
      kept: false,
      darts,
    } as unknown as TurnFact;
  });

/** The members of a play page these cases read, bound to its own context. */
type StoredPage = {
  subtitle(): string;
  playAgain(): Promise<void>;
  pitLabelFor(seatRef: string): string;
  roundLabelFor(seatRef: string): string;
};

/** A play page over a stored session of `rulesetVersionKey`. */
function page(
  play: object,
  rulesetVersionKey: string,
  settings: object,
  visits: readonly (readonly Shot[])[] = [],
  seats = SEATS,
) {
  return {
    ...play,
    $store: {
      game: {
        rulesetVersionKey,
        configSnapshot: { ...settings, seats },
        seats,
        stages: [
          {
            clientKey: "s1",
            stageTypeKey: "LEG",
            parentClientKey: null,
            sequence: 1,
          },
        ],
        turns: turnsOf(visits),
      },
    },
  } as unknown as StoredPage;
}

const T20: Shot = [20, "TREBLE"];

beforeEach(() => vi.clearAllMocks());

describe("play pages under the settings versions", () => {
  it("names the chosen target and finish in the subtitle", () => {
    const gotcha = { target: 501, finish: "DOUBLE", kill: "RESET" };
    expect(page(gotchaPlay(), "GOTCHA_V2", gotcha).subtitle()).toBe(
      "Exactly 501 · Double finish",
    );
    const fives = { target: 101, finish: "REACH", offBoard: "ZERO" };
    expect(page(fivesPlay(), "FIVES_V2", fives).subtitle()).toBe(
      "First to 101",
    );
    const bull = {
      target: 1000,
      liveNumber: "19_20",
      durationType: "UNTIMED",
      durationValue: null,
    };
    expect(
      page(
        bull500Play(),
        "BULL_500_V3",
        bull,
        [],
        SEATS.slice(0, 1),
      ).subtitle(),
    ).toBe("Bull, then 19/20 · First to 1000");
  });

  it("labels an owed Indy 500 pit stop with the chosen double", () => {
    const race = { target: 250, pitInterval: 50, pitStop: 20 };
    const indy = page(indy500Play(), "INDY_500_V2", race, [[T20, MISS, MISS]]);
    expect(indy.subtitle()).toBe("Exactly 250 · Pit stop every 50");
    expect(indy.pitLabelFor("p1")).toBe("D20");
    expect(indy.pitLabelFor("p2")).toBe("Clear");
  });

  it("counts Blackjack rounds and the rounds each seat has won", () => {
    const blackjack = page(blackjackDartsPlay(), "BLACKJACK_DARTS_V2", {
      rounds: 3,
    });
    expect(blackjack.subtitle()).toBe("Round 1 of 3 · 0–0");
  });

  it("names the extra round once Ace and Gold Hunt end level", () => {
    const missed = (visits: number) =>
      Array.from({ length: visits }, () => [MISS, MISS, MISS]);
    const ace = page(
      acePlay(),
      "ACE_V2",
      { rounds: 3, drawSeed: 1, equalTotals: "EXTRA_ROUND" },
      missed(6),
    );
    expect(ace.subtitle()).toBe("Extra round 1");
    const gold = page(
      goldHuntPlay(),
      "GOLD_HUNT_V2",
      { rounds: 5, target: 181, goldPerHit: 3, equalGold: "EXTRA_ROUND" },
      missed(10),
    );
    expect(gold.roundLabelFor("p1")).toBe("Extra");
  });

  it.each([
    [
      "GOTCHA_V2",
      gotchaPlay,
      { target: 501, finish: "DOUBLE", kill: "SKIP_TURN" },
      { target: 501, finish: "DOUBLE", kill: "SKIP_TURN" },
    ],
    [
      "FIVES_V2",
      fivesPlay,
      { target: 101, finish: "REACH", offBoard: "ZERO" },
      { target: 101, finish: "REACH", off_board: "ZERO" },
    ],
    [
      "INDY_500_V2",
      indy500Play,
      { target: 250, pitInterval: 50, pitStop: 20 },
      { target: 250, pit_interval: 50, pit_stop: 20 },
    ],
    ["BLACKJACK_DARTS_V2", blackjackDartsPlay, { rounds: 3 }, { rounds: 3 }],
    [
      "NEIGHBOURS_V2",
      neighboursPlay,
      { bulls: "PICKS_ONLY" },
      { bulls: "PICKS_ONLY" },
    ],
  ] as const)(
    "%s plays again on its own version with every setting resent",
    async (key, play, settings, wire) => {
      const ctx = page(play(), key, settings);
      await ctx.playAgain();
      const [, , playedKey, , build] = vi.mocked(runPlayAgain).mock.calls[0];
      expect(playedKey).toBe(key);
      expect(build!({ ...settings, seats: SEATS } as never)).toEqual({
        snapshot: settings,
        wire,
      });
    },
  );

  it("draws fresh Ace targets when an ACE_V2 game is played again", async () => {
    const settings = { rounds: 3, drawSeed: 1, equalTotals: "EXTRA_ROUND" };
    await page(acePlay(), "ACE_V2", settings).playAgain();
    const [, , playedKey, , build] = vi.mocked(runPlayAgain).mock.calls[0];
    expect(playedKey).toBe("ACE_V2");
    const { wire } = build!({ ...settings, seats: SEATS } as never)!;
    expect(wire).toMatchObject({ rounds: 3, equal_totals: "EXTRA_ROUND" });
    expect(wire!.draw_seed).not.toBe(1);
  });
});
