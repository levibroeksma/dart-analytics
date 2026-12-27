import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const appRoot = fileURLToPath(new URL("../../../", import.meta.url));
const read = (path: string) => readFileSync(join(appRoot, path), "utf8");
const css = read("src/styles/global.css");
const games = read("src/pages/games/index.astro");
const columns = css.match(/@utility catalog-columns \{[\s\S]*?\n\}/)?.[0] ?? "";

/**
 * The tablet Games page (Tablet Games.html in the Design System artifact).
 * `.astro` carries no render test (D101), so the source is pinned.
 */
describe("tablet Games page (static source)", () => {
  it("opts in to the tablet layout and clears the left menu", () => {
    expect(games).toMatch(/<AppLayout\s[^>]*\btablet\b/);
    expect(games).toMatch(/tablet-wide:pl-30/);
  });

  it("puts the mode tag beside the title and Filter at the right edge", () => {
    expect(games).toMatch(/class="mode-pill tablet:mr-auto"/);
    expect(games).toMatch(/<FilterButton class="tablet:ml-auto/);
  });

  it("keeps the open game's room, so the list does not move", () => {
    expect(games).toMatch(
      /<div class="contents tablet:block tablet:h-19">\s*<ResumeSessionCompact \/>/,
    );
  });

  it("shows the legend on one full-width row", () => {
    expect(read("src/components/ui/DifficultyLegend.astro")).toMatch(
      /tablet:flex tablet:h-12 tablet:items-center tablet:justify-between/,
    );
  });

  it("gives each column its own card, on a tablet and a phone on its side", () => {
    expect(css).toMatch(
      /\.catalog-rows \{[^}]*@apply tablet:catalog-columns phone-wide:catalog-columns;/,
    );
    expect(columns).toMatch(/column-gap: 2\.75rem;/);
    expect(columns).toMatch(/background: none;/);
    expect(css).toMatch(/\.catalog-column \{\s*@apply glass hidden/);
  });

  it("cuts a thrown dart off at the edge of its own card", () => {
    expect(columns).toMatch(
      /\.catalog-row:has\(> \.card-dart-throw\) \{\s*clip-path: inset\(-0\.0625rem -1rem 0\);/,
    );
  });

  it("makes every row in columns equally high, before and after the tags load", () => {
    expect(columns).toMatch(
      /grid-auto-rows: minmax\(var\(--row-room\), 1fr\);/,
    );
    expect(columns).toMatch(/@variant tablet \{\s*--row-room: [\d.]+rem;/);
    expect(columns).toMatch(/@variant phone-wide \{\s*--row-room: [\d.]+rem;/);
    expect(read("src/components/layout/games/GameCatalogRow.astro")).toMatch(
      /THREE_TAG_CARDS\.has\(game\.rulesetVersionKey\) \? 3 : 2/,
    );
  });

  it("puts the tags at the bottom of the row", () => {
    const row = read("src/components/ui/CatalogRow.astro");
    expect(row).toMatch(/tablet:self-stretch phone-wide:self-stretch/);
    expect(row).toMatch(
      /tablet:mt-auto phone-wide:mt-auto">\s*<slot name="tags"/,
    );
  });

  it("ends each column's card at its last game", () => {
    expect(columns).toMatch(/grid-row: 1 \/\s*calc\(\s*\(var\(--count\)/);
    expect(games).toMatch(/":style": `groupStyle\('\$\{group\.key\}'\)`/);
    expect(games).toMatch(/"\{ '--count': String\(shownCount\(\)\) \}"/);
  });

  it("opens the filter at the bottom of the screen, like every sheet", () => {
    const modal = read("src/components/ui/Modal.astro");
    expect(modal).not.toMatch(/tablet:justify-center|tablet:hidden/);
    expect(modal).toMatch(/tablet:max-w-150/);
  });
});
