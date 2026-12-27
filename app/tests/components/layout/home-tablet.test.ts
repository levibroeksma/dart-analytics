import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const appRoot = fileURLToPath(new URL("../../../", import.meta.url));
const read = (path: string) => readFileSync(join(appRoot, path), "utf8");
const css = read("src/styles/global.css");
const home = read("src/pages/index.astro");

/**
 * The tablet home page (Tablet Home.html in the Design System artifact).
 * `.astro` carries no render test (D101), so the source is pinned.
 */
describe("tablet layout (static source)", () => {
  it("applies from 704 by 600 px, and only inside an opted-in page", () => {
    expect(css).toMatch(
      /@custom-variant tablet \{\s*@media \(min-width: 44rem\) and \(min-height: 37\.5rem\) \{\s*&:where\(\[data-tablet\], \[data-tablet\] \*\) \{\s*@slot;/,
    );
  });

  it("turns wide from 960 px in landscape", () => {
    expect(css).toMatch(
      /@custom-variant tablet-wide \{\s*@media \(min-width: 60rem\) and \(min-height: 37\.5rem\) and \(orientation: landscape\) \{\s*&:where\(\[data-tablet\], \[data-tablet\] \*\) \{\s*@slot;/,
    );
  });

  it("is passed from the page to the body", () => {
    expect(home).toMatch(/<AppLayout\s[^>]*\btablet\b/);
    expect(read("src/layouts/AppLayout.astro")).toMatch(
      /<BaseLayout\s[^>]*tablet=\{tablet\}/,
    );
    expect(read("src/layouts/BaseLayout.astro")).toMatch(
      /tabletMark = tablet \|\| undefined;[\s\S]*<body\s[^>]*data-tablet=\{tabletMark\}/,
    );
  });

  it.each([
    "src/pages/training/index.astro",
    "src/pages/statistics/index.astro",
    "src/pages/profile/index.astro",
  ])("%s keeps the phone layout until it has a tablet design", (path) => {
    expect(read(path)).not.toMatch(/<AppLayout[^>]*\btablet\b/);
  });

  it("moves the menu to the left edge in landscape", () => {
    expect(read("src/components/layout/BottomNav.astro")).toMatch(
      /tablet-wide:flex-col/,
    );
  });

  it("makes the menu 75% of the page height, shared evenly by the tabs", () => {
    expect(read("src/components/layout/BottomNav.astro")).toMatch(
      /tablet-wide:h-3\/4/,
    );
    const tab = read("src/components/layout/NavBtn.astro");
    expect(tab).toMatch(/\bflex-1\b/);
    expect(tab).not.toMatch(/tablet-wide:(h-|flex-none)/);
  });

  it("gives every home card a fixed cell, so none moves without an open game", () => {
    for (const name of [
      "HomeHero",
      "ResumeSessionDeck",
      "CareerTiles",
      "DailyAverageCard",
      "TrainingScheduleCard",
      "LandingHeatmapCard",
    ])
      expect(home).toMatch(
        new RegExp(
          `<${name}\\s+class="(?:phone-wide:\\S+ )*tablet:col-start-\\d+ tablet:col-end-\\d+ tablet:row-start-\\d tablet-wide:col-start-\\d tablet-wide:col-end-\\d tablet-wide:row-start-\\d tablet-wide:row-end-\\d"`,
        ),
      );
  });

  it.each(["DailyAverageCard", "LandingHeatmapCard"])(
    "%s keeps its cell on a tablet without data, and hides on a phone",
    (name) => {
      expect(read(`src/components/layout/home/${name}.astro`)).toMatch(
        /:class="!loading && [^"]+ && 'hidden tablet:flex phone-wide:flex'"/,
      );
    },
  );
});
