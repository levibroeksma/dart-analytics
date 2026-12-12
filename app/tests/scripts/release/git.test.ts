import { describe, expect, it } from "vitest";
import {
  groupByPr,
  parseLog,
  toMerge,
} from "../../../../scripts/release/git.mjs";

const LOG =
  "@aaa\n\nA\tapp/src/a.ts\n@bbb\n\nM\tdocs/x.md\nR100\told.ts\tapp/src/new.ts\n@ccc\n\nD\tapp/src/gone.ts\n";

describe("parseLog", () => {
  it("reads commits with status and the new path of a rename", () => {
    expect(parseLog(LOG)).toEqual([
      { sha: "aaa", files: [{ status: "A", path: "app/src/a.ts" }] },
      {
        sha: "bbb",
        files: [
          { status: "M", path: "docs/x.md" },
          { status: "R", path: "app/src/new.ts" },
        ],
      },
      { sha: "ccc", files: [{ status: "D", path: "app/src/gone.ts" }] },
    ]);
  });
});

describe("groupByPr", () => {
  it("folds commits pushed without a PR into the next PR merge", () => {
    const pr = toMerge({
      number: 7,
      title: "fix: x",
      labels: [{ name: "release:skip" }],
      body: null,
      merged_at: "t",
    });
    const { merges, rest } = groupByPr(parseLog(LOG), new Map([["bbb", pr]]));
    expect(merges).toHaveLength(1);
    expect(merges[0]).toMatchObject({
      number: 7,
      sha: "bbb",
      labels: ["release:skip"],
      body: "",
    });
    expect(merges[0].files.map((f) => f.path)).toEqual([
      "app/src/a.ts",
      "docs/x.md",
      "app/src/new.ts",
    ]);
    expect(rest).toEqual([{ status: "D", path: "app/src/gone.ts" }]);
  });
});
