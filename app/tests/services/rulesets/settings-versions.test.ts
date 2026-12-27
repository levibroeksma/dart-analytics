import { describe, expect, it } from "vitest";
import { aceV2Validator } from "@services/rulesets/ace/ace.validator";
import { blackjackDartsV2Validator } from "@services/rulesets/blackjack-darts/blackjack-darts.validator";
import { bull500V3Validator } from "@services/rulesets/bull-500/bull-500.validator";
import { fivesV2Validator } from "@services/rulesets/fives/fives.validator";
import { goldHuntV2Validator } from "@services/rulesets/gold-hunt/gold-hunt.validator";
import { gotchaV2Validator } from "@services/rulesets/gotcha/gotcha.validator";
import { indy500V2Validator } from "@services/rulesets/indy-500/indy-500.validator";
import { neighboursV2Validator } from "@services/rulesets/neighbours/neighbours.validator";
import { followTheLeaderV2Validator } from "@services/rulesets/follow-the-leader/follow-the-leader.validator";
import { highAndLowV2Validator } from "@services/rulesets/high-and-low/high-and-low.validator";
import { knockoutV2Validator } from "@services/rulesets/knockout/knockout.validator";
import { oversV2Validator } from "@services/rulesets/overs/overs.validator";
import { steeplechaseV2Validator } from "@services/rulesets/steeplechase/steeplechase.validator";
import { battleshipDartsV2Validator } from "@services/rulesets/battleship-darts/battleship-darts.validator";
import { bingoDartsV2Validator } from "@services/rulesets/bingo-darts/bingo-darts.validator";
import { castleV2Validator } from "@services/rulesets/castle/castle.validator";
import { mulliganV2Validator } from "@services/rulesets/mulligan/mulligan.validator";
import { noughtsAndCrossesV2Validator } from "@services/rulesets/noughts-and-crosses/noughts-and-crosses.validator";
import { prisonerV2Validator } from "@services/rulesets/prisoner/prisoner.validator";
import { scramV2Validator } from "@services/rulesets/scram/scram.validator";
import { shootOutV2Validator } from "@services/rulesets/shoot-out/shoot-out.validator";
import { shoveHapennyV2Validator } from "@services/rulesets/shove-hapenny/shove-hapenny.validator";
import { warfareV2Validator } from "@services/rulesets/warfare/warfare.validator";
import { englishCricketV2Validator } from "@services/rulesets/english-cricket/english-cricket.validator";
import { hareAndHoundsV2Validator } from "@services/rulesets/hare-and-hounds/hare-and-hounds.validator";
import { golfDartsV2Validator } from "@services/rulesets/golf-darts/golf-darts.validator";
import { dolfV2Validator } from "@services/rulesets/dolf/dolf.validator";
import { footballDartsV2Validator } from "@services/rulesets/football-darts/football-darts.validator";
import { tennisDartsV2Validator } from "@services/rulesets/tennis-darts/tennis-darts.validator";
import { bowlsDartsV2Validator } from "@services/rulesets/bowls-darts/bowls-darts.validator";
import { lawnDartsV2Validator } from "@services/rulesets/lawn-darts/lawn-darts.validator";
import { snookerDartsV2Validator } from "@services/rulesets/snooker-darts/snooker-darts.validator";
import { getRulesetValidator } from "@services/rulesets/registry";
import type { RulesetValidator } from "@services/interfaces";

const VALIDATORS: Record<string, RulesetValidator> = {
  ACE_V2: aceV2Validator,
  BLACKJACK_DARTS_V2: blackjackDartsV2Validator,
  BULL_500_V3: bull500V3Validator,
  FIVES_V2: fivesV2Validator,
  GOLD_HUNT_V2: goldHuntV2Validator,
  GOTCHA_V2: gotchaV2Validator,
  INDY_500_V2: indy500V2Validator,
  NEIGHBOURS_V2: neighboursV2Validator,
  FOLLOW_THE_LEADER_V2: followTheLeaderV2Validator,
  HIGH_AND_LOW_V2: highAndLowV2Validator,
  KNOCKOUT_V2: knockoutV2Validator,
  OVERS_V2: oversV2Validator,
  STEEPLECHASE_V2: steeplechaseV2Validator,
  BATTLESHIP_DARTS_V2: battleshipDartsV2Validator,
  BINGO_DARTS_V2: bingoDartsV2Validator,
  CASTLE_V2: castleV2Validator,
  MULLIGAN_V2: mulliganV2Validator,
  NOUGHTS_AND_CROSSES_V2: noughtsAndCrossesV2Validator,
  PRISONER_V2: prisonerV2Validator,
  SCRAM_V2: scramV2Validator,
  SHOOT_OUT_V2: shootOutV2Validator,
  SHOVE_HAPENNY_V2: shoveHapennyV2Validator,
  WARFARE_V2: warfareV2Validator,
  ENGLISH_CRICKET_V2: englishCricketV2Validator,
  HARE_AND_HOUNDS_V2: hareAndHoundsV2Validator,
  GOLF_DARTS_V2: golfDartsV2Validator,
  DOLF_V2: dolfV2Validator,
  FOOTBALL_DARTS_V2: footballDartsV2Validator,
  TENNIS_DARTS_V2: tennisDartsV2Validator,
  BOWLS_DARTS_V2: bowlsDartsV2Validator,
  LAWN_DARTS_V2: lawnDartsV2Validator,
  SNOOKER_DARTS_V2: snookerDartsV2Validator,
};

const visitTotals = new Set([
  "GOTCHA_V2",
  "HIGH_AND_LOW_V2",
  "KNOCKOUT_V2",
  "OVERS_V2",
]);

/** Whether a version's validator takes a config under every pair the version supports. */
function accepts(key: string, config: unknown): boolean[] {
  const recreational = visitTotals.has(key) ? "QUICK_SCORE" : "DETAILED_DARTS";
  return [
    ["RECREATIONAL", recreational],
    ["ANALYTICS", "VISUAL_BOARD"],
  ].map(
    ([captureModeKey, inputModeKey]) =>
      VALIDATORS[key].validateConfig({
        config,
        captureModeKey,
        inputModeKey,
      }).valid,
  );
}

const ACE = { rounds: 8, draw_seed: 42, equal_totals: "EXTRA_ROUND" };
const BULL = {
  target: 1000,
  live_number: "19_20",
  duration_type: "UNTIMED",
  duration_value: null,
};
const FIVES = { target: 101, finish: "REACH", off_board: "ZERO" };
const GOLD = {
  rounds: 10,
  target: 181,
  gold_per_hit: 3,
  equal_gold: "EXTRA_ROUND",
};
const GOTCHA = { target: 501, finish: "DOUBLE", kill: "SKIP_TURN" };
const FOLLOW = { lives: 5, match: "ANY_RING", off_hand: "EVERY_TARGET" };
const HIGH = { lives: 7, equal_score: "BEATS" };
const KNOCKOUT = {
  strikes: 5,
  equal_score: "STRIKE",
  target_from: "LAST_VISIT",
};
const OVERS = { lives: 5, direction: "UNDER" };
const STEEPLECHASE = {
  fences: 7,
  clear_with: "ANY_SINGLE",
  visits_per_number: 4,
  finish: "EITHER_BULL",
};
const BINGO = {
  cards: [
    [1, 2, 3, 4, 5, 6],
    [1, 2, 3, 4, 5, 6],
  ],
  order: "AS_DEALT",
};
const CASTLE = { bricks: 20, finish_on_bull: true, seat_numbers: [20, 5] };
const MULLIGAN = {
  numbers: [1, 2, 3, 4, 5, 6],
  marks_with: "DOUBLE_OR_TREBLE",
  marks_to_close: 2,
  order: "ANY",
};
const PRISONER = { darts: 3, advance_with: "DOUBLE" };
const SCRAM = { targets: "HIGH", marks_to_close: 3, closing_order: "IN_ORDER" };
const SHOVE = { beds: 15, surplus: "LOST" };
const WARFARE = {
  soldiers: 10,
  lives: 3,
  hits: "DOUBLE_TREBLE",
  player_army: "TOP",
};
const INDY = { target: 250, pit_interval: 50, pit_stop: 20 };

const CRICKET = {
  wickets: 5,
  run_threshold: 30,
  second_innings: "STOPS_WHEN_WON",
};
const HARE = { hare_start: 20, hound_start: 9, move_on_with: "DOUBLE" };
describe("settings versions — registry", () => {
  it.each(Object.entries(VALIDATORS))("serves %s", (key, validator) => {
    expect(getRulesetValidator(key)).toBe(validator);
  });
});

describe("settings versions — validateConfig", () => {
  it.each([
    ["ACE_V2", ACE],
    ["BLACKJACK_DARTS_V2", { rounds: 10 }],
    ["BULL_500_V3", BULL],
    ["FIVES_V2", FIVES],
    ["GOLD_HUNT_V2", GOLD],
    ["GOTCHA_V2", GOTCHA],
    ["INDY_500_V2", INDY],
    ["INDY_500_V2", { ...INDY, pit_stop: "BULL" }],
    ["NEIGHBOURS_V2", { bulls: "PICKS_ONLY" }],
    ["FOLLOW_THE_LEADER_V2", FOLLOW],
    ["HIGH_AND_LOW_V2", HIGH],
    ["KNOCKOUT_V2", KNOCKOUT],
    ["OVERS_V2", OVERS],
    ["BINGO_DARTS_V2", BINGO],
    ["CASTLE_V2", CASTLE],
    ["MULLIGAN_V2", MULLIGAN],
    ["SCRAM_V2", SCRAM],
    ["SHOOT_OUT_V2", { bull: true }],
    ["SHOVE_HAPENNY_V2", SHOVE],
    ["WARFARE_V2", WARFARE],
    ["ENGLISH_CRICKET_V2", CRICKET],
    ["HARE_AND_HOUNDS_V2", HARE],
    ["GOLF_DARTS_V2", { holes: 18, inner_single: 3 }],
    ["DOLF_V2", { holes: "BACK_NINE", bull_bonus: false }],
    ["FOOTBALL_DARTS_V2", { goals_to_win: 20, off_board: "LOSES_BALL" }],
    ["TENNIS_DARTS_V2", { sets: 3, aces: false }],
    ["BOWLS_DARTS_V2", { target: 99, scoring: "THREE_AND_ONE" }],
    ["LAWN_DARTS_V2", { play_to: 9 }],
    ["SNOOKER_DARTS_V2", { reds: 6 }],
  ])("%s takes %o", (key, config) => {
    expect(accepts(key, config)).toEqual([true, true]);
  });

  it.each([
    ["ACE_V2", { ...ACE, equal_totals: "DRAW" }],
    ["ACE_V2", { ...ACE, rounds: 13 }],
    ["BLACKJACK_DARTS_V2", { rounds: 11 }],
    ["BLACKJACK_DARTS_V2", { rounds: 0 }],
    ["BLACKJACK_DARTS_V2", {}],
    ["BULL_500_V3", { ...BULL, target: 400 }],
    ["BULL_500_V3", { ...BULL, live_number: 20 }],
    ["BULL_500_V3", { ...BULL, duration_value: 10 }],
    ["FIVES_V2", { ...FIVES, target: 50 }],
    ["FIVES_V2", { ...FIVES, off_board: "BUST" }],
    ["GOLD_HUNT_V2", { ...GOLD, equal_gold: "SHARED" }],
    ["GOTCHA_V2", { ...GOTCHA, target: 201 }],
    ["GOTCHA_V2", { target: 301 }],
    ["INDY_500_V2", { ...INDY, pit_stop: 21 }],
    ["INDY_500_V2", { ...INDY, pit_interval: 25 }],
    ["NEIGHBOURS_V2", {}],
    ["FOLLOW_THE_LEADER_V2", { ...FOLLOW, lives: 4 }],
    ["FOLLOW_THE_LEADER_V2", { lives: 3 }],
    ["HIGH_AND_LOW_V2", { ...HIGH, lives: 4 }],
    ["HIGH_AND_LOW_V2", { lives: 3 }],
    ["KNOCKOUT_V2", { ...KNOCKOUT, strikes: 0 }],
    ["KNOCKOUT_V2", { ...KNOCKOUT, strikes: 6 }],
    ["OVERS_V2", { ...OVERS, lives: 4 }],
    ["OVERS_V2", { ...OVERS, direction: "UP" }],
    ["STEEPLECHASE_V2", { ...STEEPLECHASE, fences: 3 }],
    ["STEEPLECHASE_V2", { ...STEEPLECHASE, visits_per_number: 5 }],
    ["NEIGHBOURS_V2", { bulls: "PICKS_ONLY", extra: 1 }],
    ["BATTLESHIP_DARTS_V2", { fleet: "LARGE" }],
    ["BINGO_DARTS_V2", { ...BINGO, order: "SORTED" }],
    [
      "BINGO_DARTS_V2",
      {
        ...BINGO,
        cards: [
          [1, 2, 3, 4],
          [5, 6, 7, 8],
        ],
      },
    ],
    [
      "BINGO_DARTS_V2",
      {
        ...BINGO,
        cards: [
          [1, 1, 2, 3, 4],
          [5, 6, 7, 8, 9],
        ],
      },
    ],
    ["CASTLE_V2", { ...CASTLE, bricks: 12 }],
    ["CASTLE_V2", { ...CASTLE, seat_numbers: [5, 5] }],
    ["MULLIGAN_V2", { ...MULLIGAN, marks_to_close: 1 }],
    ["NOUGHTS_AND_CROSSES_V2", { grid: "SINGLES" }],
    ["PRISONER_V2", { ...PRISONER, advance_with: "TREBLE" }],
    ["SCRAM_V2", { ...SCRAM, marks_to_close: 4 }],
    ["SHOOT_OUT_V2", {}],
    ["SHOVE_HAPENNY_V2", { ...SHOVE, beds: 12 }],
    ["WARFARE_V2", { ...WARFARE, lives: 2 }],
    ["ENGLISH_CRICKET_V2", { ...CRICKET, wickets: 6 }],
    ["ENGLISH_CRICKET_V2", { wickets: 10, run_threshold: 40 }],
    ["HARE_AND_HOUNDS_V2", { ...HARE, hound_start: 14 }],
    ["GOLF_DARTS_V2", { holes: 10, inner_single: 3 }],
    ["DOLF_V2", { holes: 20, bull_bonus: true }],
    ["FOOTBALL_DARTS_V2", { goals_to_win: 21, off_board: "NOTHING" }],
    ["TENNIS_DARTS_V2", { sets: 1 }],
    ["BOWLS_DARTS_V2", { target: 100, scoring: "CLOSEST" }],
    ["LAWN_DARTS_V2", { play_to: 12 }],
    ["SNOOKER_DARTS_V2", { reds: 10 }],
  ])("%s refuses %o", (key, config) => {
    expect(accepts(key, config)).toEqual([false, false]);
  });

  it.each([
    ["STEEPLECHASE_V2", STEEPLECHASE],
    ["BATTLESHIP_DARTS_V2", { fleet: "SMALL" }],
    ["NOUGHTS_AND_CROSSES_V2", { grid: "TREBLES" }],
    ["PRISONER_V2", PRISONER],
    ["GOLF_DARTS_V2", { holes: 9, inner_single: 4 }],
  ])("%s takes its settings with a dart board only", (key, config) => {
    expect(accepts(key, config)).toEqual([false, true]);
  });
});
