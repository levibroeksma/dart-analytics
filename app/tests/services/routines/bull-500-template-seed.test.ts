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
      "../../../../database/seeds/20261224183547_bull_500_v2_routine_step.sql",
      import.meta.url,
    ),
  ),
  "utf8",
);

describe("the Bull 500 routine template seed", () => {
  it("starts as a routine step once the step's minutes are applied", () => {
    const config = JSON.parse(sql.match(/'(\{[^']*\})'::jsonb/)![1]);
    ROUTINE_GAME_STEPS.BULL_500_V2.applyStepDuration(config, 15);
    expect(config.duration_value).toBe(15);
    expect(
      getRulesetValidator("BULL_500_V2")!.validateConfig({
        config,
        captureModeKey: ROUTINE_CAPTURE_MODE_KEY,
        inputModeKey: ROUTINE_INPUT_MODE_KEY,
      }).valid,
    ).toBe(true);
  });

  it("pins the template to the ruleset row the same seed adds", () => {
    const rulesetId = sql.match(
      /INSERT INTO ruleset_versions[\s\S]*?VALUES \(\s*'([0-9a-f-]{36})'/,
    )![1];
    const template = sql.slice(sql.indexOf("INSERT INTO exercise_templates"));
    expect(template).toContain(`'${rulesetId}'`);
  });
});
