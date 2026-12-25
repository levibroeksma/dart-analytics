import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const appRoot = fileURLToPath(new URL("../../../../", import.meta.url));
const read = (path: string) => readFileSync(join(appRoot, path), "utf8");
const rows = read("src/components/layout/games/MarkRows.astro");

/**
 * Nine and twelve mark rows are taller than the scoreboard on a short phone
 * (#1592). `.astro` carries no render test (D101), so the source is pinned.
 */
describe("MarkRows on short screens (static source)", () => {
  it("knows a short screen as one under 52rem high", () => {
    expect(read("src/styles/global.css")).toMatch(
      /@custom-variant short \(@media \(max-height: 52rem\)\);/,
    );
  });

  it("sets label, dots and row gap smaller when compact is asked for", () => {
    for (const name of ["short:gap-0.5", "short:text-caption", "short:size-2"])
      expect(rows).toContain(`compact && "${name}"`);
  });

  it.each(["Tactics", "MickeyMouse"])("%s asks for it", (game) => {
    expect(
      read(`src/components/layout/games/interfaces/${game}.astro`),
    ).toMatch(/<MarksPlayScreen\s[^>]*compactOnShort/);
  });
});
