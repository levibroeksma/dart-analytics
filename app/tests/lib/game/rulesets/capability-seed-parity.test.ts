import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { RULESET_CAPABILITIES } from "@lib/game/rulesets/capabilities";

const seedsDir = fileURLToPath(
  new URL("../../../../../database/seeds", import.meta.url),
);

const verificationPath = fileURLToPath(
  new URL(
    "../../../../../database/verification/0007_capability_seed_checks.sql",
    import.meta.url,
  ),
);

const TRIPLE = /\('([A-Z0-9_]+)',\s*'([A-Z_]+)',\s*'([A-Z_]+)'\)/g;
const CAPABILITY_INSERT =
  /INSERT INTO\s+ruleset_version_capabilities\b[^;]*;/gi;

const withoutComments = (sql: string): string =>
  sql.replace(/\/\*[\s\S]*?\*\//g, "").replace(/--[^\n]*/g, "");

function triplesIn(sql: string): string[] {
  return [...sql.matchAll(TRIPLE)].map((m) => `${m[1]}|${m[2]}|${m[3]}`);
}

/** Every capability row in one seed; other inserts in the file do not count. */
function capabilityTriplesIn(sql: string): string[] {
  return (withoutComments(sql).match(CAPABILITY_INSERT) ?? []).flatMap(
    triplesIn,
  );
}

/**
 * The rows of all seeds together. A triple declared in two seeds stays in the
 * list twice, so it fails: `ON CONFLICT DO NOTHING` would hide it at run time.
 */
function seededTriples(): string[] {
  return readdirSync(seedsDir)
    .filter((name) => name.endsWith(".sql"))
    .flatMap((name) =>
      capabilityTriplesIn(readFileSync(`${seedsDir}/${name}`, "utf8")),
    )
    .sort();
}

function declaredTriples(): string[] {
  const triples: string[] = [];
  for (const [rulesetKey, pairs] of Object.entries(RULESET_CAPABILITIES)) {
    for (const pair of pairs) {
      triples.push(`${rulesetKey}|${pair.captureModeKey}|${pair.inputModeKey}`);
    }
  }
  return triples.sort();
}

describe("capability constant and seeds agree", () => {
  it("finds triples in the seeds at all", () => {
    expect(seededTriples().length).toBeGreaterThan(0);
  });

  it("declares exactly the same triples on both sides", () => {
    expect(seededTriples()).toEqual(declaredTriples());
  });
});

describe("capabilityTriplesIn", () => {
  const block = (triple: string) => `INSERT INTO ruleset_version_capabilities (
    ruleset_version_id, capture_mode_id, input_mode_id, created_at)
SELECT rv.id, cm.id, im.id, now()
FROM (VALUES ${triple}) AS declared(ruleset_key, capture_key, input_key)
ON CONFLICT DO NOTHING;`;

  it("reads a capability insert that follows other inserts", () => {
    const sql = `INSERT INTO tags VALUES ('A_V1', 'B', 'C');\n${block("('X_V1', 'ANALYTICS', 'VISUAL_BOARD')")}`;
    expect(capabilityTriplesIn(sql)).toEqual(["X_V1|ANALYTICS|VISUAL_BOARD"]);
  });

  it("ignores a row that is commented out", () => {
    const sql = block(
      "('X_V1', 'ANALYTICS', 'VISUAL_BOARD')\n-- ,('Y_V1', 'ANALYTICS', 'VISUAL_BOARD')\n",
    );
    expect(capabilityTriplesIn(sql)).toEqual(["X_V1|ANALYTICS|VISUAL_BOARD"]);
  });
});

/**
 * The script once held two hand-kept copies of the list and a hand-kept total.
 * Both copies fell six triples behind `capabilities.ts` (issue #304), and every
 * ruleset pull request edited all three. The runner now passes the list in;
 * `capability-verification.itest.ts` runs the result on Postgres.
 */
describe("capability verification script", () => {
  const sql = withoutComments(readFileSync(verificationPath, "utf8"));

  it("holds no copy of the declared triples or their count", () => {
    expect(triplesIn(sql)).toEqual([]);
    expect(sql).not.toMatch(/INSERT INTO expected_triples\s+VALUES/);
    expect(sql).not.toMatch(/count\(\*\) = [1-9]\d*/);
  });

  it("drives both parity directions from the list the runner passes in", () => {
    expect(sql).toContain("current_setting('verify.ruleset_capabilities')");
    expect(sql.match(/FROM declared_capabilities declared\b/g)).toHaveLength(2);
    expect(
      sql.match(
        /WHEN count\(\*\) = \(SELECT n FROM expected_triples\) THEN 'PASS'/g,
      ),
    ).toHaveLength(2);
  });
});
