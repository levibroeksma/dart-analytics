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
      "../../../../database/seeds/20261224182554_thirty_minute_session_routine.sql",
      import.meta.url,
    ),
  ),
  "utf8",
);

const configs = [...sql.matchAll(/'(\{[^']*\})'::jsonb/g)].map(
  (match) => JSON.parse(match[1]) as Record<string, unknown>,
);

describe("the Thirty-Minute Session seed", () => {
  it.each([
    ["BOBS27_V3", 0, 10],
    ["501_V3", 1, 5],
  ])(
    "%s's template starts as a routine step once the step's minutes are applied",
    (key, index, minutes) => {
      const config = { ...configs[index] };
      ROUTINE_GAME_STEPS[key].applyStepDuration(config, minutes);
      expect(config.duration_value).toBe(minutes);
      expect(
        getRulesetValidator(key)!.validateConfig({
          config,
          captureModeKey: ROUTINE_CAPTURE_MODE_KEY,
          inputModeKey: ROUTINE_INPUT_MODE_KEY,
        }).valid,
      ).toBe(true);
    },
  );
});
