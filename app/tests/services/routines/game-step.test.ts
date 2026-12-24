import { describe, it, expect } from "vitest";
import {
  GAME_NOT_ROUTINE_ELIGIBLE,
  ROUTINE_GAME_STEPS,
  routineGameStepHook,
} from "@services/routines/game-step";
import { RULESET_CAPABILITIES } from "@lib/game/rulesets/capabilities";
import { getRulesetValidator } from "@services/rulesets/registry";
import {
  AroundTheClockV2Config,
  BaseballV2Config,
  Bull500V2Config,
  ShanghaiV4Config,
  SinglesV5Config,
} from "@lib/types";

describe("routine game steps", () => {
  it("lists exactly the timed-mode games", () => {
    expect(Object.keys(ROUTINE_GAME_STEPS).sort()).toEqual([
      "121_V2",
      "501_V3",
      "AROUND_THE_CLOCK_V2",
      "BASEBALL_V2",
      "BOBS27_V3",
      "BULL_500_V2",
      "DOUBLES_TRAINING_V3",
      "SCORE_TRAINING_V1",
      "SHANGHAI_V4",
      "SINGLES_V5",
      "TUOD_V1",
    ]);
  });

  it("every eligible ruleset declares ANALYTICS + VISUAL_BOARD and has a validator", () => {
    for (const key of Object.keys(ROUTINE_GAME_STEPS)) {
      const pairs =
        RULESET_CAPABILITIES[key as keyof typeof RULESET_CAPABILITIES] ?? [];
      expect(
        pairs.some(
          (p) =>
            p.captureModeKey === "ANALYTICS" &&
            p.inputModeKey === "VISUAL_BOARD",
        ),
      ).toBe(true);
      expect(getRulesetValidator(key)).toBeDefined();
    }
  });

  it("applies the step's minutes to each ruleset's own keys", () => {
    const tuod: Record<string, unknown> = {
      duration_type: "ROUNDS",
      duration_value: 5,
    };
    ROUTINE_GAME_STEPS.TUOD_V1.applyStepDuration(tuod, 15);
    expect(tuod).toEqual({ duration_type: "MINUTES", duration_value: 15 });
    const st: Record<string, unknown> = {};
    ROUTINE_GAME_STEPS.SCORE_TRAINING_V1.applyStepDuration(st, 10);
    expect(st).toEqual({ duration_type: "MINUTES", duration_value: 10 });
    const ott: Record<string, unknown> = { duration_type: "TARGET" };
    ROUTINE_GAME_STEPS["121_V2"].applyStepDuration(ott, 12);
    expect(ott).toEqual({ duration_type: "MINUTES", duration_value: 12 });
    const atc: Record<string, unknown> = {
      path_direction: "LOW_TO_HIGH",
      odds_first: false,
      segment_rule: "ANY",
      difficulty: "EASY",
      duration_type: "UNTIMED",
      duration_value: null,
    };
    ROUTINE_GAME_STEPS.AROUND_THE_CLOCK_V2.applyStepDuration(atc, 8);
    expect(AroundTheClockV2Config.safeParse(atc).success).toBe(true);
    expect(atc).toMatchObject({ duration_type: "MINUTES", duration_value: 8 });
    const bull500: Record<string, unknown> = {
      target: 500,
      live_number: 20,
      duration_type: "UNTIMED",
      duration_value: null,
    };
    ROUTINE_GAME_STEPS.BULL_500_V2.applyStepDuration(bull500, 8);
    expect(Bull500V2Config.safeParse(bull500).success).toBe(true);
    expect(bull500).toMatchObject({
      duration_type: "MINUTES",
      duration_value: 8,
    });
    const singles: Record<string, unknown> = {
      order_mode: "LOW_TO_HIGH",
      target_set: "NUMBERS_ONLY",
      target_order: Array.from({ length: 20 }, (_, i) => i + 1),
      difficulty: "EASY",
      scoring_mode: "STANDARD",
    };
    ROUTINE_GAME_STEPS.SINGLES_V5.applyStepDuration(singles, 12);
    expect(SinglesV5Config.safeParse(singles).success).toBe(true);
    expect(singles).toMatchObject({
      duration_type: "MINUTES",
      duration_value: 12,
    });
    const baseball: Record<string, unknown> = {};
    ROUTINE_GAME_STEPS.BASEBALL_V2.applyStepDuration(baseball, 8);
    expect(BaseballV2Config.safeParse(baseball).success).toBe(true);
    const doubles: Record<string, unknown> = {};
    ROUTINE_GAME_STEPS.DOUBLES_TRAINING_V3.applyStepDuration(doubles, 10);
    expect(doubles).toEqual({ duration_type: "MINUTES", duration_value: 10 });
  });

  it("applies the step's minutes to Shanghai, leaving a config its schema accepts", () => {
    const config: Record<string, unknown> = {
      difficulty: "NORMAL",
      range_start: 1,
      range_end: 10,
      instant_win: false,
      duration_type: "MINUTES",
      duration_value: 10,
    };
    ROUTINE_GAME_STEPS.SHANGHAI_V4.applyStepDuration(config, 8);
    expect(ShanghaiV4Config.safeParse(config).success).toBe(true);
    expect(config).toMatchObject({
      duration_type: "MINUTES",
      duration_value: 8,
    });
  });

  it("bounds come from each game's own duration helper, and agree across every game (the routine builder's GAME-step hint is one literal, '3-30 min', for all of them)", () => {
    for (const hook of Object.values(ROUTINE_GAME_STEPS)) {
      expect(hook.minuteBounds).toEqual({ min: 3, max: 30 });
    }
  });

  it("an unknown or null key is not eligible", () => {
    expect(routineGameStepHook("501_V1")).toBeUndefined();
    expect(routineGameStepHook(null)).toBeUndefined();
  });

  it("names one refusal reason for both callers to report", () => {
    expect(GAME_NOT_ROUTINE_ELIGIBLE).toBe("game not routine-eligible");
  });
});
