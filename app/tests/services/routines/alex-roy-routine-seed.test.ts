import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { EXERCISE_RULESET_CONFIGS } from "@lib/training/exercises/rulesets/types";
import {
  ROUTINE_CAPTURE_MODE_KEY,
  ROUTINE_GAME_STEPS,
  ROUTINE_INPUT_MODE_KEY,
} from "@services/routines/game-step";
import { getRulesetValidator } from "@services/rulesets/registry";

const seedPath = fileURLToPath(
  new URL(
    "../../../../database/seeds/20261224194728_alex_roy_finishing_routine.sql",
    import.meta.url,
  ),
);

/** The three `default_configuration` JSON literals the seed inserts, in order. */
const [doubles, catch40, frustration] = [
  ...readFileSync(seedPath, "utf8").matchAll(/'(\{[^']*\})'::jsonb/g),
].map((match) => JSON.parse(match[1]) as Record<string, unknown>);

describe("Alex Roy's Finishing Routine seed", () => {
  it("starts Doubles Training on Hard once the step's minutes are applied", () => {
    ROUTINE_GAME_STEPS.DOUBLES_TRAINING_V3.applyStepDuration(doubles, 10);
    expect(doubles.mode).toBe("HARD");
    expect(
      getRulesetValidator("DOUBLES_TRAINING_V3")!.validateConfig({
        config: doubles,
        captureModeKey: ROUTINE_CAPTURE_MODE_KEY,
        inputModeKey: ROUTINE_INPUT_MODE_KEY,
      }).valid,
    ).toBe(true);
  });

  it("bars the bullseye from both exercises, which their rulesets accept", () => {
    expect(catch40).toMatchObject({ firstOutshot: 80, bullFinish: false });
    expect(frustration).toEqual({ bullFinish: false });
    expect(
      EXERCISE_RULESET_CONFIGS.CHECKOUT_SEQUENCE_V1.safeParse(catch40).success,
    ).toBe(true);
    expect(
      EXERCISE_RULESET_CONFIGS.SETUP_FINISH_V1.safeParse(frustration).success,
    ).toBe(true);
  });
});
