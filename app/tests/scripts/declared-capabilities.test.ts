import { describe, expect, it } from "vitest";
import { RULESET_CAPABILITIES } from "@lib/game/rulesets/capabilities";
import { withDeclaredCapabilities } from "../../scripts/declared-capabilities";

const SCRIPT =
  "BEGIN;\nSELECT current_setting('verify.ruleset_capabilities')::jsonb;\nROLLBACK;\n";

describe("withDeclaredCapabilities", () => {
  it("passes every declared triple in one SET before the script", () => {
    const query = withDeclaredCapabilities(SCRIPT);
    const match = /^SET verify\.ruleset_capabilities = '([^']*)';\n/.exec(
      query,
    );
    expect(match).not.toBeNull();
    expect(query.slice(match![0].length)).toBe(SCRIPT);

    const expected = Object.entries(RULESET_CAPABILITIES).flatMap(
      ([ruleset, pairs]) =>
        pairs.map((p) => [ruleset, p.captureModeKey, p.inputModeKey]),
    );
    expect(expected.length).toBeGreaterThan(0);
    expect(
      JSON.parse(match![1]).map((row: Record<string, string>) => [
        row.ruleset_key,
        row.capture_key,
        row.input_key,
      ]),
    ).toEqual(expected);
  });

  it("leaves a script that does not read the setting unchanged", () => {
    expect(withDeclaredCapabilities("BEGIN;\nROLLBACK;\n")).toBe(
      "BEGIN;\nROLLBACK;\n",
    );
  });
});
