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
    "../../../../database/seeds/20261224183516_baseball_v2_ruleset.sql",
    import.meta.url,
  ),
);

it("the seeded Baseball template starts as a routine step once the step's minutes are applied", () => {
  const [, literal] = /'(\{[^']*\})'::jsonb/.exec(
    readFileSync(seedPath, "utf8"),
  )!;
  const config = JSON.parse(literal) as Record<string, unknown>;
  ROUTINE_GAME_STEPS.BASEBALL_V2.applyStepDuration(config, 15);
  expect(
    getRulesetValidator("BASEBALL_V2")!.validateConfig({
      config,
      captureModeKey: ROUTINE_CAPTURE_MODE_KEY,
      inputModeKey: ROUTINE_INPUT_MODE_KEY,
    }).valid,
  ).toBe(true);
});
