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
import { battleshipDartsPlay } from "@lib/game/battleship-darts-play.data";
import { castlePlay } from "@lib/game/castle-play.data";
import { mulliganPlay } from "@lib/game/mulligan-play.data";
import { noughtsAndCrossesPlay } from "@lib/game/noughts-and-crosses-play.data";
import { prisonerPlay } from "@lib/game/prisoner-play.data";
import { scramPlay } from "@lib/game/scram-play.data";
import { shootOutPlay } from "@lib/game/shoot-out-play.data";
import { shoveHapennyPlay } from "@lib/game/shove-hapenny-play.data";
import { warfarePlay } from "@lib/game/warfare-play.data";
import { englishCricketPlay } from "@lib/game/english-cricket-play.data";
import { hareAndHoundsPlay } from "@lib/game/hare-and-hounds-play.data";
import { golfDartsPlay } from "@lib/game/golf-darts-play.data";
import { dolfPlay } from "@lib/game/dolf-play.data";
import { footballDartsPlay } from "@lib/game/football-darts-play.data";
import { tennisDartsPlay } from "@lib/game/tennis-darts-play.data";
import { bowlsDartsPlay } from "@lib/game/bowls-darts-play.data";
import { lawnDartsPlay } from "@lib/game/lawn-darts-play.data";
import { snookerDartsPlay } from "@lib/game/snooker-darts-play.data";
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
  bullInPlay(): boolean;
  toWinLabelFor(seatRef: string): string;
  marksOn(target: number): number;
  soldiersLabelFor(seatRef: string): string;
  marksToClose(): number;
  gapLabelFor(seatRef: string): string;
  holeLabelFor(seatRef: string): string;
  endCaption(): string;
  previewSegments(): { status: string }[];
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

  it("asks a full Castle for a bull", () => {
    const settings = { bricks: 10, finishOnBull: true, seatNumbers: [20, 5] };
    const wall: Shot[] = [T20, T20, T20];
    const other: Shot[] = [MISS, MISS, MISS];
    const castle = page(castlePlay(), "CASTLE_V2", settings, [wall, other]);
    expect(castle.toWinLabelFor("p1")).toBe("1");
    const full = page(castlePlay(), "CASTLE_V2", settings, [
      wall,
      other,
      [T20, MISS, MISS],
    ]);
    expect(full.toWinLabelFor("p1")).toBe("Bull");
  });

  it("puts the bull in play in Shoot Out", () => {
    const bull = page(shootOutPlay(), "SHOOT_OUT_V2", { bull: true });
    expect(bull.bullInPlay()).toBe(true);
    expect(bull.subtitle()).toBe("21 open");
    const numbers = page(shootOutPlay(), "SHOOT_OUT_V2", { bull: false });
    expect(numbers.bullInPlay()).toBe(false);
  });

  it("counts Scram's marks on the chosen targets", () => {
    const settings = {
      targets: "HIGH",
      marksToClose: 3,
      closingOrder: "IN_ORDER",
    };
    const scram = page(scramPlay(), "SCRAM_V2", settings, [
      [[15, "DOUBLE"], [16, "TREBLE"], MISS],
    ]);
    expect(scram.marksOn(15)).toBe(2);
    expect(scram.marksOn(16)).toBe(0);
  });

  it("counts lives left when a Warfare soldier has several", () => {
    const settings = {
      soldiers: 10,
      lives: 3,
      hits: "DOUBLE_TREBLE",
      playerArmy: "TOP",
    };
    const war = page(warfarePlay(), "WARFARE_V2", settings, [
      [[3, "DOUBLE"], [3, "OUTER_SINGLE"], MISS],
    ]);
    expect(war.subtitle()).toBe("TOP 30 lives · BOTTOM 28 lives");
    expect(war.soldiersLabelFor("p2")).toBe("10");
    expect(war.previewSegments().map((dart) => dart.status)).toEqual([
      "hit",
      "miss",
      "miss",
    ]);
  });

  it("measures the Hare and Hounds gap from the Hound's start, and hits on doubles", () => {
    const rules = { hareStart: 20, houndStart: 9, moveOnWith: "DOUBLE" };
    const chase = page(hareAndHoundsPlay(), "HARE_AND_HOUNDS_V2", rules, [
      [T20, [20, "DOUBLE"], MISS],
    ]);
    expect(chase.gapLabelFor("p2")).toBe("4");
    expect(chase.previewSegments().map((dart) => dart.status)).toEqual([
      "miss",
      "hit",
      "miss",
    ]);
  });

  it("names the round of holes in Golf and DOLF", () => {
    const golf = page(golfDartsPlay(), "GOLF_DARTS_V2", {
      holes: 18,
      innerSingle: 3,
    });
    expect(golf.subtitle()).toBe("18 holes · Lowest wins");
    expect(golf.holeLabelFor("p1")).toBe("1/18");
    const nine = (holes: string) =>
      page(dolfPlay(), "DOLF_V2", { holes, bullBonus: true });
    expect(nine("BACK_NINE").subtitle()).toBe("Holes 11–19 · Lowest wins");
    expect(nine("BACK_NINE").holeLabelFor("p1")).toBe("11/19");
    expect(nine("ALL").subtitle()).toBe("20 holes · Lowest wins");
  });

  it("names the Lawn Darts total and who leads a Bowls end", () => {
    const lawn = page(lawnDartsPlay(), "LAWN_DARTS_V2", { playTo: 9 });
    expect(lawn.subtitle()).toBe("Round 1 · Exactly 9");
    const bowls = page(
      bowlsDartsPlay(),
      "BOWLS_DARTS_V2",
      { target: 21, scoring: "THREE_AND_ONE" },
      [
        [[14, "OUTER_SINGLE"]],
        [
          [14, "OUTER_SINGLE"],
          [11, "OUTER_SINGLE"],
        ],
      ],
    );
    expect(bowls.endCaption()).toBe("Holding · p2 +4");
  });

  it("asks Prisoner for the double of the number", () => {
    const prisoner = page(prisonerPlay(), "PRISONER_V2", {
      darts: 3,
      advanceWith: "DOUBLE",
    });
    expect(prisoner.subtitle()).toBe("TARGET: Double 1");
  });

  it("closes a Mulligan number after the chosen marks", () => {
    const mulligan = page(mulliganPlay(), "MULLIGAN_V2", {
      numbers: [20, 19, 18, 17, 16, 15],
      marksWith: "DOUBLE_OR_TREBLE",
      marksToClose: 2,
      order: "ANY",
    });
    expect(mulligan.marksToClose()).toBe(2);
  });

  it.each([
    [
      "BATTLESHIP_DARTS_V2",
      battleshipDartsPlay,
      { fleet: "SMALL" },
      { fleet: "SMALL" },
    ],
    [
      "MULLIGAN_V2",
      mulliganPlay,
      {
        numbers: [1, 2, 3, 4, 5, 6],
        marksWith: "DOUBLE_OR_TREBLE",
        marksToClose: 2,
        order: "ANY",
      },
      {
        numbers: [1, 2, 3, 4, 5, 6],
        marks_with: "DOUBLE_OR_TREBLE",
        marks_to_close: 2,
        order: "ANY",
      },
    ],
    [
      "NOUGHTS_AND_CROSSES_V2",
      noughtsAndCrossesPlay,
      { grid: "TREBLES" },
      { grid: "TREBLES" },
    ],
    [
      "SCRAM_V2",
      scramPlay,
      { targets: "HIGH", marksToClose: 3, closingOrder: "IN_ORDER" },
      { targets: "HIGH", marks_to_close: 3, closing_order: "IN_ORDER" },
    ],
    ["SHOOT_OUT_V2", shootOutPlay, { bull: true }, { bull: true }],
    [
      "SHOVE_HAPENNY_V2",
      shoveHapennyPlay,
      { beds: 15, surplus: "LOST" },
      { beds: 15, surplus: "LOST" },
    ],
    [
      "WARFARE_V2",
      warfarePlay,
      { soldiers: 10, lives: 3, hits: "DOUBLE_TREBLE", playerArmy: "BOTTOM" },
      { soldiers: 10, lives: 3, hits: "DOUBLE_TREBLE", player_army: "BOTTOM" },
    ],
    [
      "PRISONER_V2",
      prisonerPlay,
      { darts: 3, advanceWith: "DOUBLE" },
      { darts: 3, advance_with: "DOUBLE" },
    ],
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
    [
      "ENGLISH_CRICKET_V2",
      englishCricketPlay,
      { wickets: 5, runThreshold: 30, secondInnings: "STOPS_WHEN_WON" },
      { wickets: 5, run_threshold: 30, second_innings: "STOPS_WHEN_WON" },
    ],
    [
      "HARE_AND_HOUNDS_V2",
      hareAndHoundsPlay,
      { hareStart: 20, houndStart: 9, moveOnWith: "DOUBLE" },
      { hare_start: 20, hound_start: 9, move_on_with: "DOUBLE" },
    ],
    [
      "GOLF_DARTS_V2",
      golfDartsPlay,
      { holes: 18, innerSingle: 4 },
      { holes: 18, inner_single: 4 },
    ],
    [
      "DOLF_V2",
      dolfPlay,
      { holes: "BACK_NINE", bullBonus: false },
      { holes: "BACK_NINE", bull_bonus: false },
    ],
    [
      "FOOTBALL_DARTS_V2",
      footballDartsPlay,
      { goalsToWin: 3, offBoard: "LOSES_BALL" },
      { goals_to_win: 3, off_board: "LOSES_BALL" },
    ],
    [
      "TENNIS_DARTS_V2",
      tennisDartsPlay,
      { sets: 3, aces: false },
      { sets: 3, aces: false },
    ],
    [
      "BOWLS_DARTS_V2",
      bowlsDartsPlay,
      { target: 15, scoring: "EXACT" },
      { target: 15, scoring: "EXACT" },
    ],
    ["LAWN_DARTS_V2", lawnDartsPlay, { playTo: 9 }, { play_to: 9 }],
    ["SNOOKER_DARTS_V2", snookerDartsPlay, { reds: 6 }, { reds: 6 }],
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
