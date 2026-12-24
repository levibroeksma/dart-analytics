import { execFileSync, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { recordText } from "./support";

const scripts = resolve(__dirname, "../../../../scripts");
const pend = recordText({ id: "pending" });
const NUMBERING = "chore(decisions): number pending decisions";

function write(dir: string, files: Record<string, string>) {
  for (const [rel, text] of Object.entries(files)) {
    const p = join(dir, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, text);
  }
}

/** A git hook exports GIT_DIR, which would win over `cwd` (issue 1571). */
const envWithoutGit = () =>
  Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_")),
  );

function repo(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), "pending-"));
  const env = envWithoutGit();
  const git = (...a: string[]) =>
    execFileSync("git", a, { cwd: dir, env, encoding: "utf8" });
  const sh = (script: string, ...a: string[]) =>
    spawnSync("bash", [join(scripts, script), ...a], {
      cwd: dir,
      env,
      encoding: "utf8",
    });
  git("init", "-q", "-b", "main");
  git("config", "user.name", "t");
  git("config", "user.email", "t@example.com");
  git("config", "commit.gpgsign", "false");
  const commit = (message: string, more: Record<string, string> = {}) => {
    write(dir, more);
    git("add", "-A");
    git("commit", "-q", "-m", message);
  };
  write(dir, { "decisions/api/D0001-a.md": recordText(), ...files });
  git("add", "-A");
  return { dir, git, sh, commit };
}

const gate = (files: Record<string, string>) =>
  repo(files).sh("check-decision-pending.sh");

describe("check-decision-pending.sh", () => {
  it("passes a tree with no pending decisions, and excluded citations", () => {
    const r = gate({
      "DECISIONS.md": "[pending:x]",
      "docs/superpowers/plan.md": "[pending:x]",
      "docs/a.md": "cite [pending:<slug>]",
    });
    expect(r.stderr).not.toContain("FAIL");
    expect(r.status).toBe(0);
  });

  it("passes a pending record and its citations", () => {
    const r = gate({
      "decisions/api/pending-x.md": pend,
      "docs/a.md": "see [pending:x] and [pending:api/x]",
    });
    expect(r.stderr).not.toContain("FAIL");
    expect(r.status).toBe(0);
  });

  it("fails on a citation without a record", () => {
    const r = gate({ "docs/a.md": "see [pending:my-slug]" });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('docs/a.md: unresolved citation for "my-slug"');
  });

  it("sees an untracked file", () => {
    const { dir, sh } = repo({});
    write(dir, { "docs/new.md": "see [pending:nope]" });
    expect(sh("check-decision-pending.sh").status).toBe(1);
  });

  it.each([
    "database/migrations/0001_a.sql",
    "database/seeds/0001_a.sql",
    ".github/workflows/a.yml",
  ])("fails on a citation in %s", (path) => {
    const r = gate({
      "decisions/api/pending-x.md": pend,
      [path]: "-- [pending:x]",
    });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain(path);
  });
});

describe("under a git hook", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("leaves the repository named by GIT_DIR alone", () => {
    const pushed = repo({});
    pushed.commit("base");
    const state = () => [
      pushed.git("rev-parse", "HEAD"),
      readFileSync(join(pushed.dir, ".git/config"), "utf8"),
    ];
    const before = state();
    vi.stubEnv("GIT_DIR", join(pushed.dir, ".git"));
    const own = repo({});
    own.commit("own", { "docs/own.md": "own" });
    vi.unstubAllEnvs();
    expect(state()).toEqual(before);
    expect(own.git("log", "--format=%s").trim()).toBe("own");
  });
});

describe("numbering on main", () => {
  function twoOpenBranches() {
    const r = repo({ "docs/log.md": "top\n\n\n\n\nbottom\n" });
    r.commit("base");
    r.git("switch", "-q", "-c", "a");
    r.commit("a", {
      "decisions/api/pending-aa.md": pend,
      "docs/log.md": "top [pending:aa]\n\n\n\n\nbottom\n",
    });
    return r;
  }
  const number = (r: ReturnType<typeof repo>) => {
    expect(r.sh("number-decisions.sh").status).toBe(0);
    r.commit(NUMBERING);
  };
  const land = (r: ReturnType<typeof repo>, branch: string) => {
    r.git("switch", "-q", "main");
    r.git("merge", "-q", "--squash", branch);
    r.git("commit", "-q", "-m", branch);
  };

  it("gives two pull requests open at the same time different ids", () => {
    const r = twoOpenBranches();
    r.git("switch", "-q", "-c", "b", "main");
    r.commit("b", {
      "decisions/api/pending-bb.md": pend,
      "docs/log.md": "top\n\n\n\n\nbottom [pending:bb]\n",
    });
    land(r, "a");
    number(r);
    r.git("switch", "-q", "b");
    r.git("merge", "-q", "--no-edit", "main");
    land(r, "b");
    number(r);
    expect(readFileSync(join(r.dir, "docs/log.md"), "utf8")).toBe(
      "top D0002\n\n\n\n\nbottom D0003\n",
    );
    expect(existsSync(join(r.dir, "decisions/api/D0003-bb.md"))).toBe(true);
  });

  it("merge-main.sh updates a stacked branch without a conflict", () => {
    const r = twoOpenBranches();
    r.git("switch", "-q", "-c", "stacked");
    r.commit("stacked", { "decisions/api/pending-bb.md": pend });
    land(r, "a");
    number(r);
    r.git("update-ref", "refs/remotes/origin/main", "main");
    r.git("switch", "-q", "stacked");
    const merged = r.sh("merge-main.sh", "--no-fetch");
    expect(merged.stdout + merged.stderr).not.toContain("CONFLICT");
    expect(merged.status).toBe(0);
    expect(r.git("diff", "--name-only", "main").trim()).toBe(
      "decisions/api/pending-bb.md",
    );
    expect(r.sh("check-decision-pending.sh").status).toBe(0);
  });
});
