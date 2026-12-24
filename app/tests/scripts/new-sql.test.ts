import { describe, expect, it } from "vitest";
import {
  headerProblems,
  isTimestampName,
  sqlFileName,
  sqlTemplate,
  type SqlKind,
} from "../../scripts/new-sql";

describe("isTimestampName", () => {
  it.each([
    ["20261224134200_501_v3_ruleset.sql", true],
    ["20280229000000_leap_day.sql", true],
    ["20270230120000_no_such_day.sql", false],
    ["01000101000000_sorts_before_0105.sql", false],
    ["20251231235959_before_timestamps.sql", false],
    ["20261224250000_no_such_hour.sql", false],
    ["20261324120000_no_such_month.sql", false],
    ["0106_next_number.sql", false],
    ["202612241342_no_seconds.sql", false],
    ["20261224134200.sql", false],
    ["20261224134200_Upper-Case.sql", false],
  ])("%s → %s", (name, expected) => {
    expect(isTimestampName(name)).toBe(expected);
  });

  it("sorts after every numbered name", () => {
    expect(["20261224134200_a.sql", "0105_b.sql", "0058_c.sql"].sort()).toEqual(
      ["0058_c.sql", "0105_b.sql", "20261224134200_a.sql"],
    );
  });
});

describe("sqlFileName", () => {
  it("uses the UTC time, whatever the local zone", () => {
    expect(
      sqlFileName("x_ruleset", new Date("2026-12-31T23:30:05-02:00")),
    ).toBe("20270101013005_x_ruleset.sql");
  });

  it.each(["", "Bad-Slug", "../x", "a b"])("refuses the slug %j", (slug) => {
    expect(() => sqlFileName(slug, new Date())).toThrow(/slug/);
  });
});

describe("headerProblems", () => {
  const name = "20261224134200_x.sql";

  it("accepts a header with the file name and a purpose", () => {
    expect(
      headerProblems(name, `-- Seed: ${name}\n--\n-- Purpose: rows.\n`),
    ).toEqual([]);
    expect(
      headerProblems(
        name,
        `-- Seed: ${name}\n-- Purpose:\n-- rows on the next line.\n`,
      ),
    ).toEqual([]);
  });

  it("reports a header copied from another file", () => {
    expect(
      headerProblems(
        name,
        "-- Seed: 20261224134100_y.sql\n-- Purpose: rows.\n",
      ),
    ).toEqual([`${name}: header does not name the file`]);
  });

  it.each([
    ["missing", `-- Seed: ${name}\nBEGIN;\n`],
    ["empty", `-- Seed: ${name}\n-- Purpose:\n--\nBEGIN;\n`],
    ["left as the template", `-- Seed: ${name}\n-- Purpose: TODO\nBEGIN;\n`],
    ["a TODO with more", `-- Seed: ${name}\n-- Purpose: TODO.\nBEGIN;\n`],
    ["below the header", `-- Seed: ${name}\nBEGIN;\n-- Purpose: rows.\n`],
  ])("reports a purpose that is %s", (_, sql) => {
    expect(headerProblems(name, sql)).toEqual([
      `${name}: header has no purpose`,
    ]);
  });
});

describe("sqlTemplate", () => {
  const name = "20261224134200_x.sql";

  it("gives a migration its dbmate sections and no transaction of its own", () => {
    const sql = sqlTemplate("migration", name);
    expect(sql).toMatch(/^-- migrate:up$[\s\S]*^-- migrate:down$/m);
    expect(sql).not.toMatch(/^(BEGIN|COMMIT);$/m);
  });

  it("gives a seed one committed transaction", () => {
    expect(sqlTemplate("seed", name)).toMatch(/^BEGIN;$[\s\S]*^COMMIT;$/m);
  });

  it("gives a verification script a rollback as its last statement", () => {
    const sql = sqlTemplate("verification", name);
    expect(sql).toMatch(/^BEGIN;$/m);
    expect(sql.trimEnd().endsWith("ROLLBACK;")).toBe(true);
  });

  it.each<SqlKind>(["migration", "seed", "verification"])(
    "leaves only the purpose of a new %s to the author",
    (kind) => {
      const sql = sqlTemplate(kind, name);
      expect(headerProblems(name, sql)).toEqual([
        `${name}: header has no purpose`,
      ]);
      expect(headerProblems(name, sql.replace("TODO", "rows."))).toEqual([]);
    },
  );
});
