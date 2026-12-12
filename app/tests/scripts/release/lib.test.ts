import { describe, expect, it } from "vitest";
import {
  bumpFor,
  classify,
  formatVersion,
  highest,
  isShipped,
  nextVersion,
  parseTitle,
  parseVersion,
} from "../../../../scripts/release/lib.mjs";

const SRC = ["app/src/pages/index.astro"];
const v = (s: string) => parseVersion(s)!;

describe("parseTitle", () => {
  it("reads type, scope and the breaking mark", () => {
    expect(parseTitle("feat(api)!: drop v1 batch")).toEqual({
      type: "feat",
      scope: "api",
      breaking: true,
    });
    expect(parseTitle("fix: x")).toEqual({
      type: "fix",
      scope: null,
      breaking: false,
    });
  });

  it("returns no type for an untyped title", () => {
    expect(parseTitle("Issue fixes: a, b").type).toBeNull();
  });
});

describe("isShipped", () => {
  it.each([
    ["app/src/lib/x.ts", true],
    ["app/public/manifest.json", true],
    ["app/package-lock.json", true],
    ["app/wrangler.jsonc", true],
    ["database/migrations/0056_x.sql", true],
    ["database/seeds/0062_gotcha.sql", true],
    ["app/src/lib/README.md", false],
    ["app/tests/x.test.ts", false],
    ["app/scripts/seed.ts", false],
    ["database/verification/x.sql", false],
    ["docs/architecture/x.md", false],
    ["graphify-out/graph.json", false],
  ])("%s → %s", (path, shipped) => {
    expect(isShipped(path)).toBe(shipped);
  });
});

describe("classify", () => {
  it("feat that ships is a minor", () => {
    expect(classify({ title: "feat(stats): x", files: SRC }).level).toBe(
      "minor",
    );
  });

  it("fix, refactor and untyped titles that ship are a patch", () => {
    for (const title of ["fix: x", "refactor(api): x", "Issue fixes: x"]) {
      expect(classify({ title, files: SRC }).level).toBe("patch");
    }
  });

  it("a merge that ships nothing releases nothing, whatever its type", () => {
    expect(
      classify({ title: "feat(skills): x", files: ["docs/a.md"] }),
    ).toEqual({
      level: "none",
      reason: "ships nothing",
    });
  });

  it("deps-dev updates release nothing", () => {
    expect(
      classify({
        title: "chore(deps-dev): bump vitest",
        files: ["app/package.json"],
      }).level,
    ).toBe("none");
  });

  it("! in the title or a BREAKING CHANGE line is breaking", () => {
    expect(classify({ title: "feat(api)!: x", files: SRC }).level).toBe(
      "breaking",
    );
    expect(
      classify({
        title: "fix: x",
        body: "a\nBREAKING CHANGE: gone",
        files: SRC,
      }).level,
    ).toBe("breaking");
  });

  it("labels win over title and paths, skip first", () => {
    expect(
      classify({ title: "docs: x", labels: ["release:minor"], files: [] })
        .level,
    ).toBe("minor");
    expect(
      classify({
        title: "feat: x",
        labels: ["release:skip", "release:major"],
        files: SRC,
      }).level,
    ).toBe("none");
    expect(
      classify({ title: "feat: x", labels: ["release:major"], files: SRC })
        .level,
    ).toBe("major");
  });

  it("an override ranks below labels and above the title", () => {
    expect(
      classify({ title: "Add a game", override: "minor", files: SRC }).level,
    ).toBe("minor");
    expect(
      classify({
        title: "Add a game",
        override: "minor",
        labels: ["release:patch"],
        files: SRC,
      }).level,
    ).toBe("patch");
  });

  it("a new page is a minor whatever the title", () => {
    const page = {
      status: "A",
      path: "app/src/pages/games/gotcha/setup.astro",
    };
    expect(classify({ title: "fix(games): x", files: [page] })).toEqual({
      level: "minor",
      reason: "adds a page (games/gotcha/setup.astro)",
    });
  });

  it("a changed page, a new API route or a new component is not a new page", () => {
    for (const change of [
      { status: "M", path: "app/src/pages/index.astro" },
      { status: "A", path: "app/src/pages/api/x.ts" },
      { status: "A", path: "app/src/pages/api/y.astro" },
      { status: "A", path: "app/src/components/X.astro" },
    ]) {
      expect(classify({ title: "fix: x", files: [change] }).level).toBe(
        "patch",
      );
    }
  });

  it("a design sync run is a patch, even when it ships nothing or adds a page", () => {
    expect(
      classify({
        title: "chore(design-sync): record components",
        files: ["docs/design-system/design-sync.lock.json"],
      }),
    ).toEqual({
      level: "patch",
      reason: "design sync run",
    });
    expect(
      classify({
        title: "feat(design-sync): x",
        files: [{ status: "A", path: "app/src/pages/x.astro" }],
      }).level,
    ).toBe("patch");
    expect(
      classify({
        title: "chore(design-sync): x",
        labels: ["release:skip"],
        files: [],
      }).level,
    ).toBe("none");
  });

  it("a style correction is a patch", () => {
    expect(
      classify({
        title: "style(stats): spacing",
        files: ["app/src/styles/global.css"],
      }).level,
    ).toBe("patch");
  });

  it("names the shipped areas in the reason", () => {
    expect(
      classify({
        title: "feat: x",
        files: [...SRC, "database/seeds/a.sql", "app/wrangler.jsonc"],
      }).reason,
    ).toBe("feat title, ships app config, app/src, database/seeds");
  });
});

describe("bumpFor", () => {
  it("breaking is a minor while 0.x and a major from 1.0.0", () => {
    expect(bumpFor("breaking", v("0.157.0"))).toBe("minor");
    expect(bumpFor("breaking", v("1.2.3"))).toBe("major");
  });

  it("only an explicit major reaches 1.0.0", () => {
    expect(
      formatVersion(nextVersion(v("0.157.3"), bumpFor("major", v("0.157.3")))),
    ).toBe("1.0.0");
  });
});

describe("nextVersion and highest", () => {
  it("resets the lower parts", () => {
    expect(formatVersion(nextVersion(v("0.3.4"), "minor"))).toBe("0.4.0");
    expect(formatVersion(nextVersion(v("0.3.4"), "patch"))).toBe("0.3.5");
    expect(formatVersion(nextVersion(v("0.3.4"), "none"))).toBe("0.3.4");
  });

  it("picks the largest bump", () => {
    expect(highest(["none", "patch", "minor", "patch"])).toBe("minor");
    expect(highest([])).toBe("none");
  });

  it("parses v-prefixed tags and rejects others", () => {
    expect(parseVersion("v1.2.3")).toEqual({ major: 1, minor: 2, patch: 3 });
    expect(parseVersion("v1.2")).toBeNull();
  });
});
