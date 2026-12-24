import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import postgres from "postgres";

const seedsDir = resolve(process.cwd(), "../database/seeds");

/**
 * Every `.sql` file in `database/seeds`, in file name order:
 * the numbered files first, then the timestamp-named ones.
 *
 * This is read from disk rather than hardcoded: the previous hardcoded list
 * silently stopped at `0004`, so seeds `0005` and `0006` were never applied by
 * `npm run db:seed`. A seed nobody
 * runs is indistinguishable from a seed nobody wrote, and the failure surfaces
 * only as a foreign-key violation much later.
 *
 * Seeds are idempotent (`ON CONFLICT DO NOTHING`), so re-running is safe.
 */
function seedFiles(): string[] {
  return readdirSync(seedsDir)
    .filter((name) => name.endsWith(".sql"))
    .sort();
}

/**
 * Files run in filename order, twice.
 *
 * Two numbered seeds refer to rows that a later file creates.
 * `0007_ruleset_version_capabilities.sql` joins its capability rows against
 * `ruleset_versions`, and `0042_catalog_tags.sql` joins its tags against the
 * catalog. On the first pass such a join can match nothing, and the insert is a
 * silent no-op. The second pass runs them once every other file has committed
 * its rows. Both passes are safe: every seed is idempotent.
 *
 * A new ruleset needs no second pass: it declares its capabilities in its own
 * seed, after its own `ruleset_versions` row.
 */
export function buildExecutionPlan(files: string[]): string[] {
  return [...files, ...files];
}

async function run(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required");
  const sql = postgres(url, { max: 1 });

  try {
    const files = seedFiles();
    if (files.length === 0)
      throw new Error(`no seed files found in ${seedsDir}`);

    for (const name of buildExecutionPlan(files)) {
      const query = readFileSync(resolve(seedsDir, name), "utf8");
      await sql.unsafe(query);
      console.log(`applied seed: ${name}`);
    }
  } finally {
    await sql.end();
  }
}

if (!process.env.VITEST) {
  run().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
