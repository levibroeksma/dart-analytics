// Confirmed after #297: the three validators' `@lib/exercise/rulesets/types`
// import moved to @lib/training/exercises/rulesets/types; import specifiers
// only, so this file's assertions are unaffected.
import { describe, expect, it } from "vitest";
import {
  exerciseRulesetWritesDarts,
  getExerciseRulesetValidator,
} from "@services/exercise-rulesets/registry";
import { warmUpValidator } from "@services/exercise-rulesets/warm-up/warm-up.validator";
import { switchingValidator } from "@services/exercise-rulesets/switching/switching.validator";
import { doublePatternValidator } from "@services/exercise-rulesets/double-pattern/double-pattern.validator";
import { targetScoringValidator } from "@services/exercise-rulesets/target-scoring/target-scoring.validator";
import { scoreThresholdValidator } from "@services/exercise-rulesets/score-threshold/score-threshold.validator";
import { switchingChainValidator } from "@services/exercise-rulesets/switching-chain/switching-chain.validator";
import { bullseyeCheckoutValidator } from "@services/exercise-rulesets/bullseye-checkout/bullseye-checkout.validator";
import { bullUpValidator } from "@services/exercise-rulesets/bull-up/bull-up.validator";
import { checkoutSequenceValidator } from "@services/exercise-rulesets/checkout-sequence/checkout-sequence.validator";
import { randomCheckoutValidator } from "@services/exercise-rulesets/random-checkout/random-checkout.validator";
import { hitCountValidator } from "@services/exercise-rulesets/hit-count/hit-count.validator";
import { switchbladeValidator } from "@services/exercise-rulesets/switchblade/switchblade.validator";
import { doublesLockValidator } from "@services/exercise-rulesets/doubles-lock/doubles-lock.validator";

describe("getExerciseRulesetValidator", () => {
  it("resolves WARM_UP_V1", () => {
    expect(getExerciseRulesetValidator("WARM_UP_V1")).toBe(warmUpValidator);
  });

  it("resolves SWITCHING_V1", () => {
    expect(getExerciseRulesetValidator("SWITCHING_V1")).toBe(
      switchingValidator,
    );
  });

  it("resolves DOUBLE_PATTERN_V1", () => {
    expect(getExerciseRulesetValidator("DOUBLE_PATTERN_V1")).toBe(
      doublePatternValidator,
    );
  });

  it("resolves TARGET_SCORING_V1", () => {
    expect(getExerciseRulesetValidator("TARGET_SCORING_V1")).toBe(
      targetScoringValidator,
    );
  });

  it("resolves SWITCHING_CHAIN_V1", () => {
    expect(getExerciseRulesetValidator("SWITCHING_CHAIN_V1")).toBe(
      switchingChainValidator,
    );
  });

  it("resolves SCORE_THRESHOLD_V1", () => {
    expect(getExerciseRulesetValidator("SCORE_THRESHOLD_V1")).toBe(
      scoreThresholdValidator,
    );
  });

  it("resolves BULLSEYE_CHECKOUT_V1", () => {
    expect(getExerciseRulesetValidator("BULLSEYE_CHECKOUT_V1")).toBe(
      bullseyeCheckoutValidator,
    );
  });

  it("resolves BULL_UP_V1", () => {
    expect(getExerciseRulesetValidator("BULL_UP_V1")).toBe(bullUpValidator);
  });

  it("resolves CHECKOUT_SEQUENCE_V1", () => {
    expect(getExerciseRulesetValidator("CHECKOUT_SEQUENCE_V1")).toBe(
      checkoutSequenceValidator,
    );
  });

  it("resolves RANDOM_CHECKOUT_V1", () => {
    expect(getExerciseRulesetValidator("RANDOM_CHECKOUT_V1")).toBe(
      randomCheckoutValidator,
    );
  });

  it("resolves HIT_COUNT_V1", () => {
    expect(getExerciseRulesetValidator("HIT_COUNT_V1")).toBe(hitCountValidator);
  });

  it("resolves SWITCHBLADE_V1", () => {
    expect(getExerciseRulesetValidator("SWITCHBLADE_V1")).toBe(
      switchbladeValidator,
    );
  });

  it("resolves DOUBLES_LOCK_V1", () => {
    expect(getExerciseRulesetValidator("DOUBLES_LOCK_V1")).toBe(
      doublesLockValidator,
    );
  });

  it("returns undefined for a game ruleset key", () => {
    expect(getExerciseRulesetValidator("501_V1")).toBeUndefined();
  });
});

describe("exerciseRulesetWritesDarts", () => {
  it("is true for the dart exercises, which upload an events batch", () => {
    expect(exerciseRulesetWritesDarts("SWITCHING_V1")).toBe(true);
    expect(exerciseRulesetWritesDarts("DOUBLE_PATTERN_V1")).toBe(true);
    expect(exerciseRulesetWritesDarts("TARGET_SCORING_V1")).toBe(true);
    expect(exerciseRulesetWritesDarts("SWITCHING_CHAIN_V1")).toBe(true);
    expect(exerciseRulesetWritesDarts("SCORE_THRESHOLD_V1")).toBe(true);
    expect(exerciseRulesetWritesDarts("BULLSEYE_CHECKOUT_V1")).toBe(true);
    expect(exerciseRulesetWritesDarts("BULL_UP_V1")).toBe(true);
    expect(exerciseRulesetWritesDarts("CHECKOUT_SEQUENCE_V1")).toBe(true);
    expect(exerciseRulesetWritesDarts("RANDOM_CHECKOUT_V1")).toBe(true);
  });

  it("is true for Hit Count", () => {
    expect(exerciseRulesetWritesDarts("HIT_COUNT_V1")).toBe(true);
  });

  it("is true for SwitchBlade", () => {
    expect(exerciseRulesetWritesDarts("SWITCHBLADE_V1")).toBe(true);
  });

  it("is true for Doubles Lock", () => {
    expect(exerciseRulesetWritesDarts("DOUBLES_LOCK_V1")).toBe(true);
  });

  it("is false for Warm-Up, which records no dart", () => {
    expect(exerciseRulesetWritesDarts("WARM_UP_V1")).toBe(false);
  });

  it("is false for a session with no exercise ruleset at all", () => {
    expect(exerciseRulesetWritesDarts(null)).toBe(false);
  });
});

describe("registered validators", () => {
  it.each([
    "WARM_UP_V1",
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
  ])("%s rejects a non-object configuration with issues", (key) => {
    const result = getExerciseRulesetValidator(key)?.validateConfig({
      config: "not an object",
    });

    expect(result?.ok).toBe(false);
    if (!result || result.ok) return;
    expect(result.issues.length).toBeGreaterThan(0);
  });
});

describe("Halve-It validator", () => {
  it("resolves HALVE_IT_V1 to a validator that takes only the empty config", () => {
    const validator = getExerciseRulesetValidator("HALVE_IT_V1");
    expect(validator?.validateConfig({ config: {} })).toEqual({
      ok: true,
      config: {},
    });
    expect(validator?.validateConfig({ config: { startTotal: 40 } }).ok).toBe(
      false,
    );
  });

  it("is true for Halve-It", () => {
    expect(exerciseRulesetWritesDarts("HALVE_IT_V1")).toBe(true);
  });
});

describe("Snakes & Ladders validator", () => {
  it("resolves DOUBLES_SNAKES_LADDERS_V1 to a validator that takes only the empty config", () => {
    const validator = getExerciseRulesetValidator("DOUBLES_SNAKES_LADDERS_V1");
    expect(validator?.validateConfig({ config: {} })).toEqual({
      ok: true,
      config: {},
    });
    expect(validator?.validateConfig({ config: { finish: 2 } }).ok).toBe(false);
  });

  it("is true for Snakes & Ladders", () => {
    expect(exerciseRulesetWritesDarts("DOUBLES_SNAKES_LADDERS_V1")).toBe(true);
  });
});

describe("Visit Path validator", () => {
  it("resolves VISIT_PATH_V1 to a validator that takes only the empty config, and writes darts", () => {
    const validator = getExerciseRulesetValidator("VISIT_PATH_V1");
    expect(validator?.validateConfig({ config: {} })).toEqual({
      ok: true,
      config: {},
    });
    expect(validator?.validateConfig({ config: { path: "167" } }).ok).toBe(
      false,
    );
    expect(exerciseRulesetWritesDarts("VISIT_PATH_V1")).toBe(true);
  });
});

describe("Doubles Countdown (420) validator", () => {
  it("resolves DOUBLES_COUNTDOWN_V1 to a validator that takes only the empty config, and writes darts", () => {
    const validator = getExerciseRulesetValidator("DOUBLES_COUNTDOWN_V1");
    expect(validator?.validateConfig({ config: {} })).toEqual({
      ok: true,
      config: {},
    });
    expect(validator?.validateConfig({ config: { start: 300 } }).ok).toBe(
      false,
    );
    expect(exerciseRulesetWritesDarts("DOUBLES_COUNTDOWN_V1")).toBe(true);
  });
});

describe("Marks to Close (A1 Routine) validator", () => {
  it("resolves MARKS_TO_CLOSE_V1 to a validator that takes only the empty config, and writes darts", () => {
    const validator = getExerciseRulesetValidator("MARKS_TO_CLOSE_V1");
    expect(validator?.validateConfig({ config: {} })).toEqual({
      ok: true,
      config: {},
    });
    expect(validator?.validateConfig({ config: { marks: 3 } }).ok).toBe(false);
    expect(exerciseRulesetWritesDarts("MARKS_TO_CLOSE_V1")).toBe(true);
  });
});

describe("Bull Run (Bullseye 500) validator", () => {
  it("resolves BULL_RUN_V1 to a validator that takes only the empty config, and writes darts", () => {
    const validator = getExerciseRulesetValidator("BULL_RUN_V1");
    expect(validator?.validateConfig({ config: {} }).ok).toBe(true);
    expect(validator?.validateConfig({ config: { goal: 300 } }).ok).toBe(false);
    expect(exerciseRulesetWritesDarts("BULL_RUN_V1")).toBe(true);
  });
});

describe("Checkout Pyramid (Finishing Pyramid) validator", () => {
  it("resolves CHECKOUT_PYRAMID_V1 to a validator that takes only the empty config, and writes darts", () => {
    const validator = getExerciseRulesetValidator("CHECKOUT_PYRAMID_V1");
    expect(validator?.validateConfig({ config: {} }).ok).toBe(true);
    expect(validator?.validateConfig({ config: { step: 5 } }).ok).toBe(false);
    expect(exerciseRulesetWritesDarts("CHECKOUT_PYRAMID_V1")).toBe(true);
  });
});

describe("Setup Finish (Frustration) validator", () => {
  it("resolves SETUP_FINISH_V1 to a validator that takes only the empty config, and writes darts", () => {
    const validator = getExerciseRulesetValidator("SETUP_FINISH_V1");
    expect(validator?.validateConfig({ config: {} }).ok).toBe(true);
    expect(validator?.validateConfig({ config: { threshold: 60 } }).ok).toBe(
      false,
    );
    expect(exerciseRulesetWritesDarts("SETUP_FINISH_V1")).toBe(true);
  });
});

describe("Halving Doubles validator", () => {
  it("resolves HALVING_DOUBLES_V1 to a validator that takes only the empty config, and writes darts", () => {
    const validator = getExerciseRulesetValidator("HALVING_DOUBLES_V1");
    expect(validator?.validateConfig({ config: {} }).ok).toBe(true);
    expect(validator?.validateConfig({ config: { penalty: 1 } }).ok).toBe(
      false,
    );
    expect(exerciseRulesetWritesDarts("HALVING_DOUBLES_V1")).toBe(true);
  });
});

describe("Checkout Tiers (Hubbe) validator", () => {
  it("resolves CHECKOUT_TIERS_V1 to a validator that takes only the empty config, and writes darts", () => {
    const validator = getExerciseRulesetValidator("CHECKOUT_TIERS_V1");
    expect(validator?.validateConfig({ config: {} }).ok).toBe(true);
    expect(validator?.validateConfig({ config: { lastOutshot: 140 } }).ok).toBe(
      false,
    );
    expect(exerciseRulesetWritesDarts("CHECKOUT_TIERS_V1")).toBe(true);
  });
});

describe("JDC Challenge validator", () => {
  it("resolves JDC_CHALLENGE_V1 to a dart-writing validator of the empty config", () => {
    const validator = getExerciseRulesetValidator("JDC_CHALLENGE_V1");
    expect(validator?.validateConfig({ config: {} }).ok).toBe(true);
    expect(validator?.validateConfig({ config: { parts: 3 } }).ok).toBe(false);
    expect(exerciseRulesetWritesDarts("JDC_CHALLENGE_V1")).toBe(true);
  });
});

describe("Close Sequence (Mikko's Megatrain) validator", () => {
  it("resolves CLOSE_SEQUENCE_V1 to a dart-writing validator of the empty config", () => {
    const validator = getExerciseRulesetValidator("CLOSE_SEQUENCE_V1");
    expect(validator?.validateConfig({ config: {} }).ok).toBe(true);
    expect(validator?.validateConfig({ config: { targets: 10 } }).ok).toBe(
      false,
    );
    expect(exerciseRulesetWritesDarts("CLOSE_SEQUENCE_V1")).toBe(true);
  });
});

describe("Exact Total (Nine Dart Century) validator", () => {
  it("resolves EXACT_TOTAL_V1 to a dart-writing validator of the empty config", () => {
    const validator = getExerciseRulesetValidator("EXACT_TOTAL_V1");
    expect(validator?.validateConfig({ config: {} }).ok).toBe(true);
    expect(validator?.validateConfig({ config: { target: 150 } }).ok).toBe(
      false,
    );
    expect(exerciseRulesetWritesDarts("EXACT_TOTAL_V1")).toBe(true);
  });
});

describe("Cricket Numbers, Double Down and Random Targets validators", () => {
  it.each([
    ["CRICKET_NUMBERS_V1", {}, { marks: 5 }],
    ["DOUBLE_DOWN_V1", { drawSeed: 7 }, {}],
    ["RANDOM_TARGETS_V1", { drawSeed: 7 }, {}],
  ])(
    "resolves %s to a dart-writing validator of its config",
    (key, good, bad) => {
      const validator = getExerciseRulesetValidator(key);
      expect(validator?.validateConfig({ config: good }).ok).toBe(true);
      expect(validator?.validateConfig({ config: bad }).ok).toBe(false);
      expect(exerciseRulesetWritesDarts(key)).toBe(true);
    },
  );
});
