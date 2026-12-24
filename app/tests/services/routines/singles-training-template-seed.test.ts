import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  ROUTINE_CAPTURE_MODE_KEY,
  ROUTINE_GAME_STEPS,
  ROUTINE_INPUT_MODE_KEY,
} from "@services/routines/game-step";
import { getRulesetValidator } from "@services/rulesets/registry";

const sql = readFileSync(
  fileURLToPath(
    new URL(
      "../../../../database/seeds/20261224183915_singles_training_v5_ruleset.sql",
      import.meta.url,
    ),
  ),
  "utf8",
);

const seededConfigs = [...sql.matchAll(/'(\{[^']*\})'::jsonb/g)].map(
  (match) => JSON.parse(match[1]!) as Record<string, unknown>,
);

describe("Singles Training V5 routine templates", () => {
  it("seeds the plain, PAW and 180 runs", () => {
    expect(
      seededConfigs.map((config) => [config.target_set, config.scoring_mode]),
    ).toEqual([
      ["NUMBERS_AND_BULL", "STANDARD"],
      ["NUMBERS_ONLY", "STANDARD"],
      ["NUMBERS_ONLY", "ONE_EIGHTY"],
    ]);
  });

  it("each default starts as a routine step once the step's minutes are applied", () => {
    for (const config of seededConfigs) {
      ROUTINE_GAME_STEPS.SINGLES_V5.applyStepDuration(config, 15);
      expect(
        getRulesetValidator("SINGLES_V5")!.validateConfig({
          config,
          captureModeKey: ROUTINE_CAPTURE_MODE_KEY,
          inputModeKey: ROUTINE_INPUT_MODE_KEY,
        }).valid,
      ).toBe(true);
    }
  });
});
