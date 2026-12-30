import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const appRoot = fileURLToPath(new URL("../../../", import.meta.url));
const read = (path: string) => readFileSync(join(appRoot, path), "utf8");
const css = read("src/styles/global.css");
const games = (name: string) =>
  read(`src/components/layout/games/${name}.astro`);

const variantBody = (name: string): string => {
  const start = css.indexOf(`@custom-variant ${name} {`);
  return css.slice(start, css.indexOf("\n}\n", start));
};

/** Every page file under `dir`. */
const pages = (dir: string): string[] =>
  readdirSync(join(appRoot, dir), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? pages(`${dir}/${entry.name}`)
      : entry.name.endsWith(".astro")
        ? [`${dir}/${entry.name}`]
        : [],
  );

/**
 * The tablet pages (Tablet Pages.html in the Darts Analytics Screens
 * artifact). `.astro` carries no render test (D101), so the source is pinned.
 */
describe("tablet pages (static source)", () => {
  it.each(pages("src/pages"))("%s has the tablet layout", (path) => {
    expect(read(path)).toMatch(
      /\btablet(?:="(?:text|wide|play)")?\n|<GameLayout\b|<GameSetupPage\b/,
    );
  });

  it("setup and play pages get it from their shells", () => {
    expect(games("setup/GameSetupPage")).toMatch(/tablet="text"/);
    expect(read("src/layouts/GameLayout.astro")).toMatch(/tablet="play"/);
  });

  it("starts a wide page, and a play page in landscape, from the landscape phone", () => {
    const body = variantBody("phone-wide");
    expect(body).toContain('[data-tablet="wide"] main *');
    expect(body).toMatch(
      /min-width: 60rem\) and \(min-height: 37\.5rem\) and \(orientation: landscape\) \{\s*&:where\(\[data-tablet="play"\] \*\)/,
    );
  });

  it("orders tablet classes after the landscape phone's, so they win", () => {
    expect(css.indexOf("@custom-variant phone-wide {")).toBeLessThan(
      css.indexOf("@custom-variant tablet {"),
    );
    expect(css.indexOf("@custom-variant tablet {")).toBeLessThan(
      css.indexOf("@custom-variant tablet-wide {"),
    );
  });

  it("keeps sheets out of the landscape phone layout, and at the bottom", () => {
    const modal = read("src/components/ui/Modal.astro");
    expect(variantBody("phone-wide")).toContain('[role="dialog"] *');
    expect(modal).toMatch(/justify-end/);
    expect(modal).not.toMatch(/tablet:justify-center/);
  });

  it("gives four seat cards more of the portrait column", () => {
    expect(css).toMatch(
      /@utility seat-band \{[\s\S]*?34%[\s\S]*?orientation: portrait[\s\S]*?:nth-child\(4 of \[data-seat-card\]\)[\s\S]*?42%/,
    );
    expect(games("SplitScoreboard")).toMatch(/tablet:seat-band/);
  });

  it("fits the board in its box on both axes", () => {
    for (const name of ["BoardInputPanel", "BotBoardPanel"])
      expect(games(name)).toMatch(
        /tablet:square-frame">\s*<div\s+class="relative aspect-square[^"]*tablet:w-square-fit"/,
      );
  });

  it("draws the press ring and magnifier outside the size container", () => {
    const board = games("BoardInputPanel");
    const frame = board.slice(
      board.indexOf("tablet:square-frame"),
      board.indexOf("</DartBoard>"),
    );
    expect(frame).not.toMatch(/fixed|BoardMagnifier/);
    expect(board).toMatch(
      /<\/DartBoard>\s*<\/div>\s*<\/div>\s*<span\s+class="pointer-events-none fixed[\s\S]*?<BoardMagnifier \/>/,
    );
  });

  it("centres the ready card and the trivia tools' settings instead of splitting them", () => {
    for (const path of [
      "src/components/layout/training/routines/RoutineReadyGate.astro",
      "src/components/layout/training/trivia/QuickSubtract.astro",
      "src/components/layout/training/trivia/CheckoutTrivia.astro",
    ]) {
      expect(read(path)).toMatch(/data-tablet-own/);
      expect(read(path)).toMatch(/tablet:max-w-150/);
    }
    expect(variantBody("phone-wide")).toContain("[data-tablet-own] *");
  });

  it("ends each routine card at its last row", () => {
    expect(css).toMatch(
      /@utility card-pair \{[\s\S]*?&::after \{\s*right: 0;\s*grid-row: 1 \/ calc\(\(var\(--count\) - 0\.5\) \/ 2 \+ 1\)/,
    );
    expect(read("src/pages/training/index.astro")).toMatch(
      /tablet:card-pair[\s\S]*?'--count': loading \? \$\{presetCount\} : systemRoutines\(\)\.length/,
    );
  });

  it("keeps the 501 tiles as high as their content beside the heatmap", () => {
    expect(css).toContain(
      "--grid-template-rows-stats-x01: auto auto minmax(auto, 1fr);",
    );
    expect(games("statistics/X01StatsOverview")).toContain(
      "tablet:grid-rows-stats-x01",
    );
    expect(games("statistics/X01DataQualityLine")).toContain(
      "tablet:order-3 tablet:col-span-full",
    );
  });

  it("does not stretch the best doubles above their open list", () => {
    const figures = read(
      "src/components/layout/statistics/RoutineBestFigures.astro",
    );
    expect(figures).toContain(`:class="!open && 'phone-wide:grow'"`);
    expect(figures).not.toMatch(/phone-wide:flex-1/);
  });
});
