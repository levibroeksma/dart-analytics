import { aroundTheClockValidator } from "./around-the-clock/around-the-clock.validator";
import { aroundTheClockV2Validator } from "./around-the-clock/around-the-clock.validator";
import { aroundTheClockV3Validator } from "./around-the-clock/around-the-clock.validator";
import { aroundTheClockV5Validator } from "./around-the-clock/around-the-clock.validator";
import { baseballValidator } from "./baseball/baseball.validator";
import { baseballV2Validator } from "./baseball/baseball.validator";
import { bobs27Validator } from "./bobs27/bobs27.validator";
import { bobs27V2Validator } from "./bobs27/bobs27.validator";
import { bobs27V3Validator } from "./bobs27/bobs27.validator";
import { cricketValidator } from "./cricket/cricket.validator";
import { cricketV3Validator } from "./cricket/cricket.validator";
import { killerValidator } from "./killer/killer.validator";
import { aceValidator } from "./ace/ace.validator";
import { aceV2Validator } from "./ace/ace.validator";
import { fivesValidator } from "./fives/fives.validator";
import { fivesV2Validator } from "./fives/fives.validator";
import { bull500Validator } from "./bull-500/bull-500.validator";
import { bull500V2Validator } from "./bull-500/bull-500.validator";
import { bull500V3Validator } from "./bull-500/bull-500.validator";
import { indy500Validator } from "./indy-500/indy-500.validator";
import { indy500V2Validator } from "./indy-500/indy-500.validator";
import { castleValidator } from "./castle/castle.validator";
import { castleV2Validator } from "./castle/castle.validator";
import { englishCricketValidator } from "./english-cricket/english-cricket.validator";
import { englishCricketV2Validator } from "./english-cricket/english-cricket.validator";
import { hareAndHoundsValidator } from "./hare-and-hounds/hare-and-hounds.validator";
import { hareAndHoundsV2Validator } from "./hare-and-hounds/hare-and-hounds.validator";
import { footballDartsValidator } from "./football-darts/football-darts.validator";
import { footballDartsV2Validator } from "./football-darts/football-darts.validator";
import { warfareValidator } from "./warfare/warfare.validator";
import { warfareV2Validator } from "./warfare/warfare.validator";
import { goldHuntValidator } from "./gold-hunt/gold-hunt.validator";
import { goldHuntV2Validator } from "./gold-hunt/gold-hunt.validator";
import { golfDartsValidator } from "./golf-darts/golf-darts.validator";
import { golfDartsV2Validator } from "./golf-darts/golf-darts.validator";
import { bowlingDartsValidator } from "./bowling-darts/bowling-darts.validator";
import { dolfValidator } from "./dolf/dolf.validator";
import { dolfV2Validator } from "./dolf/dolf.validator";
import { gotchaValidator } from "./gotcha/gotcha.validator";
import { gotchaV2Validator } from "./gotcha/gotcha.validator";
import { oversValidator } from "./overs/overs.validator";
import { oversV2Validator } from "./overs/overs.validator";
import { knockoutValidator } from "./knockout/knockout.validator";
import { knockoutV2Validator } from "./knockout/knockout.validator";
import { highAndLowValidator } from "./high-and-low/high-and-low.validator";
import { highAndLowV2Validator } from "./high-and-low/high-and-low.validator";
import { shootOutValidator } from "./shoot-out/shoot-out.validator";
import { shootOutV2Validator } from "./shoot-out/shoot-out.validator";
import { scramValidator } from "./scram/scram.validator";
import { scramV2Validator } from "./scram/scram.validator";
import { steeplechaseValidator } from "./steeplechase/steeplechase.validator";
import { steeplechaseV2Validator } from "./steeplechase/steeplechase.validator";
import { mulliganValidator } from "./mulligan/mulligan.validator";
import { mulliganV2Validator } from "./mulligan/mulligan.validator";
import { bingoDartsValidator } from "./bingo-darts/bingo-darts.validator";
import { bingoDartsV2Validator } from "./bingo-darts/bingo-darts.validator";
import { shoveHapennyValidator } from "./shove-hapenny/shove-hapenny.validator";
import { shoveHapennyV2Validator } from "./shove-hapenny/shove-hapenny.validator";
import { noughtsAndCrossesValidator } from "./noughts-and-crosses/noughts-and-crosses.validator";
import { noughtsAndCrossesV2Validator } from "./noughts-and-crosses/noughts-and-crosses.validator";
import { bowlsDartsValidator } from "./bowls-darts/bowls-darts.validator";
import { bowlsDartsV2Validator } from "./bowls-darts/bowls-darts.validator";
import { lawnDartsValidator } from "./lawn-darts/lawn-darts.validator";
import { lawnDartsV2Validator } from "./lawn-darts/lawn-darts.validator";
import { snookerDartsValidator } from "./snooker-darts/snooker-darts.validator";
import { snookerDartsV2Validator } from "./snooker-darts/snooker-darts.validator";
import { battleshipDartsValidator } from "./battleship-darts/battleship-darts.validator";
import { battleshipDartsV2Validator } from "./battleship-darts/battleship-darts.validator";
import { neighboursValidator } from "./neighbours/neighbours.validator";
import { neighboursV2Validator } from "./neighbours/neighbours.validator";
import { tennisDartsValidator } from "./tennis-darts/tennis-darts.validator";
import { tennisDartsV2Validator } from "./tennis-darts/tennis-darts.validator";
import { acesValidator } from "./aces/aces.validator";
import { blackjackDartsValidator } from "./blackjack-darts/blackjack-darts.validator";
import { blackjackDartsV2Validator } from "./blackjack-darts/blackjack-darts.validator";
import { pokerDartsValidator } from "./poker-darts/poker-darts.validator";
import { followTheLeaderValidator } from "./follow-the-leader/follow-the-leader.validator";
import { followTheLeaderV2Validator } from "./follow-the-leader/follow-the-leader.validator";
import { prisonerValidator } from "./prisoner/prisoner.validator";
import { prisonerV2Validator } from "./prisoner/prisoner.validator";
import { doublesTrainingValidator } from "./doubles-training/doubles-training.validator";
import { doublesTrainingV2Validator } from "./doubles-training/doubles-training.validator";
import { doublesTrainingV3Validator } from "./doubles-training/doubles-training.validator";
import { tacticsValidator } from "./tactics/tactics.validator";
import { tacticsV3Validator } from "./tactics/tactics.validator";
import { mickeyMouseValidator } from "./mickey-mouse/mickey-mouse.validator";
import { fiveOhOneValidator } from "./five-oh-one/five-oh-one.validator";
import { fiveOhOneV2Validator } from "./five-oh-one/five-oh-one.validator";
import { fiveOhOneV3Validator } from "./five-oh-one/five-oh-one.validator";
import type { RulesetValidator } from "./interfaces";
import { oneTwentyOneValidator } from "./one-twenty-one/one-twenty-one.validator";
import { oneTwentyOneV2Validator } from "./one-twenty-one/one-twenty-one.validator";
import { oneTwentyOneV3Validator } from "./one-twenty-one/one-twenty-one.validator";
import { scoreTrainingValidator } from "./score-training/score-training.validator";
import { scoreTrainingV2Validator } from "./score-training/score-training.validator";
import { shanghaiValidator } from "./shanghai/shanghai.validator";
import { shanghaiV2Validator } from "./shanghai/shanghai.validator";
import { shanghaiV3Validator } from "./shanghai/shanghai.validator";
import { shanghaiV4Validator } from "./shanghai/shanghai.validator";
import { singlesTrainingValidator } from "./singles-training/singles-training.validator";
import { singlesTrainingV2Validator } from "./singles-training/singles-training.validator";
import { singlesTrainingV3Validator } from "./singles-training/singles-training.validator";
import { singlesTrainingV4Validator } from "./singles-training/singles-training.validator";
import { singlesTrainingV5Validator } from "./singles-training/singles-training.validator";
import { tuodValidator } from "./tuod/tuod.validator";

const REGISTRY: Record<string, RulesetValidator> = {
  SCORE_TRAINING_V1: scoreTrainingValidator,
  SCORE_TRAINING_V2: scoreTrainingV2Validator,
  BOBS27_V1: bobs27Validator,
  BOBS27_V2: bobs27V2Validator,
  BOBS27_V3: bobs27V3Validator,
  SINGLES_V1: singlesTrainingValidator,
  SINGLES_V2: singlesTrainingV2Validator,
  SINGLES_V3: singlesTrainingV3Validator,
  SINGLES_V4: singlesTrainingV4Validator,
  SINGLES_V5: singlesTrainingV5Validator,
  DOUBLES_TRAINING_V1: doublesTrainingValidator,
  DOUBLES_TRAINING_V2: doublesTrainingV2Validator,
  DOUBLES_TRAINING_V3: doublesTrainingV3Validator,
  "501_V1": fiveOhOneValidator,
  "501_V2": fiveOhOneV2Validator,
  "501_V3": fiveOhOneV3Validator,
  TUOD_V1: tuodValidator,
  SHANGHAI_V1: shanghaiValidator,
  SHANGHAI_V2: shanghaiV2Validator,
  SHANGHAI_V3: shanghaiV3Validator,
  SHANGHAI_V4: shanghaiV4Validator,
  "121_V1": oneTwentyOneValidator,
  "121_V2": oneTwentyOneV2Validator,
  "121_V3": oneTwentyOneV3Validator,
  AROUND_THE_CLOCK_V1: aroundTheClockValidator,
  AROUND_THE_CLOCK_V2: aroundTheClockV2Validator,
  AROUND_THE_CLOCK_V3: aroundTheClockV3Validator,
  AROUND_THE_CLOCK_V5: aroundTheClockV5Validator,
  CRICKET_V1: cricketValidator,
  CRICKET_V2: cricketValidator,
  CRICKET_V3: cricketV3Validator,
  TACTICS_V1: tacticsValidator,
  TACTICS_V2: tacticsValidator,
  TACTICS_V3: tacticsV3Validator,
  MICKEY_MOUSE_V1: mickeyMouseValidator,
  BASEBALL_V1: baseballValidator,
  BASEBALL_V2: baseballV2Validator,
  KILLER_V1: killerValidator,
  FIVES_V1: fivesValidator,
  FIVES_V2: fivesV2Validator,
  ACE_V1: aceValidator,
  ACE_V2: aceV2Validator,
  BULL_500_V1: bull500Validator,
  BULL_500_V2: bull500V2Validator,
  BULL_500_V3: bull500V3Validator,
  INDY_500_V1: indy500Validator,
  INDY_500_V2: indy500V2Validator,
  CASTLE_V1: castleValidator,
  CASTLE_V2: castleV2Validator,
  ENGLISH_CRICKET_V1: englishCricketValidator,
  ENGLISH_CRICKET_V2: englishCricketV2Validator,
  HARE_AND_HOUNDS_V1: hareAndHoundsValidator,
  HARE_AND_HOUNDS_V2: hareAndHoundsV2Validator,
  FOOTBALL_DARTS_V1: footballDartsValidator,
  FOOTBALL_DARTS_V2: footballDartsV2Validator,
  WARFARE_V1: warfareValidator,
  WARFARE_V2: warfareV2Validator,
  GOLD_HUNT_V1: goldHuntValidator,
  GOLD_HUNT_V2: goldHuntV2Validator,
  GOLF_DARTS_V1: golfDartsValidator,
  GOLF_DARTS_V2: golfDartsV2Validator,
  BOWLING_DARTS_V1: bowlingDartsValidator,
  DOLF_V1: dolfValidator,
  DOLF_V2: dolfV2Validator,
  GOTCHA_V1: gotchaValidator,
  GOTCHA_V2: gotchaV2Validator,
  OVERS_V1: oversValidator,
  OVERS_V2: oversV2Validator,
  KNOCKOUT_V1: knockoutValidator,
  KNOCKOUT_V2: knockoutV2Validator,
  HIGH_AND_LOW_V1: highAndLowValidator,
  HIGH_AND_LOW_V2: highAndLowV2Validator,
  SHOOT_OUT_V1: shootOutValidator,
  SHOOT_OUT_V2: shootOutV2Validator,
  SCRAM_V1: scramValidator,
  SCRAM_V2: scramV2Validator,
  STEEPLECHASE_V1: steeplechaseValidator,
  STEEPLECHASE_V2: steeplechaseV2Validator,
  MULLIGAN_V1: mulliganValidator,
  MULLIGAN_V2: mulliganV2Validator,
  BINGO_DARTS_V1: bingoDartsValidator,
  BINGO_DARTS_V2: bingoDartsV2Validator,
  SHOVE_HAPENNY_V1: shoveHapennyValidator,
  SHOVE_HAPENNY_V2: shoveHapennyV2Validator,
  NOUGHTS_AND_CROSSES_V1: noughtsAndCrossesValidator,
  NOUGHTS_AND_CROSSES_V2: noughtsAndCrossesV2Validator,
  BOWLS_DARTS_V1: bowlsDartsValidator,
  BOWLS_DARTS_V2: bowlsDartsV2Validator,
  LAWN_DARTS_V1: lawnDartsValidator,
  LAWN_DARTS_V2: lawnDartsV2Validator,
  SNOOKER_DARTS_V1: snookerDartsValidator,
  SNOOKER_DARTS_V2: snookerDartsV2Validator,
  BATTLESHIP_DARTS_V1: battleshipDartsValidator,
  BATTLESHIP_DARTS_V2: battleshipDartsV2Validator,
  NEIGHBOURS_V1: neighboursValidator,
  NEIGHBOURS_V2: neighboursV2Validator,
  TENNIS_DARTS_V1: tennisDartsValidator,
  TENNIS_DARTS_V2: tennisDartsV2Validator,
  ACES_V1: acesValidator,
  BLACKJACK_DARTS_V1: blackjackDartsValidator,
  BLACKJACK_DARTS_V2: blackjackDartsV2Validator,
  POKER_DARTS_V1: pokerDartsValidator,
  FOLLOW_THE_LEADER_V1: followTheLeaderValidator,
  FOLLOW_THE_LEADER_V2: followTheLeaderV2Validator,
  PRISONER_V1: prisonerValidator,
  PRISONER_V2: prisonerV2Validator,
};

export function getRulesetValidator(
  rulesetVersionKey: string,
): RulesetValidator | undefined {
  return REGISTRY[rulesetVersionKey];
}
