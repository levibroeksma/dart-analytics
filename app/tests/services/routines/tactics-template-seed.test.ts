import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import {
  ROUTINE_CAPTURE_MODE_KEY,
  ROUTINE_GAME_STEPS,
  ROUTINE_INPUT_MODE_KEY,
} from "@services/routines/game-step";
import { getRulesetValidator } from "@services/rulesets/registry";

const seedPath = fileURLToPath(
  new URL(
    "../../../../database/seeds/20261224194729_tactics_v3_timed_ruleset.sql",
    import.meta.url,
  ),
);

it("the seeded Tactics step starts once the step's minutes are applied", () => {
  const literal = /'(\{[^']*\})'::jsonb/.exec(readFileSync(seedPath, "utf8"));
  const config = JSON.parse(literal![1]) as Record<string, unknown>;
  expect(config).toEqual({ duration_type: "MINUTES", duration_value: 10 });
  ROUTINE_GAME_STEPS.TACTICS_V3.applyStepDuration(config, 15);
  expect(config.duration_value).toBe(15);
  expect(
    getRulesetValidator("TACTICS_V3")!.validateConfig({
      config,
      captureModeKey: ROUTINE_CAPTURE_MODE_KEY,
      inputModeKey: ROUTINE_INPUT_MODE_KEY,
    }).valid,
  ).toBe(true);
});
