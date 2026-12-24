import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  ROUTINE_CAPTURE_MODE_KEY,
  ROUTINE_GAME_STEPS,
  ROUTINE_INPUT_MODE_KEY,
} from "@services/routines/game-step";
import { getRulesetValidator } from "@services/rulesets/registry";

const seedPath = fileURLToPath(
  new URL(
    "../../../../database/seeds/20261224183646_shanghai_v4_ruleset.sql",
    import.meta.url,
  ),
);

/** Every `default_configuration` JSON literal the Shanghai V4 seed inserts. */
function seededConfigs(): Record<string, unknown>[] {
  const sql = readFileSync(seedPath, "utf8");
  return [...sql.matchAll(/'(\{[^']*\})'::jsonb/g)].map(
    (match) => JSON.parse(match[1]) as Record<string, unknown>,
  );
}

describe("Shanghai V4 routine templates", () => {
  it("seeds the lower and the upper half of the board", () => {
    expect(
      seededConfigs().map((config) => [config.range_start, config.range_end]),
    ).toEqual([
      [1, 10],
      [11, 20],
    ]);
  });

  it("each default is valid as seeded and with the step's minutes applied", () => {
    const hook = ROUTINE_GAME_STEPS.SHANGHAI_V4;
    const validator = getRulesetValidator("SHANGHAI_V4")!;
    const accepts = (config: Record<string, unknown>) =>
      validator.validateConfig({
        config,
        captureModeKey: ROUTINE_CAPTURE_MODE_KEY,
        inputModeKey: ROUTINE_INPUT_MODE_KEY,
      }).valid;
    for (const config of seededConfigs()) {
      expect(accepts(config)).toBe(true);
      hook.applyStepDuration(config, 15);
      expect(accepts(config)).toBe(true);
    }
  });
});
