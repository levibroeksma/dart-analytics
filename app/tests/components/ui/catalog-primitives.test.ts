import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const appRoot = fileURLToPath(new URL("../../../", import.meta.url));
const read = (path: string) => readFileSync(join(appRoot, path), "utf8");

describe("catalog primitives (static source)", () => {
  it("Tag uses the tag class and no inline colour literals", () => {
    const src = read("src/components/ui/Tag.astro");
    expect(src).toMatch(/\btag\b/);
    expect(src).not.toMatch(/oklch\(|#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
    expect(src).not.toMatch(/style=/);
  });

  it("DifficultyMeter emits four bars and an accessible root", () => {
    const src = read("src/components/ui/DifficultyMeter.astro");
    expect(src).toMatch(/\[1, 2, 3, 4\]/);
    expect(src).toMatch(/meter-bar/);
    expect(src).toMatch(/role="img"/);
    expect(src).toMatch(/aria-label/);
    expect(src).toMatch(/title/);
    expect(src).toMatch(/aria-hidden="true"/);
  });

  it("DifficultyLegend renders the levels from DIFFICULTY_LEVEL_NAMES", () => {
    const src = read("src/components/ui/DifficultyLegend.astro");
    expect(src).toMatch(/DIFFICULTY_LEVEL_NAMES\.map\(/);
    expect(src).toMatch(/\buppercase\b/);
    for (const label of ["BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT"]) {
      expect(src).not.toContain(label);
    }
  });

  it("DifficultyLegend is an inset well on a 2x2 grid, its title on its own line, and one row on a tablet unless stacked", () => {
    const src = read("src/components/ui/DifficultyLegend.astro");
    expect(src).toMatch(/"inset-well grid grid-cols-2\b/);
    expect(src).toMatch(/!stacked &&\s*"tablet:flex /);
    expect(src).toMatch(/col-span-2">\s*<h4[^>]*>Legend</);
  });

  it("games page and exercise picker render the legend", () => {
    for (const path of [
      "src/pages/games/index.astro",
      "src/components/layout/training/routines/ExercisePicker.astro",
    ]) {
      expect(read(path)).toMatch(/<DifficultyLegend(?: stacked)? \/>/);
    }
  });

  it("Escape in the exercise filter sheet leaves the routine builder open", () => {
    const src = read(
      "src/components/layout/training/routines/RoutineFormModal.astro",
    );
    expect(src).toMatch(/const dismiss = `sheetOpen \|\| \$\{close\}`/);
    expect(src).toMatch(/onClose=\{dismiss\}/);
    expect(src).toMatch(/<\/ExpandingModal>\s*<ExerciseFilterSheet \/>/);
  });

  it("exercise config rows stack label over level, divider between rows", () => {
    const src = read(
      "src/components/layout/training/routines/ExercisePicker.astro",
    );
    expect(src).toMatch(
      /flex-col gap-0\.5">\s*<span[^>]*x-text="entry\.label"[\s\S]*?x-text=\{levelNameExpr\}/,
    );
    expect(src).toMatch(/first-of-type:border-t-0/);
    expect(src).not.toMatch(/\bfirst:border-t-0/);
  });

  it("games page lists each group's games as rows in a CatalogRows glass card", () => {
    const src = read("src/pages/games/index.astro");
    expect(src).toMatch(/<CatalogRows\b[^>]*>\s*\{group\.games\.map/);
    expect(read("src/components/ui/CatalogRows.astro")).toMatch(
      /cn\("catalog-rows", classNameProp\)/,
    );
    expect(read("src/styles/global.css")).toMatch(
      /\.catalog-rows \{[^}]*@apply glass flex flex-col/,
    );
    expect(src).toMatch(/<GameCatalogRow\b[^>]*\bx-show=\{`isShown\(/);
    expect(src).not.toMatch(/<CatalogCard\b/);
    const row = read("src/components/layout/games/GameCatalogRow.astro");
    expect(row).toMatch(/<CatalogRow\b/);
  });

  it("CatalogRow is a link whose dart throws via cardThrow()", () => {
    const src = read("src/components/ui/CatalogRow.astro");
    expect(src).toMatch(/<a\b/);
    expect(src).toContain("cardThrow()");
    expect(src).toMatch(/class="card-dart"/);
    expect(src).toMatch(/"dartClass\(\)"/);
  });

  it("global.css draws a divider above every visible row but the first", () => {
    const css = read("src/styles/global.css");
    expect(css).toMatch(
      /\.catalog-rows > \.catalog-row:not\(\[style\*="display: none"\]\) ~ \.catalog-row \{\s*border-top:/,
    );
  });

  it("global.css disables card-dart transitions under reduced motion", () => {
    const css = read("src/styles/global.css");
    const block = css.match(
      /@media \(prefers-reduced-motion: reduce\)\s*\{[^@]*?\.card-dart\b[^@]*?\}/,
    );
    expect(block).not.toBeNull();
    expect(block?.[0]).toMatch(/transition:\s*none/);
    expect(block?.[0]).toMatch(/transform:\s*rotate\(-45deg\)/);
    expect(block?.[0]).toMatch(/opacity:\s*1/);
  });

  it("global.css applies card-dart-hover only inside hover: hover", () => {
    const css = read("src/styles/global.css");
    const index = css.indexOf(".card-dart-hover");
    expect(index).toBeGreaterThan(-1);
    const before = css.slice(0, index);
    const open = before.lastIndexOf("@media (hover: hover)");
    expect(open).toBeGreaterThan(-1);
    const between = before.slice(open);
    const opens = (between.match(/\{/g) ?? []).length;
    const closes = (between.match(/\}/g) ?? []).length;
    expect(opens).toBeGreaterThan(closes);
  });

  it("CatalogCard is a static exercise card with no dart", () => {
    const src = read("src/components/ui/CatalogCard.astro");
    expect(src).not.toContain("variant");
    expect(src).not.toMatch(/<a\b/);
    expect(src).not.toContain("cardThrow()");
    expect(src).toMatch(/<div class="catalog-card">/);
  });

  it("CatalogCardPlaceholder pulses and shows only while its expression holds (#1052)", () => {
    const src = read("src/components/ui/CatalogCardPlaceholder.astro");
    expect(src).toMatch(/animate-pulse/);
    expect(src).toMatch(/\{\.\.\.\{ "x-show": showExpr \}\}/);
    expect(src).toMatch(/x-cloak/);
    expect(src).toMatch(/aria-hidden="true"/);
  });

  it("games page fills the meter and tags slots with placeholders on tagsLoading (#1052)", () => {
    const src = read("src/components/layout/games/GameCatalogRow.astro");
    expect(src).toMatch(
      /<CatalogCardPlaceholder\s+slot="meter"\s+part="meter"\s+showExpr="tagsLoading"/,
    );
    expect(src).toMatch(
      /<CatalogCardPlaceholder\s+slot="tags"\s+part="tags"\s+showExpr="tagsLoading"/,
    );
  });

  it("ExercisePicker renders placeholder cards while the catalog loads (#1052)", () => {
    const src = read(
      "src/components/layout/training/routines/ExercisePicker.astro",
    );
    expect(src).toMatch(/x-show="loading"/);
    expect(src).toMatch(/animate-pulse/);
    expect(src).toMatch(/x-show="!loading"/);
  });

  it("only motion.ts under lib/ui mentions prefers-reduced-motion", () => {
    const dir = join(appRoot, "src/lib/ui");
    const offenders = readdirSync(dir)
      .filter((f) => f.endsWith(".ts") && f !== "motion.ts")
      .filter((f) =>
        readFileSync(join(dir, f), "utf8").includes("prefers-reduced-motion"),
      );
    expect(offenders).toEqual([]);
  });
});
