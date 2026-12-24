import { describe, expect, it } from "vitest";
import {
  normalizeSchema,
  restoreViewArrays,
} from "../../scripts/normalize-schema";

const header = `import { pgTable, varchar, check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
`;

const tableB = `export const bravo = pgTable("bravo", {
  id: varchar().primaryKey().notNull(),
});`;

const tableA = `export const alpha = pgTable(
  "alpha",
  {
    id: varchar().primaryKey().notNull(),
  },
  (table) => [check("c", sql\`true\`)],
);`;

describe("normalizeSchema", () => {
  it("sorts declarations by name and keeps each body intact", () => {
    const out = normalizeSchema(`${header}\n${tableB}\n\n${tableA}\n`);
    expect(out.indexOf("export const alpha")).toBeLessThan(
      out.indexOf("export const bravo"),
    );
    expect(out).toContain(tableA);
    expect(out).toContain(tableB);
  });

  it("sorts import specifiers", () => {
    const out = normalizeSchema(`${header}\n${tableB}\n`);
    expect(out).toContain(
      'import { check, pgTable, varchar } from "drizzle-orm/pg-core";',
    );
  });

  it("is independent of input order", () => {
    const one = normalizeSchema(`${header}\n${tableB}\n\n${tableA}\n`);
    const two = normalizeSchema(`${header}\n${tableA}\n\n${tableB}\n`);
    expect(one).toBe(two);
  });

  it("is idempotent", () => {
    const once = normalizeSchema(`${header}\n${tableB}\n\n${tableA}\n`);
    expect(normalizeSchema(once)).toBe(once);
  });

  it("rejects input with no declaration", () => {
    expect(() => normalizeSchema(header)).toThrow(/no `export const`/);
  });

  it("rejects a duplicate declaration", () => {
    expect(() =>
      normalizeSchema(`${header}\n${tableA}\n\n${tableA}\n`),
    ).toThrow(/duplicate declaration: alpha/);
  });
});

describe("restoreViewArrays", () => {
  const view = (name: string, picked: string) =>
    [
      `export const ${name} = pgView("${name}", {`,
      "\tkept: boolean(),",
      `\tpickedNumbers: ${picked},`,
      "\ttags: text(),",
      "}).as(sql`SELECT 1`);",
    ].join("\n");
  const bare = 'smallint("picked_numbers")';
  const source = `${view("v_one", bare)}\n\n${view("v_two", bare)}`;

  it("adds the array to the named view's column only", () => {
    expect(
      restoreViewArrays(source, [{ view: "v_two", column: "picked_numbers" }]),
    ).toBe(`${view("v_one", bare)}\n\n${view("v_two", `${bare}.array()`)}`);
  });

  it("finds a column whose name drizzle-kit does not repeat", () => {
    expect(
      restoreViewArrays(source, [{ view: "v_one", column: "tags" }]),
    ).toContain("\ttags: text().array(),");
  });

  it("leaves a column that already is an array", () => {
    const done = view("v_one", `${bare}.array()`);
    expect(
      restoreViewArrays(done, [{ view: "v_one", column: "picked_numbers" }]),
    ).toBe(done);
  });

  it.each([
    ["view", { view: "v_none", column: "picked_numbers" }],
    ["column", { view: "v_one", column: "none" }],
  ])("throws on a missing %s", (_, column) => {
    expect(() => restoreViewArrays(source, [column])).toThrow(
      /array column not found/,
    );
  });

  it("throws on a column that spans lines", () => {
    const split = view("v_one", 'smallint("picked_numbers", {\n\t})');
    expect(() =>
      restoreViewArrays(split, [{ view: "v_one", column: "picked_numbers" }]),
    ).toThrow(/not on one line/);
  });
});
