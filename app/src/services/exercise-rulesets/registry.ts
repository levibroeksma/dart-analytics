import type { ExerciseRulesetValidator } from "./interfaces";
import { warmUpValidator } from "./warm-up/warm-up.validator";
import { switchingValidator } from "./switching/switching.validator";
import { doublePatternValidator } from "./double-pattern/double-pattern.validator";
import { targetScoringValidator } from "./target-scoring/target-scoring.validator";
import { switchingChainValidator } from "./switching-chain/switching-chain.validator";
import { scoreThresholdValidator } from "./score-threshold/score-threshold.validator";
import { bullseyeCheckoutValidator } from "./bullseye-checkout/bullseye-checkout.validator";
import { bullUpValidator } from "./bull-up/bull-up.validator";
import { checkoutSequenceValidator } from "./checkout-sequence/checkout-sequence.validator";
import { randomCheckoutValidator } from "./random-checkout/random-checkout.validator";
import { hitCountValidator } from "./hit-count/hit-count.validator";
import { switchbladeValidator } from "./switchblade/switchblade.validator";
import { doublesLockValidator } from "./doubles-lock/doubles-lock.validator";
import {
  HalveItV1Config,
  SnakesLaddersV1Config,
  VisitPathV1Config,
  DoublesCountdownV1Config,
  MarksToCloseV1Config,
  BullRunV1Config,
  CheckoutPyramidV1Config,
  SetupFinishV1Config,
  DoubleDownV1Config,
  RandomTargetsV1Config,
  EmptyV1Config,
} from "@lib/training/exercises/rulesets/types";
import { makeConfigValidator } from "./config-validator";

const REGISTRY: Record<string, ExerciseRulesetValidator> = {
  WARM_UP_V1: warmUpValidator,
  SWITCHING_V1: switchingValidator,
  DOUBLE_PATTERN_V1: doublePatternValidator,
  TARGET_SCORING_V1: targetScoringValidator,
  SWITCHING_CHAIN_V1: switchingChainValidator,
  SCORE_THRESHOLD_V1: scoreThresholdValidator,
  BULLSEYE_CHECKOUT_V1: bullseyeCheckoutValidator,
  BULL_UP_V1: bullUpValidator,
  CHECKOUT_SEQUENCE_V1: checkoutSequenceValidator,
  RANDOM_CHECKOUT_V1: randomCheckoutValidator,
  HIT_COUNT_V1: hitCountValidator,
  SWITCHBLADE_V1: switchbladeValidator,
  DOUBLES_LOCK_V1: doublesLockValidator,
  HALVE_IT_V1: makeConfigValidator(HalveItV1Config),
  DOUBLES_SNAKES_LADDERS_V1: makeConfigValidator(SnakesLaddersV1Config),
  VISIT_PATH_V1: makeConfigValidator(VisitPathV1Config),
  DOUBLES_COUNTDOWN_V1: makeConfigValidator(DoublesCountdownV1Config),
  MARKS_TO_CLOSE_V1: makeConfigValidator(MarksToCloseV1Config),
  BULL_RUN_V1: makeConfigValidator(BullRunV1Config),
  CHECKOUT_PYRAMID_V1: makeConfigValidator(CheckoutPyramidV1Config),
  SETUP_FINISH_V1: makeConfigValidator(SetupFinishV1Config),
  HALVING_DOUBLES_V1: makeConfigValidator(EmptyV1Config),
  CHECKOUT_TIERS_V1: makeConfigValidator(EmptyV1Config),
  JDC_CHALLENGE_V1: makeConfigValidator(EmptyV1Config),
  CLOSE_SEQUENCE_V1: makeConfigValidator(EmptyV1Config),
  EXACT_TOTAL_V1: makeConfigValidator(EmptyV1Config),
  CRICKET_NUMBERS_V1: makeConfigValidator(EmptyV1Config),
  DOUBLE_DOWN_V1: makeConfigValidator(DoubleDownV1Config),
  RANDOM_TARGETS_V1: makeConfigValidator(RandomTargetsV1Config),
};

export function getExerciseRulesetValidator(
  exerciseRulesetVersionKey: string,
): ExerciseRulesetValidator | undefined {
  return REGISTRY[exerciseRulesetVersionKey];
}

/**
 * The exercise rulesets whose engines write turns and darts, and so upload an
 * events batch (`POST /api/sessions/:id/events/batch`). `WARM_UP_V1` is
 * deliberately absent: it persists nothing but the session row itself
 * (09-Training/01-Routines.md §16), so a batch arriving for a Warm-Up session is
 * a client bug, not data to store.
 */
const DART_WRITING_RULESET_VERSION_KEYS = new Set([
  "SWITCHING_V1",
  "DOUBLE_PATTERN_V1",
  "TARGET_SCORING_V1",
  "SWITCHING_CHAIN_V1",
  "SCORE_THRESHOLD_V1",
  "BULLSEYE_CHECKOUT_V1",
  "BULL_UP_V1",
  "CHECKOUT_SEQUENCE_V1",
  "RANDOM_CHECKOUT_V1",
  "HIT_COUNT_V1",
  "SWITCHBLADE_V1",
  "DOUBLES_LOCK_V1",
  "HALVE_IT_V1",
  "DOUBLES_SNAKES_LADDERS_V1",
  "VISIT_PATH_V1",
  "DOUBLES_COUNTDOWN_V1",
  "MARKS_TO_CLOSE_V1",
  "BULL_RUN_V1",
  "CHECKOUT_PYRAMID_V1",
  "SETUP_FINISH_V1",
  "HALVING_DOUBLES_V1",
  "CHECKOUT_TIERS_V1",
  "JDC_CHALLENGE_V1",
  "CLOSE_SEQUENCE_V1",
  "EXACT_TOTAL_V1",
  "CRICKET_NUMBERS_V1",
  "DOUBLE_DOWN_V1",
  "RANDOM_TARGETS_V1",
]);

export function exerciseRulesetWritesDarts(
  exerciseRulesetVersionKey: string | null,
): boolean {
  return (
    exerciseRulesetVersionKey !== null &&
    DART_WRITING_RULESET_VERSION_KEYS.has(exerciseRulesetVersionKey)
  );
}
