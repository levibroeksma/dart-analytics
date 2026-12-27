import { describe, expect, it } from "vitest";
import { toWireConfig } from "@lib/game/rulesets/config-codec";
import {
  ACE_DEFAULTS,
  BLACKJACK_DARTS_DEFAULTS,
  BULL_500_DEFAULTS,
  FIVES_DEFAULTS,
  GOLD_HUNT_DEFAULTS,
  GOTCHA_DEFAULTS,
  INDY_500_DEFAULTS,
  NEIGHBOURS_DEFAULTS,
  BINGO_DARTS_DEFAULTS,
  BATTLESHIP_DARTS_DEFAULTS,
  CASTLE_DEFAULTS,
  MULLIGAN_DEFAULTS,
  NOUGHTS_AND_CROSSES_DEFAULTS,
  PRISONER_DEFAULTS,
  SCRAM_DEFAULTS,
  SHOOT_OUT_DEFAULTS,
  SHOVE_HAPENNY_DEFAULTS,
  WARFARE_DEFAULTS,
  FOLLOW_THE_LEADER_DEFAULTS,
  HIGH_AND_LOW_DEFAULTS,
  KNOCKOUT_DEFAULTS,
  OVERS_DEFAULTS,
  STEEPLECHASE_DEFAULTS,
  ENGLISH_CRICKET_DEFAULTS,
  HARE_AND_HOUNDS_DEFAULTS,
  GOLF_DARTS_DEFAULTS,
  DOLF_DEFAULTS,
  FOOTBALL_DARTS_DEFAULTS,
  TENNIS_DARTS_DEFAULTS,
  BOWLS_DARTS_DEFAULTS,
  LAWN_DARTS_DEFAULTS,
  SNOOKER_DARTS_DEFAULTS,
} from "@lib/game/rulesets/default-settings";
import {
  DoublesTrainingConfig,
  DoublesTrainingV2Config,
  DoublesTrainingV3Config,
  AroundTheClockConfig,
  BaseballConfig,
  BaseballV2Config,
  ACE_ROUNDS_MAX,
  ACE_ROUNDS_MIN,
  AceConfig,
  Bull500Config,
  Bull500V2Config,
  GotchaConfig,
  OversConfig,
  KnockoutConfig,
  HighAndLowConfig,
  ShootOutConfig,
  ScramConfig,
  SteeplechaseConfig,
  MulliganConfig,
  BingoDartsConfig,
  ShoveHapennyConfig,
  NoughtsAndCrossesConfig,
  BowlsDartsConfig,
  LawnDartsConfig,
  SnookerDartsConfig,
  BattleshipDartsConfig,
  NeighboursConfig,
  TennisDartsConfig,
  AcesConfig,
  BlackjackDartsConfig,
  PokerDartsConfig,
  Indy500Config,
  CastleConfig,
  EnglishCricketConfig,
  HareAndHoundsConfig,
  FootballDartsConfig,
  WarfareConfig,
  GoldHuntConfig,
  GolfDartsConfig,
  BowlingDartsConfig,
  DolfConfig,
  FivesConfig,
  KillerConfig,
  FollowTheLeaderConfig,
  PrisonerConfig,
  Bobs27Config,
  Bobs27V2Config,
  Bobs27V3Config,
  CricketConfig,
  MarksTimedConfig,
  TacticsConfig,
  MickeyMouseConfig,
  AroundTheClockV2Config,
  AroundTheClockV5Config,
  type AroundTheClockV5ConfigData,
  AroundTheClockV3Config,
  FiveOhOneConfig,
  OneTwentyOneV2Config,
  OneTwentyOneV3Config,
  RULESET_CONFIGS,
  ScoreTrainingConfig,
  ScoreTrainingV2Config,
  ShanghaiV2Config,
  ShanghaiV3Config,
  ShanghaiV4Config,
  SinglesConfig,
  SinglesV2Config,
  SinglesV3Config,
  SinglesV4Config,
  TuodConfig,
} from "@lib/types";
import { toSnapshot } from "@lib/game/rulesets/config-codec";

describe("FiveOhOneConfig starting_score floor", () => {
  const validRest = {
    legs_to_win: 1,
    check_in: "STRAIGHT_IN",
    check_out: "DOUBLE_OUT",
    max_darts_per_turn: 3,
    max_visit_score: 180,
  };

  it("rejects starting_score: 0, which a double-out leg can never finish from", () => {
    const result = FiveOhOneConfig.safeParse({
      ...validRest,
      starting_score: 0,
    });
    expect(result.success).toBe(false);
  });

  it("rejects starting_score: 1, since 1 cannot be finished on a double", () => {
    const result = FiveOhOneConfig.safeParse({
      ...validRest,
      starting_score: 1,
    });
    expect(result.success).toBe(false);
  });

  it("accepts starting_score: 2, the minimum finishable double-out score", () => {
    const result = FiveOhOneConfig.safeParse({
      ...validRest,
      starting_score: 2,
    });
    expect(result.success).toBe(true);
  });

  it("bounds starting_score at 999, the highest variation the statistics read accepts", () => {
    expect(
      FiveOhOneConfig.safeParse({ ...validRest, starting_score: 999 }).success,
    ).toBe(true);
    expect(
      FiveOhOneConfig.safeParse({ ...validRest, starting_score: 1000 }).success,
    ).toBe(false);
  });
});

describe("ScoreTrainingConfig duration_value bounds", () => {
  it("rejects duration_value: 0 for ROUNDS, one below the floor", () => {
    const result = ScoreTrainingConfig.safeParse({
      duration_type: "ROUNDS",
      duration_value: 0,
      max_darts_per_turn: 3,
    });
    expect(result.success).toBe(false);
  });

  it("reports an out-of-range duration_value as a custom issue on that field", () => {
    const result = ScoreTrainingConfig.safeParse({
      duration_type: "ROUNDS",
      duration_value: 0,
      max_darts_per_turn: 3,
    });
    expect(result.error?.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "custom",
          path: ["duration_value"],
          message: "duration_value must be between 1 and 100 for ROUNDS",
        }),
      ]),
    );
  });

  it("accepts duration_value: 1 for ROUNDS, the floor", () => {
    const result = ScoreTrainingConfig.safeParse({
      duration_type: "ROUNDS",
      duration_value: 1,
      max_darts_per_turn: 3,
    });
    expect(result.success).toBe(true);
  });

  it("accepts duration_value: 100 for ROUNDS, the ceiling", () => {
    const result = ScoreTrainingConfig.safeParse({
      duration_type: "ROUNDS",
      duration_value: 100,
      max_darts_per_turn: 3,
    });
    expect(result.success).toBe(true);
  });

  it("rejects duration_value: 101 for ROUNDS, one past the ceiling", () => {
    const result = ScoreTrainingConfig.safeParse({
      duration_type: "ROUNDS",
      duration_value: 101,
      max_darts_per_turn: 3,
    });
    expect(result.success).toBe(false);
  });

  it("rejects duration_value: 2 for MINUTES, one below the floor", () => {
    const result = ScoreTrainingConfig.safeParse({
      duration_type: "MINUTES",
      duration_value: 2,
      max_darts_per_turn: 3,
    });
    expect(result.success).toBe(false);
  });

  it("accepts duration_value: 3 for MINUTES, the floor", () => {
    const result = ScoreTrainingConfig.safeParse({
      duration_type: "MINUTES",
      duration_value: 3,
      max_darts_per_turn: 3,
    });
    expect(result.success).toBe(true);
  });

  it("accepts duration_value: 30 for MINUTES, the ceiling", () => {
    const result = ScoreTrainingConfig.safeParse({
      duration_type: "MINUTES",
      duration_value: 30,
      max_darts_per_turn: 3,
    });
    expect(result.success).toBe(true);
  });

  it("rejects duration_value: 31 for MINUTES, one past the ceiling", () => {
    const result = ScoreTrainingConfig.safeParse({
      duration_type: "MINUTES",
      duration_value: 31,
      max_darts_per_turn: 3,
    });
    expect(result.success).toBe(false);
  });
});

describe("TuodConfig bounds", () => {
  const validRest = {
    finish_bonus: 10,
    miss_penalty: 1,
    duration_type: "ROUNDS",
    duration_value: 10,
    max_darts_per_turn: 3,
  };

  it("rejects starting_target: 1, which no double can finish", () => {
    const result = TuodConfig.safeParse({ ...validRest, starting_target: 1 });
    expect(result.success).toBe(false);
  });

  it("accepts starting_target: 2, the minimum finishable double-out target", () => {
    const result = TuodConfig.safeParse({ ...validRest, starting_target: 2 });
    expect(result.success).toBe(true);
  });

  it("rejects a finish_bonus or miss_penalty that cannot move the ladder", () => {
    expect(
      TuodConfig.safeParse({
        ...validRest,
        starting_target: 41,
        finish_bonus: 0,
      }).success,
    ).toBe(false);
    expect(
      TuodConfig.safeParse({
        ...validRest,
        starting_target: 41,
        miss_penalty: 0,
      }).success,
    ).toBe(false);
  });

  it("rejects a visit longer than three darts", () => {
    const result = TuodConfig.safeParse({
      ...validRest,
      starting_target: 41,
      max_darts_per_turn: 4,
    });
    expect(result.success).toBe(false);
  });

  it("rejects duration_value: 0 for ROUNDS, one below the floor", () => {
    const result = TuodConfig.safeParse({
      ...validRest,
      starting_target: 41,
      duration_value: 0,
    });
    expect(result.success).toBe(false);
  });

  it("accepts duration_value: 100 for ROUNDS, the ceiling", () => {
    const result = TuodConfig.safeParse({
      ...validRest,
      starting_target: 41,
      duration_value: 100,
    });
    expect(result.success).toBe(true);
  });

  it("rejects duration_value: 101 for ROUNDS, one past the ceiling", () => {
    const result = TuodConfig.safeParse({
      ...validRest,
      starting_target: 41,
      duration_value: 101,
    });
    expect(result.success).toBe(false);
  });

  it("rejects duration_value: 2 for MINUTES, one below the floor", () => {
    const result = TuodConfig.safeParse({
      ...validRest,
      starting_target: 41,
      duration_type: "MINUTES",
      duration_value: 2,
    });
    expect(result.success).toBe(false);
  });

  it("accepts duration_value: 3 for MINUTES, the floor", () => {
    const result = TuodConfig.safeParse({
      ...validRest,
      starting_target: 41,
      duration_type: "MINUTES",
      duration_value: 3,
    });
    expect(result.success).toBe(true);
  });

  it("accepts duration_value: 30 for MINUTES, the ceiling", () => {
    const result = TuodConfig.safeParse({
      ...validRest,
      starting_target: 41,
      duration_type: "MINUTES",
      duration_value: 30,
    });
    expect(result.success).toBe(true);
  });

  it("rejects duration_value: 31 for MINUTES, one past the ceiling", () => {
    const result = TuodConfig.safeParse({
      ...validRest,
      starting_target: 41,
      duration_type: "MINUTES",
      duration_value: 31,
    });
    expect(result.success).toBe(false);
  });
});

describe("RULESET_CONFIGS strictness", () => {
  it("validates 501_V2 against the V2 schema, not the V1 one", () => {
    const v1Shaped = {
      starting_score: 501,
      legs_to_win: 1,
      check_in: "STRAIGHT_IN",
      check_out: "DOUBLE_OUT",
      max_darts_per_turn: 3,
    };
    expect(RULESET_CONFIGS["501_V2"].safeParse(v1Shaped).success).toBe(false);
    expect(RULESET_CONFIGS["501_V1"].safeParse(v1Shaped).success).toBe(true);
  });

  it("validates 501_V2 against the V2 schema, not the V1 one", () => {
    const v1Shaped = {
      starting_score: 501,
      legs_to_win: 1,
      check_in: "STRAIGHT_IN",
      check_out: "DOUBLE_OUT",
      max_darts_per_turn: 3,
    };
    expect(RULESET_CONFIGS["501_V2"].safeParse(v1Shaped).success).toBe(false);
    expect(RULESET_CONFIGS["501_V1"].safeParse(v1Shaped).success).toBe(true);
  });

  it("rejects a key the schema does not model instead of silently stripping it", () => {
    const result = RULESET_CONFIGS["501_V1"].safeParse({
      starting_score: 501,
      legs_to_win: 1,
      sets_to_win: 1,
      check_in: "STRAIGHT_IN",
      check_out: "DOUBLE_OUT",
      max_darts_per_turn: 3,
    });
    expect(result.success).toBe(false);
  });

  it("still applies defaults for keys the schema does model but the wire config omits", () => {
    const result = RULESET_CONFIGS["501_V1"].safeParse({
      legs_to_win: 1,
      check_in: "STRAIGHT_IN",
      check_out: "DOUBLE_OUT",
      max_darts_per_turn: 3,
    });
    expect(result.success).toBe(true);
  });
});

describe("AroundTheClockConfig", () => {
  it("accepts an empty object", () => {
    const result = AroundTheClockConfig.safeParse({});
    expect(result.success).toBe(true);
  });

  it("rejects any key (the schema is .strict())", () => {
    const result = AroundTheClockConfig.safeParse({ rounds: 20 });
    expect(result.success).toBe(false);
  });
});

describe("RULESET_CONFIGS", () => {
  it("registers AROUND_THE_CLOCK_V1", () => {
    expect(RULESET_CONFIGS.AROUND_THE_CLOCK_V1).toBe(AroundTheClockConfig);
  });

  it("registers CRICKET_V1", () => {
    expect(RULESET_CONFIGS.CRICKET_V1).toBe(CricketConfig);
  });

  it("registers CRICKET_V3 and TACTICS_V3 on the timed marks config", () => {
    expect(RULESET_CONFIGS.CRICKET_V3).toBe(MarksTimedConfig);
    expect(RULESET_CONFIGS.TACTICS_V3).toBe(MarksTimedConfig);
    expect(
      toSnapshot("CRICKET_V3", {
        duration_type: "MINUTES",
        duration_value: 12,
      }),
    ).toEqual({ durationType: "MINUTES", durationValue: 12 });
  });

  it("registers CRICKET_V2 on the shared empty strict config", () => {
    expect(RULESET_CONFIGS.CRICKET_V2).toBe(CricketConfig);
    expect(CricketConfig.safeParse({}).success).toBe(true);
    expect(CricketConfig.safeParse({ mode: "X" }).success).toBe(false);
  });

  it("rejects any Cricket config key", () => {
    expect(CricketConfig.safeParse({ objectives: [20] }).success).toBe(false);
    expect(CricketConfig.safeParse({}).success).toBe(true);
  });

  it("registers TACTICS_V2 on the shared empty strict config", () => {
    expect(RULESET_CONFIGS.TACTICS_V2).toBe(TacticsConfig);
    expect(TacticsConfig.safeParse({}).success).toBe(true);
    expect(TacticsConfig.safeParse({ mode: "X" }).success).toBe(false);
  });

  it("registers TACTICS_V1", () => {
    expect(RULESET_CONFIGS.TACTICS_V1).toBe(TacticsConfig);
  });

  it("rejects any Tactics config key", () => {
    expect(TacticsConfig.safeParse({ rule: "STRICT" }).success).toBe(false);
    expect(TacticsConfig.safeParse({}).success).toBe(true);
  });
});

describe("OneTwentyOneV2Config", () => {
  it("accepts TARGET with no duration_value", () => {
    const result = OneTwentyOneV2Config.safeParse({ duration_type: "TARGET" });
    expect(result.success).toBe(true);
  });

  it("rejects TARGET carrying a duration_value", () => {
    const result = OneTwentyOneV2Config.safeParse({
      duration_type: "TARGET",
      duration_value: 10,
    });
    expect(result.success).toBe(false);
  });

  it("accepts ROUNDS at the bounds (1 and 50)", () => {
    expect(
      OneTwentyOneV2Config.safeParse({
        duration_type: "ROUNDS",
        duration_value: 1,
      }).success,
    ).toBe(true);
    expect(
      OneTwentyOneV2Config.safeParse({
        duration_type: "ROUNDS",
        duration_value: 50,
      }).success,
    ).toBe(true);
  });

  it("rejects ROUNDS outside 1..50", () => {
    expect(
      OneTwentyOneV2Config.safeParse({
        duration_type: "ROUNDS",
        duration_value: 0,
      }).success,
    ).toBe(false);
    expect(
      OneTwentyOneV2Config.safeParse({
        duration_type: "ROUNDS",
        duration_value: 51,
      }).success,
    ).toBe(false);
  });

  it("accepts MINUTES at the bounds (3 and 30)", () => {
    expect(
      OneTwentyOneV2Config.safeParse({
        duration_type: "MINUTES",
        duration_value: 3,
      }).success,
    ).toBe(true);
    expect(
      OneTwentyOneV2Config.safeParse({
        duration_type: "MINUTES",
        duration_value: 30,
      }).success,
    ).toBe(true);
  });

  it("rejects MINUTES outside 3..30", () => {
    expect(
      OneTwentyOneV2Config.safeParse({
        duration_type: "MINUTES",
        duration_value: 2,
      }).success,
    ).toBe(false);
    expect(
      OneTwentyOneV2Config.safeParse({
        duration_type: "MINUTES",
        duration_value: 31,
      }).success,
    ).toBe(false);
  });

  it("rejects ROUNDS/MINUTES with duration_value omitted", () => {
    expect(
      OneTwentyOneV2Config.safeParse({ duration_type: "ROUNDS" }).success,
    ).toBe(false);
  });

  it("rejects an unknown key (the schema is .strict())", () => {
    expect(
      OneTwentyOneV2Config.safeParse({
        duration_type: "TARGET",
        extra: 1,
      }).success,
    ).toBe(false);
  });
});

describe("RULESET_CONFIGS 121_V2", () => {
  it("registers 121_V2", () => {
    expect(RULESET_CONFIGS["121_V2"]).toBe(OneTwentyOneV2Config);
  });
});

describe("ScoreTrainingV2Config", () => {
  const defaults = {
    duration_type: "ROUNDS",
    duration_value: 10,
    max_darts_per_turn: 3,
    max_visit_score: 180,
    variant: "STANDARD",
    target_score: null,
  };
  const accepts = (overrides: Record<string, unknown>) =>
    ScoreTrainingV2Config.safeParse({ ...defaults, ...overrides }).success;

  it("registers SCORE_TRAINING_V2", () => {
    expect(RULESET_CONFIGS.SCORE_TRAINING_V2).toBe(ScoreTrainingV2Config);
  });

  it.each([
    ["STANDARD", 10],
    ["BIG_BULL", 10],
    ["MULTIPLE_COUNT_UP", 10],
    ["EAGLES_EYE", 8],
    ["STREAK", 20],
    ["UP_DOWN", 10],
  ])("accepts %s over %i visits", (variant, duration_value) => {
    expect(accepts({ variant, duration_value })).toBe(true);
  });

  it.each([
    ["STANDARD", true],
    ["BIG_BULL", true],
    ["MULTIPLE_COUNT_UP", true],
    ["EAGLES_EYE", false],
    ["STREAK", false],
    ["UP_DOWN", false],
  ])("on the clock, %s is accepted: %s", (variant, accepted) => {
    for (const duration_value of [10, 20])
      expect(
        accepts({ variant, duration_type: "MINUTES", duration_value }),
      ).toBe(accepted);
  });

  it("refuses a Streak that is not 20 visits and an odd Up Down", () => {
    expect(accepts({ variant: "STREAK", duration_value: 19 })).toBe(false);
    expect(accepts({ variant: "STREAK", duration_value: 21 })).toBe(false);
    expect(accepts({ variant: "UP_DOWN", duration_value: 9 })).toBe(false);
  });

  it.each([1, 600, 36000])("accepts a target of %i", (target_score) => {
    expect(accepts({ target_score })).toBe(true);
  });

  it.each([0, 36001, 1.5, "600"])("refuses a target of %s", (target_score) => {
    expect(accepts({ target_score })).toBe(false);
  });

  it("refuses a target in Up Down", () => {
    expect(accepts({ variant: "UP_DOWN", target_score: 100 })).toBe(false);
  });

  it.each(["variant", "target_score"])("refuses a config missing %s", (key) => {
    const config: Record<string, unknown> = { ...defaults };
    delete config[key];
    expect(ScoreTrainingV2Config.safeParse(config).success).toBe(false);
  });

  it("refuses an unknown variant and an unknown key", () => {
    expect(accepts({ variant: "LOW" })).toBe(false);
    expect(accepts({ streak: true })).toBe(false);
  });
});

describe("OneTwentyOneV3Config", () => {
  const defaults = {
    duration_type: "TARGET",
    dart_budget: 9,
    fail_rule: "EASY",
    safehouse: false,
  };
  const accepts = (config: Record<string, unknown>) =>
    OneTwentyOneV3Config.safeParse(config).success;

  it("registers 121_V3", () => {
    expect(RULESET_CONFIGS["121_V3"]).toBe(OneTwentyOneV3Config);
  });

  it.each([3, 6, 9])("accepts a dart budget of %i", (dart_budget) => {
    expect(accepts({ ...defaults, dart_budget })).toBe(true);
  });

  it.each([0, 4, 12, "9"])("rejects a dart budget of %s", (dart_budget) => {
    expect(accepts({ ...defaults, dart_budget })).toBe(false);
  });

  it.each(["EASY", "HARD", "EXTREME"])("accepts %s fail", (fail_rule) => {
    expect(accepts({ ...defaults, fail_rule })).toBe(true);
  });

  it("rejects an unknown fail rule, an unknown key and a non-boolean safehouse", () => {
    expect(accepts({ ...defaults, fail_rule: "NORMAL" })).toBe(false);
    expect(accepts({ ...defaults, start: 100 })).toBe(false);
    expect(accepts({ ...defaults, safehouse: "yes" })).toBe(false);
  });

  it.each(["duration_type", "dart_budget", "fail_rule", "safehouse"])(
    "rejects a config missing %s",
    (key) => {
      const config: Record<string, unknown> = { ...defaults };
      delete config[key];
      expect(accepts(config)).toBe(false);
    },
  );

  it("keeps 121_V2's duration bounds", () => {
    const timed = (duration_type: string, duration_value?: number) =>
      accepts({ ...defaults, duration_type, duration_value });
    expect(timed("ROUNDS", 10)).toBe(true);
    expect(timed("ROUNDS", 51)).toBe(false);
    expect(timed("MINUTES", 2)).toBe(false);
    expect(timed("ROUNDS")).toBe(false);
    expect(timed("TARGET", 10)).toBe(false);
  });
});

describe("ShanghaiV2Config", () => {
  it("accepts NORMAL", () => {
    expect(ShanghaiV2Config.safeParse({ difficulty: "NORMAL" }).success).toBe(
      true,
    );
  });

  it("accepts HARD", () => {
    expect(ShanghaiV2Config.safeParse({ difficulty: "HARD" }).success).toBe(
      true,
    );
  });

  it("rejects an unrecognized difficulty value", () => {
    expect(
      ShanghaiV2Config.safeParse({ difficulty: "IMPOSSIBLE" }).success,
    ).toBe(false);
  });

  it("rejects a config missing difficulty", () => {
    expect(ShanghaiV2Config.safeParse({}).success).toBe(false);
  });

  it("rejects an unknown key (the schema is .strict())", () => {
    expect(
      ShanghaiV2Config.safeParse({ difficulty: "NORMAL", rounds: 7 }).success,
    ).toBe(false);
  });
});

describe("SinglesConfig difficulty", () => {
  const validRest = {
    order_mode: "LOW_TO_HIGH",
    target_order: [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25,
    ],
  };

  it("accepts EASY", () => {
    expect(
      SinglesConfig.safeParse({ ...validRest, difficulty: "EASY" }).success,
    ).toBe(true);
  });

  it("rejects HARD — a V1 config is never widened in place", () => {
    expect(
      SinglesConfig.safeParse({ ...validRest, difficulty: "HARD" }).success,
    ).toBe(false);
  });

  it("rejects an unrecognized difficulty value", () => {
    expect(
      SinglesConfig.safeParse({ ...validRest, difficulty: "PROFESSIONAL" })
        .success,
    ).toBe(false);
  });
});

describe("SinglesV2Config difficulty", () => {
  const validRest = {
    order_mode: "LOW_TO_HIGH",
    target_order: [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25,
    ],
  };

  it("accepts EASY", () => {
    expect(
      SinglesV2Config.safeParse({ ...validRest, difficulty: "EASY" }).success,
    ).toBe(true);
  });

  it("accepts HARD", () => {
    expect(
      SinglesV2Config.safeParse({ ...validRest, difficulty: "HARD" }).success,
    ).toBe(true);
  });

  it("accepts EXTREME", () => {
    expect(
      SinglesV2Config.safeParse({ ...validRest, difficulty: "EXTREME" })
        .success,
    ).toBe(true);
  });

  it("rejects an unrecognized difficulty value", () => {
    expect(
      SinglesV2Config.safeParse({ ...validRest, difficulty: "PROFESSIONAL" })
        .success,
    ).toBe(false);
  });
});

describe("SinglesV3Config scoring_mode", () => {
  const validRest = {
    order_mode: "LOW_TO_HIGH",
    target_order: [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25,
    ],
    difficulty: "EASY",
  };

  it("accepts STANDARD", () => {
    expect(
      SinglesV3Config.safeParse({ ...validRest, scoring_mode: "STANDARD" })
        .success,
    ).toBe(true);
  });

  it("accepts ACCURACY", () => {
    expect(
      SinglesV3Config.safeParse({ ...validRest, scoring_mode: "ACCURACY" })
        .success,
    ).toBe(true);
  });

  it("rejects an unrecognized scoring_mode value", () => {
    expect(
      SinglesV3Config.safeParse({ ...validRest, scoring_mode: "PRECISE" })
        .success,
    ).toBe(false);
  });
});

describe("SinglesV4Config", () => {
  const numbers = Array.from({ length: 20 }, (_, i) => i + 1);
  const withBull = {
    order_mode: "LOW_TO_HIGH",
    target_set: "NUMBERS_AND_BULL",
    target_order: [...numbers, 25],
    difficulty: "EASY",
    scoring_mode: "STANDARD",
  };
  const numbersOnly = {
    ...withBull,
    target_set: "NUMBERS_ONLY",
    target_order: numbers,
  };
  const accepts = (config: unknown) =>
    SinglesV4Config.safeParse(config).success;

  it("is the schema of SINGLES_V4", () => {
    expect(RULESET_CONFIGS.SINGLES_V4).toBe(SinglesV4Config);
  });

  it.each(["EASY", "HARD", "EXTREME", "PROFESSIONAL"])(
    "accepts %s with every target set and scoring value it can meet",
    (difficulty) => {
      for (const scoring_mode of ["STANDARD", "ACCURACY"])
        expect(accepts({ ...withBull, difficulty, scoring_mode })).toBe(true);
      for (const scoring_mode of ["STANDARD", "ACCURACY", "ONE_EIGHTY"])
        expect(accepts({ ...numbersOnly, difficulty, scoring_mode })).toBe(
          true,
        );
    },
  );

  it("refuses ONE_EIGHTY with the bull, on scoring_mode", () => {
    const result = SinglesV4Config.safeParse({
      ...withBull,
      scoring_mode: "ONE_EIGHTY",
    });
    expect(result.error?.issues.map((issue) => issue.path)).toEqual([
      ["scoring_mode"],
    ]);
  });

  it("refuses a target_order that does not match its target_set", () => {
    expect(accepts({ ...withBull, target_order: numbers })).toBe(false);
    expect(accepts({ ...numbersOnly, target_order: [...numbers, 25] })).toBe(
      false,
    );
    expect(
      accepts({ ...numbersOnly, target_order: [...numbers.slice(0, 19), 25] }),
    ).toBe(false);
    expect(
      accepts({ ...numbersOnly, target_order: [...numbers.slice(0, 19), 1] }),
    ).toBe(false);
  });

  it("refuses a config without target_set, and an unknown value", () => {
    const { target_set: _omitted, ...rest } = withBull;
    expect(accepts(rest)).toBe(false);
    expect(accepts({ ...withBull, difficulty: "WORLD_CLASS" })).toBe(false);
    expect(accepts({ ...withBull, scoring_mode: "PRECISE" })).toBe(false);
  });
});

describe("RULESET_CONFIGS SHANGHAI_V2", () => {
  it("registers SHANGHAI_V2", () => {
    expect(RULESET_CONFIGS.SHANGHAI_V2).toBe(ShanghaiV2Config);
  });
});

describe("ShanghaiV4Config", () => {
  const timed = {
    difficulty: "NORMAL",
    range_start: 1,
    range_end: 10,
    instant_win: false,
    duration_type: "MINUTES",
    duration_value: 10,
  };
  const issuePaths = (config: unknown) =>
    ShanghaiV4Config.safeParse(config).error?.issues.map((issue) => issue.path);

  it("registers SHANGHAI_V4", () => {
    expect(RULESET_CONFIGS.SHANGHAI_V4).toBe(ShanghaiV4Config);
  });

  it("accepts 3 and 30 minutes, and either win rule without a clock", () => {
    for (const duration_value of [3, 30])
      expect(issuePaths({ ...timed, duration_value })).toBeUndefined();
    const untimed = { duration_type: "UNTIMED", duration_value: null };
    for (const instant_win of [true, false])
      expect(issuePaths({ ...timed, ...untimed, instant_win })).toBeUndefined();
  });

  it("refuses a timed game with instant win, on instant_win", () => {
    expect(issuePaths({ ...timed, instant_win: true })).toEqual([
      ["instant_win"],
    ]);
  });

  it("refuses minutes outside the bounds, on duration_value", () => {
    for (const duration_value of [2, 31, null])
      expect(issuePaths({ ...timed, duration_value })).toEqual([
        ["duration_value"],
      ]);
  });
});

describe("ShanghaiV3Config", () => {
  const valid = {
    difficulty: "NORMAL",
    range_start: 13,
    range_end: 20,
    instant_win: true,
  };

  it("registers SHANGHAI_V3", () => {
    expect(RULESET_CONFIGS.SHANGHAI_V3).toBe(ShanghaiV3Config);
  });

  it("accepts a valid range, a single-round range and the full board", () => {
    expect(ShanghaiV3Config.safeParse(valid).success).toBe(true);
    expect(
      ShanghaiV3Config.safeParse({ ...valid, range_start: 7, range_end: 7 })
        .success,
    ).toBe(true);
    expect(
      ShanghaiV3Config.safeParse({ ...valid, range_start: 1, range_end: 20 })
        .success,
    ).toBe(true);
  });

  it.each([
    ["start after end", { range_start: 8, range_end: 7 }],
    ["start below 1", { range_start: 0 }],
    ["end above 20", { range_end: 21 }],
    ["non-integer", { range_start: 1.5 }],
    ["unknown key", { extra: true }],
  ])("rejects %s", (_name, patch) => {
    expect(ShanghaiV3Config.safeParse({ ...valid, ...patch }).success).toBe(
      false,
    );
  });

  it.each(["difficulty", "range_start", "range_end", "instant_win"])(
    "rejects a missing %s",
    (key) => {
      const { [key]: _omit, ...rest } = valid as Record<string, unknown>;
      expect(ShanghaiV3Config.safeParse(rest).success).toBe(false);
    },
  );
});

describe("AroundTheClockV2Config", () => {
  const v2Base = {
    path_direction: "LOW_TO_HIGH",
    odds_first: false,
    segment_rule: "ANY",
    difficulty: "EASY",
    duration_type: "UNTIMED",
    duration_value: null,
  } as const;

  it("accepts the untimed default", () => {
    expect(AroundTheClockV2Config.safeParse(v2Base).success).toBe(true);
  });

  it("accepts MINUTES 3 and 30", () => {
    for (const v of [3, 30]) {
      expect(
        AroundTheClockV2Config.safeParse({
          ...v2Base,
          duration_type: "MINUTES",
          duration_value: v,
        }).success,
      ).toBe(true);
    }
  });

  it("rejects MINUTES 2, 31 and null", () => {
    for (const v of [2, 31, null]) {
      expect(
        AroundTheClockV2Config.safeParse({
          ...v2Base,
          duration_type: "MINUTES",
          duration_value: v,
        }).success,
      ).toBe(false);
    }
  });

  it("rejects UNTIMED carrying a value", () => {
    expect(
      AroundTheClockV2Config.safeParse({ ...v2Base, duration_value: 10 })
        .success,
    ).toBe(false);
  });

  it("rejects unknown keys and bad enums", () => {
    expect(
      AroundTheClockV2Config.safeParse({ ...v2Base, extra: 1 }).success,
    ).toBe(false);
    expect(
      AroundTheClockV2Config.safeParse({ ...v2Base, difficulty: "EXTREME" })
        .success,
    ).toBe(false);
  });

  it("is registered as AROUND_THE_CLOCK_V2", () => {
    expect(RULESET_CONFIGS.AROUND_THE_CLOCK_V2).toBe(AroundTheClockV2Config);
  });

  it("toSnapshot camel-cases every key", () => {
    expect(toSnapshot("AROUND_THE_CLOCK_V2", v2Base)).toEqual({
      pathDirection: "LOW_TO_HIGH",
      oddsFirst: false,
      segmentRule: "ANY",
      difficulty: "EASY",
      durationType: "UNTIMED",
      durationValue: null,
    });
  });
});

describe("BaseballV2Config", () => {
  it("registers BASEBALL_V2", () => {
    expect(RULESET_CONFIGS.BASEBALL_V2).toBe(BaseballV2Config);
  });

  it("takes only MINUTES, 3 to 30 whole minutes", () => {
    const parses = (duration_value: unknown, duration_type = "MINUTES") =>
      BaseballV2Config.safeParse({ duration_type, duration_value }).success;
    expect([3, 30].map((minutes) => parses(minutes))).toEqual([true, true]);
    expect([2, 31, 4.5, null].some((minutes) => parses(minutes))).toBe(false);
    expect(parses(10, "UNTIMED")).toBe(false);
  });
});

describe("BaseballConfig", () => {
  it("registers BASEBALL_V1", () => {
    expect(RULESET_CONFIGS.BASEBALL_V1).toBe(BaseballConfig);
  });

  it("accepts only the empty object", () => {
    expect(BaseballConfig.safeParse({}).success).toBe(true);
    expect(BaseballConfig.safeParse({ innings: 9 }).success).toBe(false);
  });
});

describe("AroundTheClockV3Config", () => {
  const v3Base = {
    path_direction: "LOW_TO_HIGH",
    odds_first: false,
    segment_rule: "ANY",
    difficulty: "EASY",
    duration_type: "UNTIMED",
    duration_value: null,
    lives: 3,
  } as const;
  const refuses = (over: Record<string, unknown>) =>
    AroundTheClockV3Config.safeParse({ ...v3Base, ...over }).success;

  it("accepts the V2 fields with lives 3 on Easy untimed", () => {
    expect(AroundTheClockV3Config.safeParse(v3Base).success).toBe(true);
  });

  it("refuses lives with HARD", () => {
    expect(refuses({ difficulty: "HARD" })).toBe(false);
  });

  it("refuses lives with a timed run", () => {
    expect(refuses({ duration_type: "MINUTES", duration_value: 10 })).toBe(
      false,
    );
  });

  it("refuses a duration_value", () => {
    expect(refuses({ duration_value: 5 })).toBe(false);
  });

  it("refuses lives 2", () => {
    expect(refuses({ lives: 2 })).toBe(false);
  });

  it("refuses a missing lives", () => {
    const { lives: _lives, ...rest } = v3Base;
    expect(AroundTheClockV3Config.safeParse(rest).success).toBe(false);
  });

  it("refuses an unknown key", () => {
    expect(refuses({ extra: 1 })).toBe(false);
  });

  it("keeps V2 untouched by the field extraction", () => {
    const { lives: _lives, ...v2Fields } = v3Base;
    expect(AroundTheClockV2Config.safeParse(v2Fields).success).toBe(true);
    expect(AroundTheClockV2Config.safeParse(v3Base).success).toBe(false);
  });
});

describe("Bobs27V2Config", () => {
  it("accepts the Easy mode and fills the V1 defaults", () => {
    expect(Bobs27V2Config.parse({ mode: "EASY" })).toEqual({
      mode: "EASY",
      start_score: 27,
      bull_hit_value: 50,
      miss_penalty_multiplier: 1,
    });
  });

  it("requires the mode", () => {
    expect(Bobs27V2Config.safeParse({}).success).toBe(false);
  });

  it("rejects any mode but EASY", () => {
    expect(Bobs27V2Config.safeParse({ mode: "HARD" }).success).toBe(false);
  });

  it("stays strict after extending V1", () => {
    expect(Bobs27V2Config.safeParse({ mode: "EASY", lives: 3 }).success).toBe(
      false,
    );
  });

  it("is the config registered for BOBS27_V2", () => {
    expect(RULESET_CONFIGS.BOBS27_V2).toBe(Bobs27V2Config);
  });

  it("leaves V1 refusing a mode key", () => {
    expect(Bobs27Config.safeParse({ mode: "EASY" }).success).toBe(false);
  });
});

describe("Bobs27V3Config", () => {
  const timed = { mode: "EASY", duration_type: "MINUTES", duration_value: 10 };

  it("is the config registered for BOBS27_V3", () => {
    expect(RULESET_CONFIGS.BOBS27_V3).toBe(Bobs27V3Config);
  });

  it.each([3, 30])("accepts a clock of %i minutes", (duration_value) => {
    expect(Bobs27V3Config.safeParse({ ...timed, duration_value }).success).toBe(
      true,
    );
  });

  it.each([
    ["2 minutes", { ...timed, duration_value: 2 }],
    ["31 minutes", { ...timed, duration_value: 31 }],
    ["no minutes", { mode: "EASY", duration_type: "MINUTES" }],
    ["rounds", { ...timed, duration_type: "ROUNDS" }],
    ["no mode", { duration_type: "MINUTES", duration_value: 10 }],
  ])("refuses %s", (_name, config) => {
    expect(Bobs27V3Config.safeParse(config).success).toBe(false);
  });

  it("leaves V2 refusing a clock", () => {
    expect(Bobs27V2Config.safeParse(timed).success).toBe(false);
  });
});

describe("KillerConfig", () => {
  it("is KILLER_V1's schema", () => {
    expect(RULESET_CONFIGS.KILLER_V1).toBe(KillerConfig);
  });

  it("parses the seeded preset with no seat numbers yet", () => {
    expect(KillerConfig.parse({ lives: 3 })).toEqual({
      lives: 3,
      seat_numbers: [],
    });
  });

  it("locks three lives and numbers 1–20", () => {
    expect(KillerConfig.safeParse({ lives: 5 }).success).toBe(false);
    expect(
      KillerConfig.safeParse({ lives: 3, seat_numbers: [0, 12] }).success,
    ).toBe(false);
    expect(
      KillerConfig.safeParse({ lives: 3, seat_numbers: [5, 21] }).success,
    ).toBe(false);
    expect(
      KillerConfig.safeParse({ lives: 3, seat_numbers: [5, 12] }).success,
    ).toBe(true);
  });
});

describe("FollowTheLeaderConfig", () => {
  it("is FOLLOW_THE_LEADER_V1's schema", () => {
    expect(RULESET_CONFIGS.FOLLOW_THE_LEADER_V1).toBe(FollowTheLeaderConfig);
  });

  it("parses the seeded preset and defaults three lives", () => {
    expect(FollowTheLeaderConfig.parse({ lives: 3 })).toEqual({ lives: 3 });
    expect(FollowTheLeaderConfig.parse({})).toEqual({ lives: 3 });
  });

  it("locks three lives and no other key", () => {
    expect(FollowTheLeaderConfig.safeParse({ lives: 5 }).success).toBe(false);
    expect(
      FollowTheLeaderConfig.safeParse({ lives: 3, rule: "NUMBER" }).success,
    ).toBe(false);
  });
});

describe("MickeyMouseConfig", () => {
  it("registers MICKEY_MOUSE_V1 on a strict empty config", () => {
    expect(RULESET_CONFIGS.MICKEY_MOUSE_V1).toBe(MickeyMouseConfig);
    expect(MickeyMouseConfig.safeParse({}).success).toBe(true);
    expect(MickeyMouseConfig.safeParse({ mode: "X" }).success).toBe(false);
  });
});

describe("PrisonerConfig", () => {
  it("is PRISONER_V1's schema", () => {
    expect(RULESET_CONFIGS.PRISONER_V1).toBe(PrisonerConfig);
  });

  it("parses the seeded preset and defaults three darts", () => {
    expect(PrisonerConfig.parse({ darts: 3 })).toEqual({ darts: 3 });
    expect(PrisonerConfig.parse({})).toEqual({ darts: 3 });
  });

  it("locks three darts and no other key", () => {
    expect(PrisonerConfig.safeParse({ darts: 4 }).success).toBe(false);
    expect(
      PrisonerConfig.safeParse({ darts: 3, rule: "DOUBLES" }).success,
    ).toBe(false);
  });
});

describe("AceConfig", () => {
  it("bounds the rounds by the exported limits", () => {
    expect([ACE_ROUNDS_MIN, ACE_ROUNDS_MAX]).toEqual([3, 12]);
    for (const [rounds, ok] of [
      [ACE_ROUNDS_MIN - 1, false],
      [ACE_ROUNDS_MIN, true],
      [ACE_ROUNDS_MAX, true],
      [ACE_ROUNDS_MAX + 1, false],
    ] as const) {
      expect(AceConfig.safeParse({ rounds, drawSeed: 1 }).success).toBe(ok);
    }
  });

  it("is ACE_V1's schema: rounds 3-12 and a draw seed", () => {
    expect(RULESET_CONFIGS.ACE_V1).toBe(AceConfig);
    expect(AceConfig.safeParse({ rounds: 8, drawSeed: 1 }).success).toBe(true);
    expect(AceConfig.safeParse({ rounds: 2, drawSeed: 1 }).success).toBe(false);
    expect(AceConfig.safeParse({ rounds: 13, drawSeed: 1 }).success).toBe(
      false,
    );
    expect(AceConfig.safeParse({ rounds: 8 }).success).toBe(false);
    expect(
      AceConfig.safeParse({ rounds: 8, drawSeed: 1, extra: 1 }).success,
    ).toBe(false);
  });
});

describe("FivesConfig", () => {
  it("is FIVES_V1's strict empty schema", () => {
    expect(RULESET_CONFIGS.FIVES_V1).toBe(FivesConfig);
    expect(FivesConfig.safeParse({}).success).toBe(true);
    expect(FivesConfig.safeParse({ target: 61 }).success).toBe(false);
  });
});

describe("Bull500V2Config", () => {
  const untimed = {
    target: 500,
    live_number: 20,
    duration_type: "UNTIMED",
    duration_value: null,
  } as const;

  it("is registered as BULL_500_V2 and keeps V1's locked rules", () => {
    expect(RULESET_CONFIGS.BULL_500_V2).toBe(Bull500V2Config);
    expect(Bull500V2Config.safeParse(untimed).success).toBe(true);
    expect(Bull500V2Config.safeParse({ ...untimed, target: 300 }).success).toBe(
      false,
    );
    expect(Bull500V2Config.safeParse({ ...untimed, extra: 1 }).success).toBe(
      false,
    );
  });

  it("rejects a V1 config, which carries no duration", () => {
    expect(
      Bull500V2Config.safeParse({ target: 500, live_number: 20 }).success,
    ).toBe(false);
  });

  it("toSnapshot camel-cases every key", () => {
    expect(
      toSnapshot("BULL_500_V2", {
        ...untimed,
        duration_type: "MINUTES",
        duration_value: 10,
      }),
    ).toEqual({
      target: 500,
      liveNumber: 20,
      durationType: "MINUTES",
      durationValue: 10,
    });
  });
});

describe("Bull500Config", () => {
  it("is BULL_500_V1's strict locked schema", () => {
    expect(RULESET_CONFIGS.BULL_500_V1).toBe(Bull500Config);
    expect(
      Bull500Config.safeParse({ target: 500, live_number: 20 }).success,
    ).toBe(true);
    expect(Bull500Config.safeParse({}).success).toBe(false);
    expect(
      Bull500Config.safeParse({ target: 300, live_number: 20 }).success,
    ).toBe(false);
    expect(
      Bull500Config.safeParse({ target: 500, live_number: 19 }).success,
    ).toBe(false);
    expect(
      Bull500Config.safeParse({ target: 500, live_number: 20, extra: 1 })
        .success,
    ).toBe(false);
  });
});

describe("GotchaConfig", () => {
  it("is GOTCHA_V1's strict locked schema", () => {
    expect(RULESET_CONFIGS.GOTCHA_V1).toBe(GotchaConfig);
    expect(GotchaConfig.safeParse({ target: 301 }).success).toBe(true);
    expect(GotchaConfig.safeParse({}).success).toBe(false);
    expect(GotchaConfig.safeParse({ target: 501 }).success).toBe(false);
    expect(GotchaConfig.safeParse({ target: 301, extra: 1 }).success).toBe(
      false,
    );
  });
});

describe("OversConfig", () => {
  it("is OVERS_V1's strict locked schema: three lives", () => {
    expect(RULESET_CONFIGS.OVERS_V1).toBe(OversConfig);
    expect(OversConfig.safeParse({ lives: 3 }).success).toBe(true);
    expect(OversConfig.safeParse({}).success).toBe(false);
    expect(OversConfig.safeParse({ lives: 5 }).success).toBe(false);
    expect(OversConfig.safeParse({ lives: 3, extra: 1 }).success).toBe(false);
  });
});

describe("KnockoutConfig", () => {
  it("is KNOCKOUT_V1's strict locked schema: out at three strikes", () => {
    expect(RULESET_CONFIGS.KNOCKOUT_V1).toBe(KnockoutConfig);
    expect(KnockoutConfig.safeParse({ strikes: 3 }).success).toBe(true);
    expect(KnockoutConfig.safeParse({}).success).toBe(false);
    expect(KnockoutConfig.safeParse({ lives: 3 }).success).toBe(false);
    expect(KnockoutConfig.safeParse({ strikes: 3, extra: 1 }).success).toBe(
      false,
    );
  });
});

describe("HighAndLowConfig", () => {
  it("is HIGH_AND_LOW_V1's strict locked schema: three lives", () => {
    expect(RULESET_CONFIGS.HIGH_AND_LOW_V1).toBe(HighAndLowConfig);
    expect(HighAndLowConfig.safeParse({ lives: 3 }).success).toBe(true);
    expect(HighAndLowConfig.safeParse({}).success).toBe(false);
    expect(HighAndLowConfig.safeParse({ lives: 5 }).success).toBe(false);
    expect(HighAndLowConfig.safeParse({ lives: 3, extra: 1 }).success).toBe(
      false,
    );
  });
});

describe("ShootOutConfig", () => {
  it("is SHOOT_OUT_V1's strict locked schema: carries nothing", () => {
    expect(RULESET_CONFIGS.SHOOT_OUT_V1).toBe(ShootOutConfig);
    expect(ShootOutConfig.safeParse({}).success).toBe(true);
    expect(ShootOutConfig.safeParse({ lives: 3 }).success).toBe(false);
  });
});

describe("ScramConfig", () => {
  it("is SCRAM_V1's strict locked schema: carries nothing", () => {
    expect(RULESET_CONFIGS.SCRAM_V1).toBe(ScramConfig);
    expect(ScramConfig.safeParse({}).success).toBe(true);
    expect(ScramConfig.safeParse({ lives: 3 }).success).toBe(false);
  });
});

describe("SteeplechaseConfig", () => {
  it("is STEEPLECHASE_V1's strict locked schema: carries nothing", () => {
    expect(RULESET_CONFIGS.STEEPLECHASE_V1).toBe(SteeplechaseConfig);
    expect(SteeplechaseConfig.safeParse({}).success).toBe(true);
    expect(SteeplechaseConfig.safeParse({ lives: 3 }).success).toBe(false);
  });
});

describe("MulliganConfig", () => {
  const numbers = [17, 14, 20, 9, 11, 3];

  it("is MULLIGAN_V1's strict schema: six different numbers from 1–20", () => {
    expect(RULESET_CONFIGS.MULLIGAN_V1).toBe(MulliganConfig);
    expect(MulliganConfig.safeParse({ numbers }).success).toBe(true);
    expect(MulliganConfig.safeParse({}).success).toBe(false);
    expect(MulliganConfig.safeParse({ numbers, lives: 3 }).success).toBe(false);
  });

  it("refuses a list that is not six, repeats a number or leaves 1–20", () => {
    expect(
      MulliganConfig.safeParse({ numbers: numbers.slice(0, 5) }).success,
    ).toBe(false);
    expect(
      MulliganConfig.safeParse({ numbers: [17, 17, 20, 9, 11, 3] }).success,
    ).toBe(false);
    expect(
      MulliganConfig.safeParse({ numbers: [25, 14, 20, 9, 11, 3] }).success,
    ).toBe(false);
    expect(
      MulliganConfig.safeParse({ numbers: [0, 14, 20, 9, 11, 3] }).success,
    ).toBe(false);
  });
});

describe("BingoDartsConfig", () => {
  const cards = [
    [17, 14, 20, 9, 11],
    [3, 6, 12, 1, 19],
  ];

  it("is BINGO_DARTS_V1's strict schema: two to four cards of five numbers", () => {
    expect(RULESET_CONFIGS.BINGO_DARTS_V1).toBe(BingoDartsConfig);
    expect(BingoDartsConfig.safeParse({ cards }).success).toBe(true);
    expect(BingoDartsConfig.safeParse({}).success).toBe(false);
    expect(BingoDartsConfig.safeParse({ cards, lives: 3 }).success).toBe(false);
    expect(BingoDartsConfig.safeParse({ cards: [cards[0]] }).success).toBe(
      false,
    );
  });

  it("refuses a card that is not five, leaves 1–20 or repeats a number", () => {
    const withFirst = (card: number[]) => ({ cards: [card, cards[1]] });
    expect(BingoDartsConfig.safeParse(withFirst([17, 14, 20, 9])).success).toBe(
      false,
    );
    expect(
      BingoDartsConfig.safeParse(withFirst([25, 14, 20, 9, 11])).success,
    ).toBe(false);
    expect(
      BingoDartsConfig.safeParse(withFirst([17, 17, 20, 9, 11])).success,
    ).toBe(false);
    expect(
      BingoDartsConfig.safeParse(withFirst([17, 14, 20, 9, 3])).success,
    ).toBe(false);
  });
});

describe("ShoveHapennyConfig", () => {
  it("is SHOVE_HAPENNY_V1's strict locked schema: carries nothing", () => {
    expect(RULESET_CONFIGS.SHOVE_HAPENNY_V1).toBe(ShoveHapennyConfig);
    expect(ShoveHapennyConfig.safeParse({}).success).toBe(true);
    expect(ShoveHapennyConfig.safeParse({ beds: 15 }).success).toBe(false);
  });
});

describe("NoughtsAndCrossesConfig", () => {
  it("is NOUGHTS_AND_CROSSES_V1's strict locked schema: carries nothing", () => {
    expect(RULESET_CONFIGS.NOUGHTS_AND_CROSSES_V1).toBe(
      NoughtsAndCrossesConfig,
    );
    expect(NoughtsAndCrossesConfig.safeParse({}).success).toBe(true);
    expect(NoughtsAndCrossesConfig.safeParse({ beds: 15 }).success).toBe(false);
  });
});

describe("BowlsDartsConfig", () => {
  it("is BOWLS_DARTS_V1's strict schema: a whole target score from 1 to 99", () => {
    expect(RULESET_CONFIGS.BOWLS_DARTS_V1).toBe(BowlsDartsConfig);
    expect(BowlsDartsConfig.safeParse({ target: 21 }).success).toBe(true);
    expect(BowlsDartsConfig.safeParse({ target: 1 }).success).toBe(true);
    expect(BowlsDartsConfig.safeParse({ target: 99 }).success).toBe(true);
    expect(BowlsDartsConfig.safeParse({ target: 0 }).success).toBe(false);
    expect(BowlsDartsConfig.safeParse({ target: 100 }).success).toBe(false);
    expect(BowlsDartsConfig.safeParse({ target: 2.5 }).success).toBe(false);
    expect(BowlsDartsConfig.safeParse({}).success).toBe(false);
    expect(BowlsDartsConfig.safeParse({ target: 21, ends: 10 }).success).toBe(
      false,
    );
  });
});

describe("LawnDartsConfig", () => {
  it("is LAWN_DARTS_V1's strict empty schema: nothing to set", () => {
    expect(RULESET_CONFIGS.LAWN_DARTS_V1).toBe(LawnDartsConfig);
    expect(LawnDartsConfig.safeParse({}).success).toBe(true);
    expect(LawnDartsConfig.safeParse({ target: 21 }).success).toBe(false);
  });
});

describe("SnookerDartsConfig", () => {
  it("is SNOOKER_DARTS_V1's strict empty schema: nothing to set", () => {
    expect(RULESET_CONFIGS.SNOOKER_DARTS_V1).toBe(SnookerDartsConfig);
    expect(SnookerDartsConfig.safeParse({}).success).toBe(true);
    expect(SnookerDartsConfig.safeParse({ target: 21 }).success).toBe(false);
  });
});

describe("BattleshipDartsConfig", () => {
  it("is BATTLESHIP_DARTS_V1's strict empty schema: nothing to set", () => {
    expect(RULESET_CONFIGS.BATTLESHIP_DARTS_V1).toBe(BattleshipDartsConfig);
    expect(BattleshipDartsConfig.safeParse({}).success).toBe(true);
    expect(BattleshipDartsConfig.safeParse({ target: 21 }).success).toBe(false);
  });
});

describe("NeighboursConfig", () => {
  it("is NEIGHBOURS_V1's strict empty schema: nothing to set", () => {
    expect(RULESET_CONFIGS.NEIGHBOURS_V1).toBe(NeighboursConfig);
    expect(NeighboursConfig.safeParse({}).success).toBe(true);
    expect(NeighboursConfig.safeParse({ target: 21 }).success).toBe(false);
  });
});

describe("TennisDartsConfig", () => {
  it("is TENNIS_DARTS_V1's strict schema: best of 1, 3 or 5 sets", () => {
    expect(RULESET_CONFIGS.TENNIS_DARTS_V1).toBe(TennisDartsConfig);
    expect(TennisDartsConfig.safeParse({ sets: 3 }).success).toBe(true);
    expect(TennisDartsConfig.safeParse({ sets: 2 }).success).toBe(false);
    expect(TennisDartsConfig.safeParse({ sets: 1, games: 6 }).success).toBe(
      false,
    );
  });
});

describe("AcesConfig", () => {
  it("is ACES_V1's strict schema: best of 1, 3 or 5 sets", () => {
    expect(RULESET_CONFIGS.ACES_V1).toBe(AcesConfig);
    expect(AcesConfig.safeParse({ sets: 3 }).success).toBe(true);
    expect(AcesConfig.safeParse({ sets: 2 }).success).toBe(false);
    expect(AcesConfig.safeParse({ sets: 1, games: 6 }).success).toBe(false);
  });
});

describe("BlackjackDartsConfig", () => {
  it("is BLACKJACK_DARTS_V1's strict locked schema: carries nothing", () => {
    expect(RULESET_CONFIGS.BLACKJACK_DARTS_V1).toBe(BlackjackDartsConfig);
    expect(BlackjackDartsConfig.safeParse({}).success).toBe(true);
    expect(BlackjackDartsConfig.safeParse({ target: 21 }).success).toBe(false);
  });
});

describe("PokerDartsConfig", () => {
  it("is POKER_DARTS_V1's strict schema: a whole round count, 1–20", () => {
    expect(RULESET_CONFIGS.POKER_DARTS_V1).toBe(PokerDartsConfig);
    expect(PokerDartsConfig.safeParse({ rounds: 5 }).success).toBe(true);
    expect(PokerDartsConfig.safeParse({}).success).toBe(false);
    expect(PokerDartsConfig.safeParse({ rounds: 21 }).success).toBe(false);
    expect(PokerDartsConfig.safeParse({ rounds: 5, chips: 20 }).success).toBe(
      false,
    );
  });
});

describe("Indy500Config", () => {
  it("is INDY_500_V1's strict locked schema", () => {
    expect(RULESET_CONFIGS.INDY_500_V1).toBe(Indy500Config);
    const locked = { target: 500, pit_interval: 100 };
    expect(Indy500Config.safeParse(locked).success).toBe(true);
    expect(Indy500Config.safeParse({}).success).toBe(false);
    expect(
      Indy500Config.safeParse({ ...locked, pit_interval: 50 }).success,
    ).toBe(false);
    expect(Indy500Config.safeParse({ ...locked, extra: 1 }).success).toBe(
      false,
    );
  });
});

describe("CastleConfig", () => {
  it("is CASTLE_V1's strict schema: 15 bricks locked, seat numbers 1–20", () => {
    expect(RULESET_CONFIGS.CASTLE_V1).toBe(CastleConfig);
    expect(CastleConfig.parse({})).toEqual({ bricks: 15, seat_numbers: [] });
    expect(
      CastleConfig.safeParse({ bricks: 15, seat_numbers: [20, 19] }).success,
    ).toBe(true);
    expect(CastleConfig.safeParse({ bricks: 10 }).success).toBe(false);
    expect(CastleConfig.safeParse({ seat_numbers: [21] }).success).toBe(false);
    expect(CastleConfig.safeParse({ extra: 1 }).success).toBe(false);
  });
});

describe("EnglishCricketConfig", () => {
  it("is ENGLISH_CRICKET_V1's strict locked schema", () => {
    expect(RULESET_CONFIGS.ENGLISH_CRICKET_V1).toBe(EnglishCricketConfig);
    const locked = { wickets: 10, run_threshold: 40 };
    expect(EnglishCricketConfig.safeParse(locked).success).toBe(true);
    expect(EnglishCricketConfig.safeParse({}).success).toBe(false);
    expect(
      EnglishCricketConfig.safeParse({ ...locked, run_threshold: 30 }).success,
    ).toBe(false);
  });
});

describe("HareAndHoundsConfig", () => {
  it("is HARE_AND_HOUNDS_V1's strict locked schema", () => {
    expect(RULESET_CONFIGS.HARE_AND_HOUNDS_V1).toBe(HareAndHoundsConfig);
    const locked = { hare_start: 20, hound_start: 5 };
    expect(HareAndHoundsConfig.safeParse(locked).success).toBe(true);
    expect(HareAndHoundsConfig.safeParse({}).success).toBe(false);
    expect(
      HareAndHoundsConfig.safeParse({ ...locked, hound_start: 9 }).success,
    ).toBe(false);
  });
});

describe("FootballDartsConfig", () => {
  it("is FOOTBALL_DARTS_V1's strict locked schema", () => {
    expect(RULESET_CONFIGS.FOOTBALL_DARTS_V1).toBe(FootballDartsConfig);
    const locked = { goals_to_win: 10 };
    expect(FootballDartsConfig.safeParse(locked).success).toBe(true);
    expect(FootballDartsConfig.safeParse({}).success).toBe(false);
    expect(
      FootballDartsConfig.safeParse({ ...locked, goals_to_win: 5 }).success,
    ).toBe(false);
  });
});

describe("WarfareConfig", () => {
  it("is WARFARE_V1's strict locked schema", () => {
    expect(RULESET_CONFIGS.WARFARE_V1).toBe(WarfareConfig);
    const locked = { soldiers: 10, player_army: "TOP" };
    expect(WarfareConfig.safeParse(locked).success).toBe(true);
    expect(WarfareConfig.safeParse({}).success).toBe(false);
    expect(
      WarfareConfig.safeParse({ ...locked, player_army: "LEFT" }).success,
    ).toBe(false);
  });
});

describe("GoldHuntConfig", () => {
  it("is GOLD_HUNT_V1's strict schema: 5–20 rounds, target and gold locked", () => {
    expect(RULESET_CONFIGS.GOLD_HUNT_V1).toBe(GoldHuntConfig);
    const preset = { rounds: 10, target: 181, gold_per_hit: 3 };
    expect(GoldHuntConfig.safeParse(preset).success).toBe(true);
    expect(GoldHuntConfig.safeParse({ ...preset, rounds: 5 }).success).toBe(
      true,
    );
    expect(GoldHuntConfig.safeParse({ ...preset, rounds: 4 }).success).toBe(
      false,
    );
    expect(GoldHuntConfig.safeParse({ ...preset, rounds: 21 }).success).toBe(
      false,
    );
    expect(GoldHuntConfig.safeParse({ ...preset, target: 180 }).success).toBe(
      false,
    );
    expect(GoldHuntConfig.safeParse({}).success).toBe(false);
  });
});

describe("GolfDartsConfig", () => {
  it("is GOLF_DARTS_V1's strict locked schema: nine holes", () => {
    expect(RULESET_CONFIGS.GOLF_DARTS_V1).toBe(GolfDartsConfig);
    expect(GolfDartsConfig.safeParse({ holes: 9 }).success).toBe(true);
    expect(GolfDartsConfig.safeParse({ holes: 18 }).success).toBe(false);
    expect(GolfDartsConfig.safeParse({}).success).toBe(false);
  });
});

describe("BowlingDartsConfig", () => {
  it("is BOWLING_DARTS_V1's strict schema: an alley number 1-20", () => {
    expect(RULESET_CONFIGS.BOWLING_DARTS_V1).toBe(BowlingDartsConfig);
    expect(BowlingDartsConfig.safeParse({ alley_number: 1 }).success).toBe(
      true,
    );
    expect(BowlingDartsConfig.safeParse({ alley_number: 20 }).success).toBe(
      true,
    );
    expect(BowlingDartsConfig.safeParse({ alley_number: 21 }).success).toBe(
      false,
    );
    expect(BowlingDartsConfig.safeParse({ alley_number: 7.5 }).success).toBe(
      false,
    );
    expect(BowlingDartsConfig.safeParse({}).success).toBe(false);
  });
});

describe("DolfConfig", () => {
  it("is DOLF_V1's strict schema: twenty holes, locked", () => {
    expect(RULESET_CONFIGS.DOLF_V1).toBe(DolfConfig);
    expect(DolfConfig.safeParse({ holes: 20 }).success).toBe(true);
    expect(DolfConfig.safeParse({ holes: 9 }).success).toBe(false);
    expect(DolfConfig.safeParse({}).success).toBe(false);
    expect(DolfConfig.safeParse({ holes: 20, par: 0 }).success).toBe(false);
  });
});

describe("AroundTheClockV5Config", () => {
  const base = {
    variant: "CLOCK",
    path_direction: "LOW_TO_HIGH",
    odds_first: false,
    segment_rule: "ANY",
    difficulty: "EASY",
    on_fail: "STEP_BACK",
    lives: null,
    duration_type: "UNTIMED",
    duration_value: null,
    bed_rule: null,
    course: null,
  };
  const bed = { ...base, variant: "THREE_IN_A_BED", bed_rule: "WEDGE" };
  const course = (length: number) =>
    Array.from({ length }, (_, index) => ({ number: index + 1, hits: 1 }));
  const rally = { ...base, variant: "CAR_RALLY", course: course(5) };
  const timed = { duration_type: "MINUTES", duration_value: 10 };
  const accepts = (config: unknown) =>
    AroundTheClockV5Config.safeParse(config).success;

  it.each([
    ["the defaults", base],
    [
      "clockwise trebles",
      { ...base, path_direction: "CLOCKWISE", segment_rule: "TREBLES" },
    ],
    ["doubles, timed", { ...base, ...timed, segment_rule: "DOUBLES" }],
    ["lives on Easy", { ...base, lives: 3 }],
    ["game over on Pro", { ...base, difficulty: "PRO", on_fail: "GAME_OVER" }],
    ["a wedge bed", bed],
    ["a strict bed", { ...bed, bed_rule: "STRICT" }],
    ["the dragon", { ...base, variant: "CHASE_THE_DRAGON" }],
    ["a 5-segment course", rally],
    [
      "a 20-segment course with a two-hit bull",
      { ...rally, course: [...course(19), { number: 25, hits: 2 }] },
    ],
  ])("accepts %s", (_, config) => {
    expect(accepts(config)).toBe(true);
  });

  it.each([
    [
      "odds first round the board",
      { ...base, path_direction: "CLOCKWISE", odds_first: true },
    ],
    ["game over on Easy", { ...base, on_fail: "GAME_OVER" }],
    [
      "game over on a timer",
      { ...base, ...timed, difficulty: "PRO", on_fail: "GAME_OVER" },
    ],
    ["lives above Easy", { ...base, lives: 3, difficulty: "HARD" }],
    ["lives on a timer", { ...base, ...timed, lives: 3 }],
    ["any other number of lives", { ...base, lives: 5 }],
    ["a bed without its rule", { ...bed, bed_rule: null }],
    ["a bed rule on the clock", { ...base, bed_rule: "WEDGE" }],
    ["a timed bed", { ...bed, ...timed }],
    [
      "a doubles dragon",
      { ...base, variant: "CHASE_THE_DRAGON", segment_rule: "DOUBLES" },
    ],
    ["a rally without a course", { ...rally, course: null }],
    ["a course on the clock", { ...base, course: course(5) }],
    ["a 4-segment course", { ...rally, course: course(4) }],
    [
      "a 21-segment course",
      { ...rally, course: [...course(20), { number: 1, hits: 1 }] },
    ],
    [
      "a segment on 21",
      { ...rally, course: [...course(4), { number: 21, hits: 1 }] },
    ],
    [
      "a three-hit obstacle",
      { ...rally, course: [...course(4), { number: 1, hits: 3 }] },
    ],
    ["an unknown key", { ...base, extra: 1 }],
  ])("refuses %s", (_, config) => {
    expect(accepts(config)).toBe(false);
  });

  it("is registered, and its snapshot camel-cases every key", () => {
    expect(RULESET_CONFIGS.AROUND_THE_CLOCK_V5).toBe(AroundTheClockV5Config);
    expect(
      toSnapshot("AROUND_THE_CLOCK_V5", rally as AroundTheClockV5ConfigData),
    ).toEqual({
      variant: "CAR_RALLY",
      pathDirection: "LOW_TO_HIGH",
      oddsFirst: false,
      segmentRule: "ANY",
      difficulty: "EASY",
      onFail: "STEP_BACK",
      lives: null,
      durationType: "UNTIMED",
      durationValue: null,
      bedRule: null,
      course: course(5),
    });
  });
});

describe("501_V3 start score", () => {
  const config = {
    starting_score: 3,
    check_in: "STRAIGHT_IN",
    check_out: "DOUBLE_OUT",
    max_darts_per_turn: 3,
    max_visit_score: 180,
    duration_type: "MATCH",
    duration_value: null,
    legs: { mode: "FIRST_TO", count: 1 },
    sets: null,
    win_by_two: null,
  };

  it("refuses only the in rules that make a start of 3 unwinnable", () => {
    const schema = RULESET_CONFIGS["501_V3"];
    expect(schema.safeParse(config).success).toBe(true);
    const refused = schema.safeParse({ ...config, check_in: "DOUBLE_IN" });
    expect(refused.error?.issues.map((issue) => issue.path)).toEqual([
      ["starting_score"],
    ]);
  });
});

describe("DoublesTrainingV2Config", () => {
  const order = {
    order_mode: "LOW_TO_HIGH",
    target_order: [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25,
    ],
  };

  it("is the config registered for DOUBLES_TRAINING_V2", () => {
    expect(RULESET_CONFIGS.DOUBLES_TRAINING_V2).toBe(DoublesTrainingV2Config);
  });

  it.each(["HARD", "CHALLENGE"])("accepts %s", (mode) => {
    expect(DoublesTrainingV2Config.safeParse({ ...order, mode }).success).toBe(
      true,
    );
  });

  it.each(["EASY", undefined])("refuses mode %s", (mode) => {
    expect(DoublesTrainingV2Config.safeParse({ ...order, mode }).success).toBe(
      false,
    );
  });

  it("refuses a target order that repeats a target", () => {
    expect(
      DoublesTrainingV2Config.safeParse({
        ...order,
        mode: "HARD",
        target_order: [1, ...order.target_order.slice(1, -1), 1],
      }).success,
    ).toBe(false);
  });

  it("leaves V1 refusing Hard and Challenge", () => {
    for (const mode of ["HARD", "CHALLENGE"])
      expect(DoublesTrainingConfig.safeParse({ ...order, mode }).success).toBe(
        false,
      );
  });
});

describe("DoublesTrainingV3Config", () => {
  const timed = {
    mode: "HARD",
    order_mode: "LOW_TO_HIGH",
    target_order: [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25,
    ],
    duration_type: "MINUTES",
    duration_value: 10,
  };
  const accepts = (config: Record<string, unknown>) =>
    DoublesTrainingV3Config.safeParse(config).success;

  it("is the config registered for DOUBLES_TRAINING_V3", () => {
    expect(RULESET_CONFIGS.DOUBLES_TRAINING_V3).toBe(DoublesTrainingV3Config);
  });

  it("accepts Easy and Hard from 3 to 30 whole minutes", () => {
    expect(accepts({ ...timed, mode: "EASY", duration_value: 3 })).toBe(true);
    expect(accepts({ ...timed, duration_value: 30 })).toBe(true);
  });

  it.each([
    { mode: "CHALLENGE" },
    { duration_type: "UNTIMED" },
    { duration_value: 2 },
    { duration_value: 31 },
    { duration_value: 5.5 },
    { duration_value: null },
  ])("refuses %o", (change) => {
    expect(accepts({ ...timed, ...change })).toBe(false);
  });
});

describe("the settings of the games", () => {
  it.each([
    ["ACE_V2", ACE_DEFAULTS, { drawSeed: 1 }],
    ["BLACKJACK_DARTS_V2", BLACKJACK_DARTS_DEFAULTS, {}],
    [
      "BULL_500_V3",
      BULL_500_DEFAULTS,
      { durationType: "UNTIMED", durationValue: null },
    ],
    ["FIVES_V2", FIVES_DEFAULTS, {}],
    ["GOLD_HUNT_V2", GOLD_HUNT_DEFAULTS, { target: 181, goldPerHit: 3 }],
    ["GOTCHA_V2", GOTCHA_DEFAULTS, {}],
    ["INDY_500_V2", INDY_500_DEFAULTS, {}],
    ["NEIGHBOURS_V2", NEIGHBOURS_DEFAULTS, {}],
    [
      "BINGO_DARTS_V2",
      BINGO_DARTS_DEFAULTS,
      {
        cards: [
          [12, 3, 19, 7, 20, 1],
          [2, 4, 5, 6, 8, 9],
        ],
      },
    ],
    ["BATTLESHIP_DARTS_V2", BATTLESHIP_DARTS_DEFAULTS, {}],
    ["CASTLE_V2", CASTLE_DEFAULTS, { seat_numbers: [20, 19] }],
    ["MULLIGAN_V2", MULLIGAN_DEFAULTS, { numbers: [20, 19, 18, 17, 16, 15] }],
    ["NOUGHTS_AND_CROSSES_V2", NOUGHTS_AND_CROSSES_DEFAULTS, {}],
    ["PRISONER_V2", PRISONER_DEFAULTS, { darts: 3 }],
    ["SCRAM_V2", SCRAM_DEFAULTS, {}],
    ["SHOOT_OUT_V2", SHOOT_OUT_DEFAULTS, {}],
    ["SHOVE_HAPENNY_V2", SHOVE_HAPENNY_DEFAULTS, {}],
    ["WARFARE_V2", WARFARE_DEFAULTS, { player_army: "TOP" }],
    ["FOLLOW_THE_LEADER_V2", FOLLOW_THE_LEADER_DEFAULTS, { lives: 3 }],
    ["HIGH_AND_LOW_V2", HIGH_AND_LOW_DEFAULTS, { lives: 3 }],
    ["KNOCKOUT_V2", KNOCKOUT_DEFAULTS, { strikes: 3 }],
    ["OVERS_V2", OVERS_DEFAULTS, { lives: 3 }],
    ["STEEPLECHASE_V2", STEEPLECHASE_DEFAULTS, {}],
    ["ENGLISH_CRICKET_V2", ENGLISH_CRICKET_DEFAULTS, {}],
    ["HARE_AND_HOUNDS_V2", HARE_AND_HOUNDS_DEFAULTS, { hare_start: 20 }],
    ["GOLF_DARTS_V2", GOLF_DARTS_DEFAULTS, {}],
    ["DOLF_V2", DOLF_DEFAULTS, {}],
    ["FOOTBALL_DARTS_V2", FOOTBALL_DARTS_DEFAULTS, {}],
    ["TENNIS_DARTS_V2", TENNIS_DARTS_DEFAULTS, { sets: 1 }],
    ["BOWLS_DARTS_V2", BOWLS_DARTS_DEFAULTS, {}],
    ["LAWN_DARTS_V2", LAWN_DARTS_DEFAULTS, {}],
    ["SNOOKER_DARTS_V2", SNOOKER_DARTS_DEFAULTS, {}],
  ] as const)("%s takes its setup's defaults", (key, defaults, preset) => {
    const wire = toWireConfig(key, { ...preset, ...defaults } as never);
    expect(RULESET_CONFIGS[key].safeParse(wire).success).toBe(true);
    expect(RULESET_CONFIGS[key].safeParse({}).success).toBe(false);
  });
});

describe("the cards of BINGO_DARTS_V2", () => {
  const parse = (cards: number[][]) =>
    RULESET_CONFIGS.BINGO_DARTS_V2.safeParse({ cards, order: "ANY" }).success;
  const card = [1, 2, 3, 4, 5];

  it("takes different cards and the same card for all", () => {
    expect(parse([card, [6, 7, 8, 9, 10]])).toBe(true);
    expect(parse([card, card, card])).toBe(true);
  });

  it.each([
    [
      "a number twice on a card",
      [
        [1, 1, 3, 4, 5],
        [6, 7, 8, 9, 10],
      ],
    ],
    ["cards of different sizes", [card, [6, 7, 8, 9, 10, 11]]],
    ["cards that overlap", [card, [5, 6, 7, 8, 9]]],
    [
      "a card of four",
      [
        [1, 2, 3, 4],
        [6, 7, 8, 9],
      ],
    ],
  ])("refuses %s", (_name, cards) => {
    expect(parse(cards)).toBe(false);
  });
});
