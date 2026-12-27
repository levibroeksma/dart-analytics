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
const INDY = { target: 250, pit_interval: 50, pit_stop: 20 };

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
  ])("%s refuses %o", (key, config) => {
    expect(accepts(key, config)).toEqual([false, false]);
  });

  it("takes Steeplechase settings with a dart board only", () => {
    expect(accepts("STEEPLECHASE_V2", STEEPLECHASE)).toEqual([false, true]);
  });
});
