import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  INITIAL,
  formatVersion,
  parseVersion,
} from "../../../../scripts/release/lib.mjs";
import type { Merge } from "../../../../scripts/release/plan.mjs";
import {
  bodySection,
  notesValues,
  parseOverrides,
  planBatch,
  planEach,
  render,
} from "../../../../scripts/release/plan.mjs";

const TEMPLATE = readFileSync(
  join(__dirname, "../../../../.github/release-notes-template.md"),
  "utf8",
);

let n = 0;
function merge(
  title: string,
  paths: string[] = ["app/src/x.ts"],
  over: Partial<Merge> = {},
): Merge {
  n += 1;
  return {
    number: n,
    title,
    labels: [],
    body: "",
    sha: `sha${n}`,
    mergedAt: `2026-12-0${(n % 9) + 1}T10:00:00Z`,
    files: paths.map((path) => ({ status: "A", path })),
    ...over,
  };
}
const versions = (
  rs: { version: { major: number; minor: number; patch: number } }[],
) => rs.map((r) => formatVersion(r.version));

describe("planEach", () => {
  it("gives every shipping merge its own version and folds the rest into the next", () => {
    const graph = merge("chore(graph): refresh", ["graphify-out/graph.json"]);
    const { releases, unreleased } = planEach(
      [
        merge("fix: a"),
        graph,
        merge("feat: b"),
        merge("docs: c", ["docs/x.md"]),
      ],
      INITIAL,
    );
    expect(versions(releases)).toEqual(["0.0.1", "0.1.0"]);
    expect(releases[1].others.map((j) => j.merge)).toEqual([graph]);
    expect(unreleased).toHaveLength(1);
  });

  it("stays 0.x on a breaking change", () => {
    const { releases } = planEach(
      [merge("feat: a"), merge("feat!: b")],
      INITIAL,
    );
    expect(versions(releases)).toEqual(["0.1.0", "0.2.0"]);
  });
});

describe("planBatch", () => {
  it("releases once at the highest bump, led by the newest merge with that bump", () => {
    const a = merge("feat: a");
    const b = merge("fix: b");
    const c = merge("feat: c");
    const { releases } = planBatch([a, b, c], parseVersion("0.157.0")!);
    expect(versions(releases)).toEqual(["0.158.0"]);
    expect(releases[0].merge).toBe(c);
    expect(releases[0].others.map((j) => [j.merge, j.bump])).toEqual([
      [a, "minor"],
      [b, "patch"],
    ]);
  });

  it("releases nothing when nothing ships", () => {
    const { releases } = planBatch(
      [merge("docs: a", ["docs/a.md"])],
      parseVersion("0.1.0")!,
    );
    expect(releases).toEqual([]);
  });
});

describe("bodySection", () => {
  const body =
    "<!-- x -->\n## Summary\n\nDid a thing.\n\n## Changes\n\n- one\n- \n\n## Notes\nn";
  it("returns a section without comments or empty bullets", () => {
    expect(bodySection(body, "Summary")).toBe("Did a thing.");
    expect(bodySection(body, "Changes")).toBe("- one");
    expect(bodySection(body, "Missing")).toBe("");
  });
});

describe("render", () => {
  it("fills keys, drops empty sections and the template's own comment", () => {
    const out = render(
      "<!-- doc -->\n# {{a}}\n{{#b}}\nB: {{b}}\n{{/b}}\n{{#c}}\nC\n{{/c}}\n",
      { a: "x", b: "y", c: "" },
    );
    expect(out).toBe("# x\nB: y\n");
  });
});

describe("release notes", () => {
  it("renders the template with decisions, database files and folded merges", () => {
    const lead = merge(
      "feat(gotcha): Gotcha V1",
      [
        "app/src/g.ts",
        "database/seeds/0062_gotcha.sql",
        "decisions/game-engine/D0586-gotcha-kill-rule.md",
      ],
      {
        body: "## Summary\n\nAdds Gotcha.\n\n## Changes\n\n- engine\n",
      },
    );
    const graph = merge("chore(graph): refresh knowledge graph", [
      "graphify-out/graph.json",
    ]);
    const { releases } = planEach([graph, lead], parseVersion("0.156.0")!);
    const notes = render(
      TEMPLATE,
      notesValues(releases[0], {
        repo: "o/r",
        titleOf: () => "Gotcha kills on exact score",
      }),
    );
    expect(notes).toContain("## 0.157.0 ·");
    expect(notes).toContain("Adds Gotcha.");
    expect(notes).toContain(
      `**minor**: feat title, ships app/src, database/seeds · #${lead.number} feat(gotcha): Gotcha V1`,
    );
    expect(notes).toContain("- D0586 Gotcha kills on exact score");
    expect(notes).toContain("- `database/seeds/0062_gotcha.sql`");
    expect(notes).toContain(
      `### Also merged since 0.156.0\n\n- #${graph.number} chore(graph): refresh knowledge graph`,
    );
    expect(notes).toContain(
      "https://github.com/o/r/compare/v0.156.0...v0.157.0",
    );
    expect(notes).not.toContain("{{");
  });

  it("has no compare link or previous on the first release", () => {
    const { releases } = planEach([merge("fix: first")], INITIAL);
    const values = notesValues(releases[0], { repo: "o/r" });
    expect(values.compare).toBe("");
    expect(render(TEMPLATE, values)).not.toContain("Full diff");
  });
});

describe("parseOverrides", () => {
  it("reads levels and skips comments", () => {
    expect(parseOverrides("# c\n19\tminor\tTheme\n23\tpatch\tx\n")).toEqual(
      new Map([
        [19, "minor"],
        [23, "patch"],
      ]),
    );
  });

  it("rejects an unknown level", () => {
    expect(() => parseOverrides("1\tbig\tx")).toThrow(/bad level "big" for #1/);
  });

  it("the committed overrides file parses", () => {
    const text = readFileSync(
      join(__dirname, "../../../../scripts/release/backfill-overrides.tsv"),
      "utf8",
    );
    expect(parseOverrides(text).size).toBeGreaterThan(0);
  });
});
