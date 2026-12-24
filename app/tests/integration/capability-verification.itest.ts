import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import postgres from "postgres";
import { describe, expect, it } from "vitest";
import { withDeclaredCapabilities } from "../../scripts/declared-capabilities";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
const url = process.env.DATABASE_URL;

/**
 * Runs verification script 0007 the way `npm run db:verify` does, against the
 * database CI builds from the migration chain and every seed. It proves that
 * the live capability table equals `RULESET_CAPABILITIES`, whichever seed
 * declares a row, and that the script still fails when the two differ.
 */
const script = readFileSync(
  fileURLToPath(
    new URL(
      "../../../database/verification/0007_capability_seed_checks.sql",
      import.meta.url,
    ),
  ),
  "utf8",
);

type Row = { result?: string; check_name?: string; summary?: string };

async function runScript(query: string): Promise<Row[]> {
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  try {
    const results = await sql.unsafe(query).simple();
    return (results as unknown as Row[][]).flat();
  } finally {
    await sql.end();
  }
}

const failures = (rows: Row[]) =>
  rows.filter((row) => row.result === "FAIL").map((row) => row.check_name);

describe("capability verification script", () => {
  it("passes on the seeded database", async () => {
    const rows = await runScript(withDeclaredCapabilities(script));
    expect(failures(rows)).toEqual([]);
    expect(rows.at(-1)?.summary).toMatch(/^ALL \d+ CHECKS PASSED$/);
  });

  it("fails when the table lacks a declared row", async () => {
    const rows = await runScript(
      withDeclaredCapabilities(
        script.replace(
          "BEGIN;",
          `BEGIN;
           DELETE FROM ruleset_version_capabilities c
           USING ruleset_versions rv
           WHERE rv.id = c.ruleset_version_id
             AND rv.implementation_key = 'NEIGHBOURS_V1';`,
        ),
      ),
    );
    expect(failures(rows)).toContain("seed inserted exactly the declared rows");
    expect(failures(rows)).toContain(
      "NEIGHBOURS_V1 / ANALYTICS / VISUAL_BOARD resolves to a seeded row",
    );
  });

  it("fails when the table holds a row the code does not declare", async () => {
    const rows = await runScript(
      withDeclaredCapabilities(
        script.replace(
          "BEGIN;",
          `BEGIN;
           INSERT INTO ruleset_version_capabilities
             (ruleset_version_id, capture_mode_id, input_mode_id, created_at)
           SELECT rv.id, cm.id, im.id, now()
           FROM ruleset_versions rv, capture_modes cm, input_modes im
           WHERE rv.implementation_key = 'BATTLESHIP_DARTS_V1'
             AND cm.implementation_key = 'RECREATIONAL'
             AND im.implementation_key = 'DETAILED_DARTS';`,
        ),
      ),
    );
    expect(failures(rows)).toContain(
      "table holds no capability row outside capabilities.ts",
    );
  });

  it("refuses to run without the declared list", async () => {
    await expect(runScript(script)).rejects.toThrow(
      /verify\.ruleset_capabilities/,
    );
  });
});
