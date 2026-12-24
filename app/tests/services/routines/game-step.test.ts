import { describe, it, expect } from "vitest";
import {
  GAME_NOT_ROUTINE_ELIGIBLE,
  ROUTINE_GAME_STEPS,
  routineGameStepHook,
} from "@services/routines/game-step";
import { RULESET_CAPABILITIES } from "@lib/game/rulesets/capabilities";
import { getRulesetValidator } from "@services/rulesets/registry";

describe("routine game steps", () => {
  it("collects the timed-mode games", () => {
    expect(Object.keys(ROUTINE_GAME_STEPS)).toEqual(
      expect.arrayContaining(["121_V2", "501_V3", "TUOD_V1"]),
    );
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

  it("applies the step's minutes over whatever duration the config held", () => {
    for (const hook of Object.values(ROUTINE_GAME_STEPS)) {
      const config: Record<string, unknown> = {
        duration_type: "ROUNDS",
        duration_value: 5,
        kept: true,
      };
      hook.applyStepDuration(config, 15);
      expect(config).toEqual({
        duration_type: "MINUTES",
        duration_value: 15,
        kept: true,
      });
    }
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
