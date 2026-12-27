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
import { followTheLeaderPlay } from "@lib/game/follow-the-leader-play.data";
import { highAndLowPlay } from "@lib/game/high-and-low-play.data";
import { knockoutPlay } from "@lib/game/knockout-play.data";
import { oversPlay } from "@lib/game/overs-play.data";
import { steeplechasePlay } from "@lib/game/steeplechase-play.data";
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
  livesLabelFor(seatRef: string): string;
  strikesLabelFor(seatRef: string): string;
  targetLabel(): string;
  targetCaption(): string;
  courseFence(index: number): boolean;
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

  it("counts lives and strikes against the chosen number", () => {
    const low: Shot[] = [MISS, MISS, MISS];
    const high: Shot[] = [T20, MISS, MISS];
    const overs = { lives: 5, direction: "UNDER" };
    const under = page(oversPlay(), "OVERS_V2", overs, [high, low, low]);
    expect(under.subtitle()).toBe("Round 2 · Under your last visit");
    expect(under.livesLabelFor("p1")).toBe("5/5");
    const knockout = {
      strikes: 5,
      equalScore: "STRIKE",
      targetFrom: "LAST_VISIT",
    };
    const strict = page(knockoutPlay(), "KNOCKOUT_V2", knockout, [high, low]);
    expect(strict.targetCaption()).toBe("Beat it");
    expect(strict.strikesLabelFor("p2")).toBe("1/5");
    const ties = { lives: 7, equalScore: "BEATS" };
    const first = page(highAndLowPlay(), "HIGH_AND_LOW_V2", ties, [high]);
    expect(first.targetCaption()).toBe("Match or beat it");
  });

  it("names what clears a Steeplechase number, and counts its visits", () => {
    const course = {
      fences: 7,
      clearWith: "ANY_SINGLE",
      visitsPerNumber: 4,
      finish: "EITHER_BULL",
    };
    const chase = page(steeplechasePlay(), "STEEPLECHASE_V2", course, [
      [MISS, MISS, MISS],
    ]);
    expect(chase.strikesLabelFor("p1")).toBe("1/4");
    expect(chase.targetCaption()).toBe("Any single clears");
    const fences = (settings: object) =>
      Array.from({ length: 21 }, (_, index) =>
        page(steeplechasePlay(), "STEEPLECHASE_V2", settings).courseFence(
          index,
        ),
      ).filter(Boolean);
    expect(fences(course)).toHaveLength(7);
    expect(fences({ ...course, fences: 2 })).toHaveLength(2);
  });

  it("asks for any ring of the leader's number in Follow the Leader", () => {
    const settings = { lives: 5, match: "ANY_RING", offHand: "EVERY_TARGET" };
    const follow = page(
      followTheLeaderPlay(),
      "FOLLOW_THE_LEADER_V2",
      settings,
      [[T20]],
    );
    expect(follow.targetLabel()).toBe("Any 20");
  });

  it.each([
    [
      "FOLLOW_THE_LEADER_V2",
      followTheLeaderPlay,
      { lives: 5, match: "ANY_RING", offHand: "EVERY_TARGET" },
      { lives: 5, match: "ANY_RING", off_hand: "EVERY_TARGET" },
    ],
    [
      "HIGH_AND_LOW_V2",
      highAndLowPlay,
      { lives: 7, equalScore: "BEATS" },
      { lives: 7, equal_score: "BEATS" },
    ],
    [
      "KNOCKOUT_V2",
      knockoutPlay,
      { strikes: 5, equalScore: "STRIKE", targetFrom: "LAST_VISIT" },
      { strikes: 5, equal_score: "STRIKE", target_from: "LAST_VISIT" },
    ],
    [
      "OVERS_V2",
      oversPlay,
      { lives: 5, direction: "UNDER" },
      { lives: 5, direction: "UNDER" },
    ],
    [
      "STEEPLECHASE_V2",
      steeplechasePlay,
      {
        fences: 7,
        clearWith: "ANY_SINGLE",
        visitsPerNumber: 4,
        finish: "EITHER_BULL",
      },
      {
        fences: 7,
        clear_with: "ANY_SINGLE",
        visits_per_number: 4,
        finish: "EITHER_BULL",
      },
    ],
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
