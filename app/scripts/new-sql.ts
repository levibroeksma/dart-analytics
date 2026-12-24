import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { generateId } from "../src/lib/id";

/**
 * Creates a migration, seed or verification script with a UTC timestamp name.
 *
 * Sequential numbers made every pair of open pull requests claim the same next
 * number. A timestamp needs no shared counter and sorts after every `NNNN_`
 * name, so the numbered files keep theirs.
 */
export type SqlKind = "migration" | "seed" | "verification";

const DIRECTORY: Record<SqlKind, string> = {
  migration: "migrations",
  seed: "seeds",
  verification: "verification",
};

const TIMESTAMP_NAME =
  /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)_[a-z0-9_]+\.sql$/;

const utcStamp = (date: Date): string =>
  date.toISOString().slice(0, 19).replace(/\D/g, "");

/** The year these names began; an earlier stamp would sort out of order. */
const FIRST_YEAR = 2026;

/** True for `YYYYMMDDHHMMSS_<slug>.sql` with a date and time that exist. */
export function isTimestampName(name: string): boolean {
  const match = TIMESTAMP_NAME.exec(name);
  if (!match) return false;
  const [year, month, day, hour, minute, second] = match.slice(1).map(Number);
  // Date.UTC rolls 30 February over to March, so an impossible date changes.
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  return year >= FIRST_YEAR && utcStamp(date) === name.slice(0, 14);
}

export function sqlFileName(slug: string, now: Date): string {
  if (!/^[a-z0-9_]+$/.test(slug)) {
    throw new Error(`slug "${slug}" must be lowercase snake_case`);
  }
  return `${utcStamp(now)}_${slug}.sql`;
}

/** The comment lines above the first statement or dbmate section. */
function headerLines(sql: string): string[] {
  const lines = sql.split("\n");
  const end = lines.findIndex(
    (line) =>
      line.startsWith("-- migrate:") ||
      (line.trim() !== "" && !line.startsWith("--")),
  );
  return (end === -1 ? lines : lines.slice(0, end)).map((line) =>
    // A ruler line separates like an empty one.
    line.replace(/^--\s?=*/, "").trim(),
  );
}

/**
 * What is wrong with a file's header. The header is the only index of what a
 * file is for, so it must name its own file and state a purpose.
 */
export function headerProblems(name: string, sql: string): string[] {
  const lines = headerLines(sql);
  const problems: string[] = [];

  if (!lines.some((line) => line.includes(name))) {
    problems.push(`${name}: header does not name the file`);
  }

  const start = lines.findIndex((line) => line.startsWith("Purpose:"));
  const paragraph = start === -1 ? [] : lines.slice(start);
  const end = paragraph.indexOf("");
  const purpose = (end === -1 ? paragraph : paragraph.slice(0, end))
    .join(" ")
    .replace("Purpose:", "")
    .trim();
  if (purpose === "" || /^TODO\b/.test(purpose)) {
    problems.push(`${name}: header has no purpose`);
  }

  return problems;
}

const BODY: Record<SqlKind, string> = {
  migration: "-- migrate:up\n\n-- migrate:down\n",
  seed: "BEGIN;\n\nCOMMIT;\n",
  verification: "BEGIN;\n\nROLLBACK;\n",
};

export function sqlTemplate(kind: SqlKind, name: string): string {
  const rule = `-- ${"=".repeat(60)}`;
  const title = kind[0].toUpperCase() + kind.slice(1);
  return `${rule}\n-- ${title}: ${name}\n--\n-- Purpose: TODO\n${rule}\n\n${BODY[kind]}`;
}

function run(): void {
  const [kind, slug] = process.argv.slice(2);
  if (!Object.hasOwn(DIRECTORY, kind ?? "") || !slug) {
    throw new Error(
      "usage: npm run db:new -- <migration|seed|verification> <slug>",
    );
  }

  const name = sqlFileName(slug, new Date());
  const databaseDir = resolve(
    dirname(fileURLToPath(import.meta.url)),
    "../../database",
  );
  const path = resolve(databaseDir, DIRECTORY[kind as SqlKind], name);
  // "wx" refuses to overwrite a file.
  writeFileSync(path, sqlTemplate(kind as SqlKind, name), { flag: "wx" });

  console.log(`created database/${DIRECTORY[kind as SqlKind]}/${name}`);
  if (kind === "seed") {
    console.log("\nfresh UUIDv7 ids, to paste as literals:");
    for (let i = 0; i < 5; i++) console.log(`  ${generateId()}`);
  }
}

if (!process.env.VITEST) {
  try {
    run();
  } catch (err) {
    console.error((err as Error).message);
    process.exit(1);
  }
}
