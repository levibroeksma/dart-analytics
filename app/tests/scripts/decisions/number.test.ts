import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { numberPending } from "../../../../scripts/decisions/number.mjs";
import { makeTree, recordText } from "./support";

const pend = (extra = {}, title = "A title") =>
  recordText({ id: "pending", date: "", ...extra }, title);

function note(root: string, text: string): string {
  const p = join(dirname(root), "note.md");
  writeFileSync(p, text);
  return p;
}

describe("numberPending", () => {
  it("numbers 1 pending file and rewrites the citation", () => {
    const root = makeTree({
      "api/D0564-top.md": recordText({ id: "D0564" }),
      "api/pending-add-thing.md": pend(),
    });
    const f = note(root, "see [pending:add-thing] here");
    const out = numberPending({ root, files: [f] });
    expect(out.renames).toEqual([
      [`${root}/api/pending-add-thing.md`, `${root}/api/D0565-add-thing.md`],
    ]);
    expect(out.rewrites).toEqual([f]);
    expect(readFileSync(f, "utf8")).toBe("see D0565 here");
    const text = readFileSync(`${root}/api/D0565-add-thing.md`, "utf8");
    expect(text).toMatch(/^id: D0565$/m);
    expect(existsSync(`${root}/api/pending-add-thing.md`)).toBe(false);
  });

  it("takes the id after the highest record in the tree", () => {
    const root = makeTree({
      "api/D0565-old.md": recordText({ id: "D0565" }),
      "api/pending-new.md": pend(),
    });
    const out = numberPending({ root, files: [] });
    expect(out.renames[0][1]).toBe(`${root}/api/D0566-new.md`);
  });

  it("numbers same-slug files in sorted path order with qualified citations", () => {
    const root = makeTree({
      "database/pending-dup.md": pend(),
      "api/pending-dup.md": pend(),
    });
    const f = note(root, "[pending:api/dup] and [pending:database/dup]");
    numberPending({ root, files: [f] });
    expect(readFileSync(f, "utf8")).toBe("D0001 and D0002");
    expect(existsSync(`${root}/api/D0001-dup.md`)).toBe(true);
    expect(existsSync(`${root}/database/D0002-dup.md`)).toBe(true);
  });

  it("errors on a bare citation that clashes, and changes nothing", () => {
    const root = makeTree({
      "database/pending-dup.md": pend(),
      "api/pending-dup.md": pend(),
    });
    const f = note(root, "[pending:dup]");
    expect(() => numberPending({ root, files: [f] })).toThrow(/ambiguous/);
    expect(existsSync(`${root}/api/pending-dup.md`)).toBe(true);
    expect(readFileSync(f, "utf8")).toBe("[pending:dup]");
  });

  it("errors on an unresolved citation", () => {
    const root = makeTree({ "api/pending-a.md": pend() });
    const f = note(root, "[pending:nope] [pending:api/zzz]");
    expect(() => numberPending({ root, files: [f] })).toThrow(
      /nope[\s\S]*api\/zzz/,
    );
  });

  it("leaves a citation in an unlisted file alone", () => {
    const root = makeTree({ "api/pending-a.md": pend() });
    const f = note(root, "[pending:a]");
    const out = numberPending({ root, files: [] });
    expect(out.rewrites).toEqual([]);
    expect(readFileSync(f, "utf8")).toBe("[pending:a]");
  });

  it("resolves nested domains", () => {
    const root = makeTree({ "frontend/astro/pending-x.md": pend() });
    const f = note(root, "[pending:frontend/astro/x]");
    numberPending({ root, files: [f] });
    expect(readFileSync(f, "utf8")).toBe("D0001");
  });
  it("resolves a nested domain-qualified citation among same-slug files", () => {
    const root = makeTree({
      "frontend/style/pending-dup.md": pend(),
      "frontend/astro/pending-dup.md": pend(),
    });
    const f = note(
      root,
      "[pending:frontend/style/dup] [pending:frontend/astro/dup]",
    );
    numberPending({ root, files: [f] });
    expect(readFileSync(f, "utf8")).toBe("D0002 D0001");
  });

  it("marks the superseded record when numbering a superseder", () => {
    const root = makeTree({
      "api/D0003-old.md": recordText({ id: "D0003" }),
      "api/pending-new.md": pend({ supersedes: "D0003", date: "2026-11-19" }),
    });
    const out = numberPending({ root, files: [] });
    const text = readFileSync(`${root}/api/D0003-old.md`, "utf8");
    expect(text).toMatch(/^superseded-by: D0004$/m);
    expect(text).toMatch(/^status: superseded$/m);
    expect(text).toMatch(/^date: 2026-11-19$/m);
    expect(out.rewrites).toContain(`${root}/api/D0003-old.md`);
  });

  it("appends to an existing superseded-by as a list", () => {
    const root = makeTree({
      "api/D0003-old.md": recordText({ id: "D0003", "superseded-by": "D0004" }),
      "api/D0004-mid.md": recordText({ id: "D0004", supersedes: "D0003" }),
      "api/pending-new.md": pend({ supersedes: "D0003" }),
    });
    numberPending({ root, files: [] });
    const text = readFileSync(`${root}/api/D0003-old.md`, "utf8");
    expect(text).toMatch(/^superseded-by: \[D0004, D0005\]$/m);
    expect(text).toMatch(/^date: 2026-01-02$/m);
  });

  it("skips an excluded changed file, even with an unresolved citation", () => {
    const root = makeTree({ "api/pending-a.md": pend() });
    const f = note(root, "[pending:nope]");
    expect(() =>
      numberPending({
        root,
        files: [f],
        exclusions: [f],
      }),
    ).not.toThrow();
    expect(readFileSync(f, "utf8")).toBe("[pending:nope]");
  });

  it("resolves a citation of a record that is already numbered", () => {
    const root = makeTree({
      "api/D0007-landed.md": recordText({ id: "D0007" }),
    });
    const f = note(root, "[pending:landed] [pending:api/landed]");
    const out = numberPending({ root, files: [f] });
    expect(out.renames).toEqual([]);
    expect(readFileSync(f, "utf8")).toBe("D0007 D0007");
  });

  it("errors on a pending copy of a record that is already numbered", () => {
    const root = makeTree({
      "api/D0007-landed.md": recordText({ id: "D0007" }),
      "api/pending-landed.md": pend(),
    });
    expect(() => numberPending({ root, files: [] })).toThrow(
      /D0007 already has this slug/,
    );
    expect(existsSync(`${root}/api/pending-landed.md`)).toBe(true);
  });

  it("errors when a pending record supersedes an id that does not exist", () => {
    const root = makeTree({
      "api/pending-new.md": pend({ supersedes: "D0099" }),
    });
    expect(() => numberPending({ root, files: [] })).toThrow(
      /supersedes D0099, which does not exist/,
    );
  });

  it("changes nothing on a dry run", () => {
    const root = makeTree({
      "api/D0003-old.md": recordText({ id: "D0003" }),
      "api/pending-new.md": pend({ supersedes: "D0003" }),
    });
    const f = note(root, "[pending:new]");
    const out = numberPending({ root, files: [f], dryRun: true });
    expect(out.renames[0][1]).toBe(`${root}/api/D0004-new.md`);
    expect(readFileSync(f, "utf8")).toBe("[pending:new]");
    expect(existsSync(`${root}/api/pending-new.md`)).toBe(true);
    expect(readFileSync(`${root}/api/D0003-old.md`, "utf8")).toMatch(
      /^status: accepted$/m,
    );
  });
});
