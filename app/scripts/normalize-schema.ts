import { readFileSync, writeFileSync } from "node:fs";
import postgres from "postgres";

const DECLARATION = /^export const (\w+) = /;

/**
 * Orders drizzle-kit introspect output by name.
 *
 * drizzle-kit emits tables, views and import specifiers in the order Postgres
 * returns them from the catalogs, which is physical row order: the same
 * database yields a different file after `VACUUM FULL` (#404). Sorting makes
 * the committed file a pure function of the schema, so a regeneration only
 * differs from it when the schema does.
 */
export function normalizeSchema(source: string): string {
  const lines = source.split("\n");
  const first = lines.findIndex((line) => DECLARATION.test(line));
  if (first === -1) throw new Error("no `export const` declaration found");

  const header = sortImportSpecifiers(lines.slice(0, first).join("\n"));
  const blocks = new Map<string, string[]>();
  let name = "";
  for (const line of lines.slice(first)) {
    const match = DECLARATION.exec(line);
    if (match) {
      name = match[1];
      if (blocks.has(name)) throw new Error(`duplicate declaration: ${name}`);
      blocks.set(name, []);
    }
    blocks.get(name)?.push(line);
  }

  const body = [...blocks.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([, block]) => block.join("\n").trimEnd())
    .join("\n\n");
  return `${header.trimEnd()}\n\n${body}\n`;
}

function sortImportSpecifiers(header: string): string {
  return header.replace(
    /import \{([^}]*)\} from/g,
    (_, specifiers: string) =>
      `import { ${specifiers
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .sort()
        .join(", ")} } from`,
  );
}

/** A view column whose Postgres type is an array. */
type ViewArrayColumn = { view: string; column: string };

/**
 * Adds the `.array()` that drizzle-kit leaves off a view's array column.
 *
 * drizzle-kit keeps the array dimension of a table column but types a view
 * column by its element alone: `picked_numbers smallint[]` in `v_game_replay`
 * comes out as `smallint("picked_numbers")`. Expects the raw introspect output,
 * which holds each column on one line. A column it cannot find throws, so a
 * change in that output fails the refresh instead of committing a wrong type.
 */
export function restoreViewArrays(
  source: string,
  arrays: ViewArrayColumn[],
): string {
  const lines = source.split("\n");
  for (const { view, column } of arrays) {
    const start = lines.findIndex((line) => line.includes(`pgView("${view}",`));
    const length = lines.slice(start).findIndex((line) => /^\}\)/.test(line));
    const offset = lines
      .slice(start, start + length)
      .findIndex(
        (line) =>
          line.includes(`("${column}"`) || line.trim().startsWith(`${column}:`),
      );
    if (start === -1 || length === -1 || offset === -1) {
      throw new Error(`array column not found: ${view}.${column}`);
    }
    const index = start + offset;
    if (lines[index].includes(".array(")) continue;
    if (!/\),\s*$/.test(lines[index])) {
      throw new Error(`array column not on one line: ${view}.${column}`);
    }
    lines[index] = lines[index].replace(/\),\s*$/, ").array(),");
  }
  return lines.join("\n");
}

async function viewArrayColumns(): Promise<ViewArrayColumn[]> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required");
  const sql = postgres(url, { max: 1 });
  try {
    return await sql<ViewArrayColumn[]>`
      SELECT c.table_name AS view, c.column_name AS column
      FROM information_schema.columns c
      JOIN information_schema.views v USING (table_schema, table_name)
      WHERE c.table_schema = 'public'
        AND c.data_type = 'ARRAY'
      ORDER BY 1, 2`;
  } finally {
    await sql.end();
  }
}

async function run(): Promise<void> {
  const file = process.argv[2];
  if (!file) throw new Error("usage: tsx scripts/normalize-schema.ts <file>");
  const source = restoreViewArrays(
    readFileSync(file, "utf8"),
    await viewArrayColumns(),
  );
  writeFileSync(file, normalizeSchema(source));
}

if (!process.env.VITEST) {
  run().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
