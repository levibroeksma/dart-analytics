import {
  doublesTrainingV2Validator,
  doublesTrainingV3Validator,
} from "@services/rulesets/doubles-training/doubles-training.validator";
import { describe, it, expect } from "vitest";
import { getRulesetValidator } from "@services/rulesets/registry";
import { mickeyMouseValidator } from "@services/rulesets/mickey-mouse/mickey-mouse.validator";
import { gotchaValidator } from "@services/rulesets/gotcha/gotcha.validator";
import { oversValidator } from "@services/rulesets/overs/overs.validator";
import { knockoutValidator } from "@services/rulesets/knockout/knockout.validator";
import { highAndLowValidator } from "@services/rulesets/high-and-low/high-and-low.validator";
import { shootOutValidator } from "@services/rulesets/shoot-out/shoot-out.validator";
import { scramValidator } from "@services/rulesets/scram/scram.validator";
import { steeplechaseValidator } from "@services/rulesets/steeplechase/steeplechase.validator";
import { mulliganValidator } from "@services/rulesets/mulligan/mulligan.validator";
import { bingoDartsValidator } from "@services/rulesets/bingo-darts/bingo-darts.validator";
import { shoveHapennyValidator } from "@services/rulesets/shove-hapenny/shove-hapenny.validator";
import { noughtsAndCrossesValidator } from "@services/rulesets/noughts-and-crosses/noughts-and-crosses.validator";
import { bowlsDartsValidator } from "@services/rulesets/bowls-darts/bowls-darts.validator";
import { lawnDartsValidator } from "@services/rulesets/lawn-darts/lawn-darts.validator";
import { snookerDartsValidator } from "@services/rulesets/snooker-darts/snooker-darts.validator";
import { battleshipDartsValidator } from "@services/rulesets/battleship-darts/battleship-darts.validator";
import { neighboursValidator } from "@services/rulesets/neighbours/neighbours.validator";
import { tennisDartsValidator } from "@services/rulesets/tennis-darts/tennis-darts.validator";
import { acesValidator } from "@services/rulesets/aces/aces.validator";
import { blackjackDartsValidator } from "@services/rulesets/blackjack-darts/blackjack-darts.validator";
import { pokerDartsValidator } from "@services/rulesets/poker-darts/poker-darts.validator";
import { indy500Validator } from "@services/rulesets/indy-500/indy-500.validator";
import { castleValidator } from "@services/rulesets/castle/castle.validator";
import { cricketV3Validator } from "@services/rulesets/cricket/cricket.validator";
import { tacticsV3Validator } from "@services/rulesets/tactics/tactics.validator";
import { englishCricketValidator } from "@services/rulesets/english-cricket/english-cricket.validator";
import { hareAndHoundsValidator } from "@services/rulesets/hare-and-hounds/hare-and-hounds.validator";
import { footballDartsValidator } from "@services/rulesets/football-darts/football-darts.validator";
import { warfareValidator } from "@services/rulesets/warfare/warfare.validator";
import { goldHuntValidator } from "@services/rulesets/gold-hunt/gold-hunt.validator";
import { golfDartsValidator } from "@services/rulesets/golf-darts/golf-darts.validator";
import { bowlingDartsValidator } from "@services/rulesets/bowling-darts/bowling-darts.validator";
import { dolfValidator } from "@services/rulesets/dolf/dolf.validator";
import {
  bobs27V2Validator,
  bobs27V3Validator,
} from "@services/rulesets/bobs27/bobs27.validator";
import {
  aroundTheClockV2Validator,
  aroundTheClockV3Validator,
  aroundTheClockV5Validator,
} from "@services/rulesets/around-the-clock/around-the-clock.validator";
import { scoreTrainingV2Validator } from "@services/rulesets/score-training/score-training.validator";

describe("getRulesetValidator", () => {
  it("returns the Score Training validator for SCORE_TRAINING_V1", () => {
    expect(getRulesetValidator("SCORE_TRAINING_V1")).toBeDefined();
  });

  it("returns the Score Training V2 validator for SCORE_TRAINING_V2", () => {
    expect(getRulesetValidator("SCORE_TRAINING_V2")).toBe(
      scoreTrainingV2Validator,
    );
  });

  it("returns the English Cricket validator for ENGLISH_CRICKET_V1", () => {
    expect(getRulesetValidator("ENGLISH_CRICKET_V1")).toBe(
      englishCricketValidator,
    );
  });

  it("returns the Hare and Hounds validator for HARE_AND_HOUNDS_V1", () => {
    expect(getRulesetValidator("HARE_AND_HOUNDS_V1")).toBe(
      hareAndHoundsValidator,
    );
  });

  it("returns the Football Darts validator for FOOTBALL_DARTS_V1", () => {
    expect(getRulesetValidator("FOOTBALL_DARTS_V1")).toBe(
      footballDartsValidator,
    );
  });

  it("returns the Warfare validator for WARFARE_V1", () => {
    expect(getRulesetValidator("WARFARE_V1")).toBe(warfareValidator);
  });

  it("returns the Gold Hunt validator for GOLD_HUNT_V1", () => {
    expect(getRulesetValidator("GOLD_HUNT_V1")).toBe(goldHuntValidator);
  });

  it("returns the Golf Darts validator for GOLF_DARTS_V1", () => {
    expect(getRulesetValidator("GOLF_DARTS_V1")).toBe(golfDartsValidator);
  });

  it("returns the Bowling Darts validator for BOWLING_DARTS_V1", () => {
    expect(getRulesetValidator("BOWLING_DARTS_V1")).toBe(bowlingDartsValidator);
  });

  it("returns the DOLF validator for DOLF_V1", () => {
    expect(getRulesetValidator("DOLF_V1")).toBe(dolfValidator);
  });

  it("returns the Castle validator for CASTLE_V1", () => {
    expect(getRulesetValidator("CASTLE_V1")).toBe(castleValidator);
  });

  it("returns the Indy 500 validator for INDY_500_V1", () => {
    expect(getRulesetValidator("INDY_500_V1")).toBe(indy500Validator);
  });

  it("returns the Gotcha validator for GOTCHA_V1", () => {
    expect(getRulesetValidator("GOTCHA_V1")).toBe(gotchaValidator);
  });

  it("returns the Overs validator for OVERS_V1", () => {
    expect(getRulesetValidator("OVERS_V1")).toBe(oversValidator);
  });

  it("returns the Knockout validator for KNOCKOUT_V1", () => {
    expect(getRulesetValidator("KNOCKOUT_V1")).toBe(knockoutValidator);
  });

  it("returns the High and Low validator for HIGH_AND_LOW_V1", () => {
    expect(getRulesetValidator("HIGH_AND_LOW_V1")).toBe(highAndLowValidator);
  });

  it("returns the Shoot Out validator for SHOOT_OUT_V1", () => {
    expect(getRulesetValidator("SHOOT_OUT_V1")).toBe(shootOutValidator);
  });

  it("returns the Scram validator for SCRAM_V1", () => {
    expect(getRulesetValidator("SCRAM_V1")).toBe(scramValidator);
  });

  it("returns the Steeplechase validator for STEEPLECHASE_V1", () => {
    expect(getRulesetValidator("STEEPLECHASE_V1")).toBe(steeplechaseValidator);
  });

  it("returns the Mulligan validator for MULLIGAN_V1", () => {
    expect(getRulesetValidator("MULLIGAN_V1")).toBe(mulliganValidator);
  });

  it("returns the BingoDarts validator for BINGO_DARTS_V1", () => {
    expect(getRulesetValidator("BINGO_DARTS_V1")).toBe(bingoDartsValidator);
  });

  it("returns the ShoveHapenny validator for SHOVE_HAPENNY_V1", () => {
    expect(getRulesetValidator("SHOVE_HAPENNY_V1")).toBe(shoveHapennyValidator);
  });

  it("returns the NoughtsAndCrosses validator for NOUGHTS_AND_CROSSES_V1", () => {
    expect(getRulesetValidator("NOUGHTS_AND_CROSSES_V1")).toBe(
      noughtsAndCrossesValidator,
    );
  });

  it("returns the BowlsDarts validator for BOWLS_DARTS_V1", () => {
    expect(getRulesetValidator("BOWLS_DARTS_V1")).toBe(bowlsDartsValidator);
  });

  it("returns the LawnDarts validator for LAWN_DARTS_V1", () => {
    expect(getRulesetValidator("LAWN_DARTS_V1")).toBe(lawnDartsValidator);
  });

  it("returns the SnookerDarts validator for SNOOKER_DARTS_V1", () => {
    expect(getRulesetValidator("SNOOKER_DARTS_V1")).toBe(snookerDartsValidator);
  });

  it("returns the BattleshipDarts validator for BATTLESHIP_DARTS_V1", () => {
    expect(getRulesetValidator("BATTLESHIP_DARTS_V1")).toBe(
      battleshipDartsValidator,
    );
  });

  it("returns the Neighbours validator for NEIGHBOURS_V1", () => {
    expect(getRulesetValidator("NEIGHBOURS_V1")).toBe(neighboursValidator);
  });

  it("returns the TennisDarts validator for TENNIS_DARTS_V1", () => {
    expect(getRulesetValidator("TENNIS_DARTS_V1")).toBe(tennisDartsValidator);
  });

  it("returns the Aces validator for ACES_V1", () => {
    expect(getRulesetValidator("ACES_V1")).toBe(acesValidator);
  });

  it("returns the BlackjackDarts validator for BLACKJACK_DARTS_V1", () => {
    expect(getRulesetValidator("BLACKJACK_DARTS_V1")).toBe(
      blackjackDartsValidator,
    );
  });

  it("returns the PokerDarts validator for POKER_DARTS_V1", () => {
    expect(getRulesetValidator("POKER_DARTS_V1")).toBe(pokerDartsValidator);
  });

  it("returns the Bob's 27 validator for BOBS27_V1", () => {
    expect(getRulesetValidator("BOBS27_V1")).toBeDefined();
  });

  it("returns the Cricket validator for CRICKET_V2", () => {
    expect(getRulesetValidator("CRICKET_V2")).toBe(
      getRulesetValidator("CRICKET_V1"),
    );
  });

  it("returns the Tactics validator for TACTICS_V2", () => {
    expect(getRulesetValidator("TACTICS_V2")).toBe(
      getRulesetValidator("TACTICS_V1"),
    );
  });

  it("returns the Mickey Mouse validator for MICKEY_MOUSE_V1", () => {
    expect(getRulesetValidator("MICKEY_MOUSE_V1")).toBe(mickeyMouseValidator);
  });

  it("returns the Doubles Training V3 validator for DOUBLES_TRAINING_V3", () => {
    expect(getRulesetValidator("DOUBLES_TRAINING_V3")).toBe(
      doublesTrainingV3Validator,
    );
  });

  it("returns the Doubles Training V2 validator for DOUBLES_TRAINING_V2", () => {
    expect(getRulesetValidator("DOUBLES_TRAINING_V2")).toBe(
      doublesTrainingV2Validator,
    );
  });

  it("returns the Bob's 27 V2 validator for BOBS27_V2", () => {
    expect(getRulesetValidator("BOBS27_V2")).toBe(bobs27V2Validator);
  });

  it("returns the Bob's 27 V3 validator for BOBS27_V3", () => {
    expect(getRulesetValidator("BOBS27_V3")).toBe(bobs27V3Validator);
  });

  it("returns the Singles Training validator for SINGLES_V1", () => {
    expect(getRulesetValidator("SINGLES_V1")).toBeDefined();
  });

  it("returns the Doubles Training validator for DOUBLES_TRAINING_V1", () => {
    expect(getRulesetValidator("DOUBLES_TRAINING_V1")).toBeDefined();
  });

  it("returns the 501 validator for 501_V1", () => {
    expect(getRulesetValidator("501_V1")).toBeDefined();
  });

  it("returns the TUOD validator for TUOD_V1", () => {
    expect(getRulesetValidator("TUOD_V1")).toBeDefined();
  });

  it("returns the 121 V2 validator for 121_V2", () => {
    expect(getRulesetValidator("121_V2")).toBeDefined();
  });

  it("returns the 121 V3 validator for 121_V3", () => {
    expect(getRulesetValidator("121_V3")).toBeDefined();
  });

  it("returns the Shanghai V2 validator for SHANGHAI_V2", () => {
    expect(getRulesetValidator("SHANGHAI_V2")).toBeDefined();
  });

  it("returns a Bull 500 V2 validator that takes the clock V1 refuses", () => {
    const start = {
      config: {
        target: 500,
        live_number: 20,
        duration_type: "MINUTES",
        duration_value: 10,
      },
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    };
    expect(
      getRulesetValidator("BULL_500_V2")?.validateConfig(start).valid,
    ).toBe(true);
    expect(
      getRulesetValidator("BULL_500_V1")?.validateConfig(start).valid,
    ).toBe(false);
  });

  it("returns the Shanghai V3 validator for SHANGHAI_V3", () => {
    expect(getRulesetValidator("SHANGHAI_V3")).toBeDefined();
  });

  it("returns the Shanghai V4 validator for SHANGHAI_V4", () => {
    expect(getRulesetValidator("SHANGHAI_V4")).toBeDefined();
  });

  it("returns the Singles Training V4 validator for SINGLES_V4", () => {
    expect(getRulesetValidator("SINGLES_V4")).toBeDefined();
  });

  it("returns the Singles Training V5 validator for SINGLES_V5", () => {
    expect(getRulesetValidator("SINGLES_V5")).toBeDefined();
  });

  it("returns the Singles Training V2 validator for SINGLES_V2", () => {
    expect(getRulesetValidator("SINGLES_V2")).toBeDefined();
  });

  it("returns the timed Cricket validator for CRICKET_V3", () => {
    expect(getRulesetValidator("CRICKET_V3")).toBe(cricketV3Validator);
  });

  it("returns the timed Tactics validator for TACTICS_V3", () => {
    expect(getRulesetValidator("TACTICS_V3")).toBe(tacticsV3Validator);
  });

  it("returns the Around the Clock V2 validator for AROUND_THE_CLOCK_V2", () => {
    expect(getRulesetValidator("AROUND_THE_CLOCK_V2")).toBe(
      aroundTheClockV2Validator,
    );
  });

  it("returns the Around the Clock V5 validator for AROUND_THE_CLOCK_V5", () => {
    expect(getRulesetValidator("AROUND_THE_CLOCK_V5")).toBe(
      aroundTheClockV5Validator,
    );
  });

  it("returns the Around the Clock V3 validator for AROUND_THE_CLOCK_V3", () => {
    expect(getRulesetValidator("AROUND_THE_CLOCK_V3")).toBe(
      aroundTheClockV3Validator,
    );
  });

  it("returns undefined for an unknown ruleset key", () => {
    expect(getRulesetValidator("NOT_A_RULESET")).toBeUndefined();
  });
});
