import { describe, expect, it } from "vitest";
import {
  EXERCISE_RULESET_CONFIGS,
  BullseyeCheckoutV1Config,
  BullUpV1Config,
  EmptyV1Config,
  CheckoutSequenceV1Config,
  HalveItV1Config,
  HitCountV1Config,
  RandomCheckoutV1Config,
  ScoreThresholdV1Config,
  SnakesLaddersV1Config,
  VisitPathV1Config,
  DoublesCountdownV1Config,
  MarksToCloseV1Config,
  BullRunV1Config,
  CheckoutPyramidV1Config,
  SetupFinishV1Config,
  SwitchbladeV1Config,
  DoublesLockV1Config,
  SwitchingChainV1Config,
  SwitchingV1Config,
  TargetScoringV1Config,
  WarmUpV1Config,
} from "@lib/training/exercises/rulesets/types";

describe("TargetScoringV1Config", () => {
  const VALID = { targets: [20, 19, 18, 25] };

  it("accepts the default list, bull included", () => {
    expect(TargetScoringV1Config.safeParse(VALID).success).toBe(true);
  });

  it("accepts any single board target", () => {
    for (const target of [1, 7, 20, 25]) {
      expect(
        TargetScoringV1Config.safeParse({ targets: [target] }).success,
      ).toBe(true);
    }
  });

  it("rejects an empty target list", () => {
    expect(TargetScoringV1Config.safeParse({ targets: [] }).success).toBe(
      false,
    );
  });

  it("rejects numbers that are not on the board", () => {
    for (const target of [0, 21, 24, 26, 50]) {
      expect(
        TargetScoringV1Config.safeParse({ targets: [target] }).success,
      ).toBe(false);
    }
  });

  it("rejects a repeated target", () => {
    const result = TargetScoringV1Config.safeParse({ targets: [20, 20, 19] });
    expect(result.success).toBe(false);
  });

  it("rejects an unknown key, scoring included — it is locked", () => {
    const result = TargetScoringV1Config.safeParse({
      ...VALID,
      scoring: { single: 1, treble: 3 },
    });
    expect(result.success).toBe(false);
  });

  it("is registered under TARGET_SCORING_V1", () => {
    expect(EXERCISE_RULESET_CONFIGS.TARGET_SCORING_V1).toBe(
      TargetScoringV1Config,
    );
  });
});

describe("SwitchingChainV1Config", () => {
  const VALID = { targets: [20, 19, 18] };

  it("accepts the default sequence and one with the bull", () => {
    expect(SwitchingChainV1Config.safeParse(VALID).success).toBe(true);
    expect(
      SwitchingChainV1Config.safeParse({ targets: [25, 1, 7] }).success,
    ).toBe(true);
  });

  it("rejects a sequence that is not exactly three targets", () => {
    for (const targets of [[20, 19], [20, 19, 18, 17], []]) {
      expect(SwitchingChainV1Config.safeParse({ targets }).success).toBe(false);
    }
  });

  it("rejects numbers that are not on the board", () => {
    for (const target of [0, 21, 24, 26]) {
      expect(
        SwitchingChainV1Config.safeParse({ targets: [20, 19, target] }).success,
      ).toBe(false);
    }
  });

  it("rejects a repeated target", () => {
    expect(
      SwitchingChainV1Config.safeParse({ targets: [20, 20, 19] }).success,
    ).toBe(false);
  });

  it("rejects an unknown key, scoring included — it is locked", () => {
    expect(
      SwitchingChainV1Config.safeParse({ ...VALID, scoring: {} }).success,
    ).toBe(false);
  });

  it("is registered under SWITCHING_CHAIN_V1", () => {
    expect(EXERCISE_RULESET_CONFIGS.SWITCHING_CHAIN_V1).toBe(
      SwitchingChainV1Config,
    );
  });
});

describe("ScoreThresholdV1Config", () => {
  it("accepts the 65 threshold", () => {
    expect(ScoreThresholdV1Config.safeParse({ threshold: 65 }).success).toBe(
      true,
    );
  });

  it("rejects any other threshold — V1 is 65 only", () => {
    for (const threshold of [60, 64, 66, 100, "65"]) {
      expect(ScoreThresholdV1Config.safeParse({ threshold }).success).toBe(
        false,
      );
    }
  });

  it("rejects a missing threshold and an unknown key", () => {
    expect(ScoreThresholdV1Config.safeParse({}).success).toBe(false);
    expect(
      ScoreThresholdV1Config.safeParse({ threshold: 65, targets: [20] })
        .success,
    ).toBe(false);
  });

  it("is registered under SCORE_THRESHOLD_V1", () => {
    expect(EXERCISE_RULESET_CONFIGS.SCORE_THRESHOLD_V1).toBe(
      ScoreThresholdV1Config,
    );
  });
});

describe("SwitchingV1Config", () => {
  const VALID = {
    targets: [20, 19, 18],
    scoring: { single: 1, double: 2, treble: 3 },
  };

  it("accepts a well-formed configuration", () => {
    expect(SwitchingV1Config.safeParse(VALID).success).toBe(true);
  });

  it("rejects an empty target list", () => {
    const result = SwitchingV1Config.safeParse({ ...VALID, targets: [] });
    expect(result.success).toBe(false);
  });

  it("rejects a target outside the board", () => {
    const result = SwitchingV1Config.safeParse({ ...VALID, targets: [26] });
    expect(result.success).toBe(false);
  });

  it("rejects the bull, which has no treble to aim at (D297)", () => {
    const result = SwitchingV1Config.safeParse({ ...VALID, targets: [20, 25] });
    expect(result.success).toBe(false);
  });

  it("rejects an unknown key", () => {
    const result = SwitchingV1Config.safeParse({
      ...VALID,
      captureModeKey: "ANALYTICS",
    });
    expect(result.success).toBe(false);
  });

  it("rejects negative scoring values", () => {
    const result = SwitchingV1Config.safeParse({
      ...VALID,
      scoring: { single: -1, double: 2, treble: 3 },
    });
    expect(result.success).toBe(false);
  });
});

describe("WarmUpV1Config", () => {
  it("still accepts the bull as a phase target — it aims at no ring (D297)", () => {
    const result = WarmUpV1Config.safeParse({
      phases: [{ name: "Bull", targets: [25], weight: 1 }],
    });

    expect(result.success).toBe(true);
  });
});

describe("BullseyeCheckoutV1Config", () => {
  it("accepts the 81 start score", () => {
    expect(BullseyeCheckoutV1Config.safeParse({ startScore: 81 }).success).toBe(
      true,
    );
  });

  it("rejects any other start score — V1 is 81 only", () => {
    for (const startScore of [61, 80, 82, 100, "81"]) {
      expect(BullseyeCheckoutV1Config.safeParse({ startScore }).success).toBe(
        false,
      );
    }
  });

  it("rejects a missing start score and an unknown key", () => {
    expect(BullseyeCheckoutV1Config.safeParse({}).success).toBe(false);
    expect(
      BullseyeCheckoutV1Config.safeParse({ startScore: 81, threshold: 65 })
        .success,
    ).toBe(false);
  });

  it("is registered under BULLSEYE_CHECKOUT_V1", () => {
    expect(EXERCISE_RULESET_CONFIGS.BULLSEYE_CHECKOUT_V1).toBe(
      BullseyeCheckoutV1Config,
    );
  });
});

describe("BullUpV1Config", () => {
  it("accepts the empty configuration — the target is always the bull", () => {
    expect(BullUpV1Config.safeParse({}).success).toBe(true);
  });

  it("rejects any key", () => {
    expect(BullUpV1Config.safeParse({ target: 25 }).success).toBe(false);
    expect(BullUpV1Config.safeParse({ startScore: 81 }).success).toBe(false);
  });

  it("is registered under BULL_UP_V1", () => {
    expect(EXERCISE_RULESET_CONFIGS.BULL_UP_V1).toBe(BullUpV1Config);
  });
});

describe("CheckoutSequenceV1Config", () => {
  const VALID = { firstOutshot: 61, lastOutshot: 100, dartLimit: 6 };

  it("accepts the Catch 40 values", () => {
    expect(CheckoutSequenceV1Config.safeParse(VALID).success).toBe(true);
  });

  it("accepts the 80 to 100 range without a bull finish", () => {
    expect(
      CheckoutSequenceV1Config.safeParse({
        ...VALID,
        firstOutshot: 80,
        bullFinish: false,
      }).success,
    ).toBe(true);
  });

  it("rejects another range or dart limit", () => {
    for (const config of [
      { ...VALID, lastOutshot: 80 },
      { ...VALID, firstOutshot: 60 },
      { ...VALID, dartLimit: 9 },
    ]) {
      expect(CheckoutSequenceV1Config.safeParse(config).success).toBe(false);
    }
  });

  it("rejects extra keys", () => {
    expect(
      CheckoutSequenceV1Config.safeParse({ ...VALID, retry: true }).success,
    ).toBe(false);
  });
});

describe("RandomCheckoutV1Config", () => {
  const VALID = { minStart: 40, maxStart: 170, drawSeed: 42 };

  it("accepts the V1 range with a seed at both bounds", () => {
    for (const drawSeed of [0, 42, 0xffffffff]) {
      expect(
        RandomCheckoutV1Config.safeParse({ ...VALID, drawSeed }).success,
      ).toBe(true);
    }
  });

  it("rejects a missing or malformed seed", () => {
    for (const config of [
      { minStart: 40, maxStart: 170 },
      { ...VALID, drawSeed: -1 },
      { ...VALID, drawSeed: 2 ** 32 },
      { ...VALID, drawSeed: 1.5 },
    ]) {
      expect(RandomCheckoutV1Config.safeParse(config).success).toBe(false);
    }
  });

  it("rejects another range — V1 is 40-170 only", () => {
    for (const config of [
      { ...VALID, minStart: 2 },
      { ...VALID, maxStart: 80 },
    ]) {
      expect(RandomCheckoutV1Config.safeParse(config).success).toBe(false);
    }
  });

  it("rejects extra keys", () => {
    expect(
      RandomCheckoutV1Config.safeParse({ ...VALID, retry: true }).success,
    ).toBe(false);
  });

  it("is registered under RANDOM_CHECKOUT_V1", () => {
    expect(EXERCISE_RULESET_CONFIGS.RANDOM_CHECKOUT_V1).toBe(
      RandomCheckoutV1Config,
    );
  });
});

describe("HitCountV1Config", () => {
  const BIG_TREBLES = {
    targets: [20, 19, 18, 17].map((number) => ({ kind: "TREBLE", number })),
    dartsPerTarget: 9,
  };

  it("accepts the Big Trebles template", () => {
    expect(HitCountV1Config.safeParse(BIG_TREBLES).success).toBe(true);
  });

  it("accepts doubles and the bullseye", () => {
    expect(
      HitCountV1Config.safeParse({
        targets: [{ kind: "DOUBLE", number: 16 }, { kind: "BULL" }],
        dartsPerTarget: 3,
      }).success,
    ).toBe(true);
  });

  it("rejects darts per target that is not a positive multiple of three", () => {
    for (const dartsPerTarget of [0, 1, 2, 4, 10, -3, 4.5]) {
      expect(
        HitCountV1Config.safeParse({ ...BIG_TREBLES, dartsPerTarget }).success,
      ).toBe(false);
    }
  });

  it("rejects an empty list, a NUMBER target and an off-board number", () => {
    for (const targets of [
      [],
      [{ kind: "NUMBER", number: 20 }],
      [{ kind: "TREBLE", number: 21 }],
      [{ kind: "DOUBLE", number: 0 }],
      [{ kind: "BULL", number: 25 }],
    ]) {
      expect(
        HitCountV1Config.safeParse({ ...BIG_TREBLES, targets }).success,
      ).toBe(false);
    }
  });

  it("rejects extra keys", () => {
    expect(
      HitCountV1Config.safeParse({ ...BIG_TREBLES, scoring: 1 }).success,
    ).toBe(false);
  });

  it("is registered under HIT_COUNT_V1", () => {
    expect(EXERCISE_RULESET_CONFIGS.HIT_COUNT_V1).toBe(HitCountV1Config);
  });
});

describe("SwitchbladeV1Config", () => {
  it("accepts the empty config — the path is fixed", () => {
    expect(SwitchbladeV1Config.safeParse({}).success).toBe(true);
  });

  it("rejects any key, a custom path included", () => {
    expect(SwitchbladeV1Config.safeParse({ path: [] }).success).toBe(false);
    expect(SwitchbladeV1Config.safeParse({ rounds: 5 }).success).toBe(false);
  });

  it("is registered under SWITCHBLADE_V1", () => {
    expect(EXERCISE_RULESET_CONFIGS.SWITCHBLADE_V1).toBe(SwitchbladeV1Config);
  });
});

describe("DoublesLockV1Config", () => {
  it("accepts the empty config, which is the V1 ladder", () => {
    expect(DoublesLockV1Config.parse({})).toEqual({});
  });

  it("accepts each path variant", () => {
    for (const order of ["DESCENDING", "ASCENDING"]) {
      for (const doubles of ["ALL", "EVEN"]) {
        expect(DoublesLockV1Config.safeParse({ order, doubles }).success).toBe(
          true,
        );
      }
    }
  });

  it("rejects an unknown value or key", () => {
    expect(DoublesLockV1Config.safeParse({ order: "SIDEWAYS" }).success).toBe(
      false,
    );
    expect(DoublesLockV1Config.safeParse({ doubles: "ODD" }).success).toBe(
      false,
    );
    expect(DoublesLockV1Config.safeParse({ lockHits: 3 }).success).toBe(false);
    expect(DoublesLockV1Config.safeParse({ path: [] }).success).toBe(false);
  });

  it("is registered under DOUBLES_LOCK_V1", () => {
    expect(EXERCISE_RULESET_CONFIGS.DOUBLES_LOCK_V1).toBe(DoublesLockV1Config);
  });
});

describe("EmptyV1Config", () => {
  it("is the one schema behind every empty-config ruleset", () => {
    expect(BullUpV1Config).toBe(EmptyV1Config);
    expect(SwitchbladeV1Config).toBe(EmptyV1Config);
  });

  it("accepts {} and rejects any key", () => {
    expect(EmptyV1Config.safeParse({}).success).toBe(true);
    expect(EmptyV1Config.safeParse({ x: 1 }).success).toBe(false);
  });
});

describe("HalveItV1Config", () => {
  it("is the empty config — list and start total are fixed", () => {
    expect(HalveItV1Config).toBe(EmptyV1Config);
    expect(HalveItV1Config.safeParse({ startTotal: 40 }).success).toBe(false);
  });

  it("is registered under HALVE_IT_V1", () => {
    expect(EXERCISE_RULESET_CONFIGS.HALVE_IT_V1).toBe(HalveItV1Config);
  });
});

describe("SnakesLaddersV1Config", () => {
  it("is the empty config; levels, moves and finish are fixed", () => {
    expect(SnakesLaddersV1Config).toBe(EmptyV1Config);
    expect(SnakesLaddersV1Config.safeParse({ finish: 2 }).success).toBe(false);
  });

  it("is registered under DOUBLES_SNAKES_LADDERS_V1", () => {
    expect(EXERCISE_RULESET_CONFIGS.DOUBLES_SNAKES_LADDERS_V1).toBe(
      SnakesLaddersV1Config,
    );
  });
});

describe("VisitPathV1Config", () => {
  it("is the empty config; the T20, T20, bull path is fixed", () => {
    expect(VisitPathV1Config).toBe(EmptyV1Config);
    expect(VisitPathV1Config.safeParse({ path: "167" }).success).toBe(false);
  });

  it("is registered under VISIT_PATH_V1", () => {
    expect(EXERCISE_RULESET_CONFIGS.VISIT_PATH_V1).toBe(VisitPathV1Config);
  });
});

describe("DoublesCountdownV1Config", () => {
  it("is the empty config; the start and the path are fixed", () => {
    expect(DoublesCountdownV1Config).toBe(EmptyV1Config);
    expect(DoublesCountdownV1Config.safeParse({ start: 300 }).success).toBe(
      false,
    );
  });

  it("is registered under DOUBLES_COUNTDOWN_V1", () => {
    expect(EXERCISE_RULESET_CONFIGS.DOUBLES_COUNTDOWN_V1).toBe(
      DoublesCountdownV1Config,
    );
  });
});

describe("MarksToCloseV1Config", () => {
  it("is the empty config; targets, marks and threshold are fixed", () => {
    expect(MarksToCloseV1Config).toBe(EmptyV1Config);
    expect(MarksToCloseV1Config.safeParse({ marks: 3 }).success).toBe(false);
  });

  it("is registered under MARKS_TO_CLOSE_V1", () => {
    expect(EXERCISE_RULESET_CONFIGS.MARKS_TO_CLOSE_V1).toBe(
      MarksToCloseV1Config,
    );
  });
});

describe("BullRunV1Config", () => {
  it("is the empty config; the bull and the 500 goal are fixed", () => {
    expect(BullRunV1Config).toBe(EmptyV1Config);
    expect(BullRunV1Config.safeParse({ goal: 300 }).success).toBe(false);
  });

  it("is registered under BULL_RUN_V1", () => {
    expect(EXERCISE_RULESET_CONFIGS.BULL_RUN_V1).toBe(BullRunV1Config);
  });
});

describe("CheckoutPyramidV1Config", () => {
  it("is the empty config; the levels are fixed", () => {
    expect(CheckoutPyramidV1Config).toBe(EmptyV1Config);
    expect(CheckoutPyramidV1Config.safeParse({ firstLevel: 40 }).success).toBe(
      false,
    );
  });

  it("is registered under CHECKOUT_PYRAMID_V1", () => {
    expect(EXERCISE_RULESET_CONFIGS.CHECKOUT_PYRAMID_V1).toBe(
      CheckoutPyramidV1Config,
    );
  });
});

describe("SetupFinishV1Config", () => {
  it("takes no settings, or a path without the bullseye", () => {
    expect(SetupFinishV1Config.safeParse({}).success).toBe(true);
    expect(SetupFinishV1Config.safeParse({ bullFinish: false }).success).toBe(
      true,
    );
    expect(SetupFinishV1Config.safeParse({ bullFinish: true }).success).toBe(
      false,
    );
    expect(SetupFinishV1Config.safeParse({ threshold: 60 }).success).toBe(
      false,
    );
    expect(EXERCISE_RULESET_CONFIGS.SETUP_FINISH_V1).toBe(SetupFinishV1Config);
  });
});

describe("HALVING_DOUBLES_V1 config", () => {
  it("is the empty config; the list and the points are fixed", () => {
    expect(EXERCISE_RULESET_CONFIGS.HALVING_DOUBLES_V1).toBe(EmptyV1Config);
    expect(EmptyV1Config.safeParse({ penalty: 1 }).success).toBe(false);
  });
});

describe("CHECKOUT_TIERS_V1 config", () => {
  it("is the empty config; the outshots and the tiers are fixed", () => {
    expect(EXERCISE_RULESET_CONFIGS.CHECKOUT_TIERS_V1).toBe(EmptyV1Config);
    expect(EmptyV1Config.safeParse({ lastOutshot: 140 }).success).toBe(false);
  });
});

describe("JDC_CHALLENGE_V1 config", () => {
  it("is the empty config; the three parts and the points are fixed", () => {
    expect(EXERCISE_RULESET_CONFIGS.JDC_CHALLENGE_V1).toBe(EmptyV1Config);
  });
});

describe("CLOSE_SEQUENCE_V1 config", () => {
  it("is the empty config; the sequence and the hits to close are fixed", () => {
    expect(EXERCISE_RULESET_CONFIGS.CLOSE_SEQUENCE_V1).toBe(EmptyV1Config);
  });
});

describe("EXACT_TOTAL_V1 config", () => {
  it("is the empty config; the total and the dart budget are fixed", () => {
    expect(EXERCISE_RULESET_CONFIGS.EXACT_TOTAL_V1).toBe(EmptyV1Config);
  });
});

describe("CRICKET_NUMBERS_V1, DOUBLE_DOWN_V1 and RANDOM_TARGETS_V1 configs", () => {
  it("Cricket Numbers takes the empty config; its numbers and marks are fixed", () => {
    expect(EXERCISE_RULESET_CONFIGS.CRICKET_NUMBERS_V1).toBe(EmptyV1Config);
  });

  it.each(["DOUBLE_DOWN_V1", "RANDOM_TARGETS_V1"] as const)(
    "%s takes a 32-bit draw seed and nothing else",
    (key) => {
      const schema = EXERCISE_RULESET_CONFIGS[key];
      expect(schema.safeParse({ drawSeed: 0 }).success).toBe(true);
      expect(schema.safeParse({ drawSeed: 2 ** 32 }).success).toBe(false);
      expect(schema.safeParse({}).success).toBe(false);
      expect(schema.safeParse({ drawSeed: 1, minStart: 2 }).success).toBe(
        false,
      );
    },
  );
});

describe("RANDOM_TARGETS_V1 lowest treble", () => {
  it("is optional, and a board number when set", () => {
    const schema = EXERCISE_RULESET_CONFIGS.RANDOM_TARGETS_V1;
    const accepts = (lowestTreble: unknown) =>
      schema.safeParse({ drawSeed: 1, lowestTreble }).success;
    expect([1, 7, 20].every(accepts)).toBe(true);
    expect([0, 21, 7.5, "7"].some(accepts)).toBe(false);
  });
});

describe("EXERCISE_RULESET_CONFIGS", () => {
  it("rejects a config that is not an object under every registered key", () => {
    for (const schema of Object.values(EXERCISE_RULESET_CONFIGS)) {
      expect(schema.safeParse([]).success).toBe(false);
    }
  });
});
