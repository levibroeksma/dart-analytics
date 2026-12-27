import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const appRoot = fileURLToPath(new URL("../../../", import.meta.url));
const read = (path: string) => readFileSync(join(appRoot, path), "utf8");
const layout = (path: string) => read(`src/components/layout/${path}.astro`);
const MAIN_PAGES = ["", "games/", "training/", "statistics/", "profile/"].map(
  (path) => `src/pages/${path}index.astro`,
);

/**
 * The bottom-menu pages on a phone on its side (Landscape Main.html in the
 * Darts Analytics Screens artifact). `.astro` carries no render test (D101),
 * so the source is pinned.
 */
describe("main pages on a phone on its side (static source)", () => {
  it.each(MAIN_PAGES)("%s opts in and keeps clear of the menu", (path) => {
    expect(read(path)).toMatch(
      /<AppLayout[^>]*\bphoneWide\b[^>]*>\s*<div\s[^>]*phone-wide:px-beside-menu/,
    );
  });

  it("passes the opt-in to the body", () => {
    expect(read("src/layouts/AppLayout.astro")).toMatch(
      /phoneWide = false[\s\S]*<BaseLayout\s[^>]*phoneWide=\{phoneWide\}/,
    );
  });

  it("applies the narrow classes under 700 px, on the same pages", () => {
    expect(read("src/styles/global.css")).toMatch(
      /@custom-variant phone-wide-narrow \{\s*@media \(orientation: landscape\) and \(35rem <= width < 43\.75rem\) and \(height < 37\.5rem\) \{\s*&:where\(\[data-phone-wide\], \[data-phone-wide\] \*\) \{\s*@slot;/,
    );
  });

  it("puts the menu on the left edge, inside the safe area", () => {
    const nav = layout("BottomNav");
    expect(nav).toMatch(/phone-wide:left-safe/);
    expect(nav).toMatch(/phone-wide:flex-col/);
  });

  it("fills the screen height with the menu, less the page padding", () => {
    const nav = layout("BottomNav");
    expect(nav).toMatch(/phone-wide:inset-y-4/);
    expect(nav).toMatch(/phone-wide:items-stretch/);
    const tab = layout("NavBtn");
    expect(tab).toMatch(/"flex min-w-0 flex-1 /);
    expect(tab).not.toMatch(/phone-wide:(h-|flex-)/);
  });

  it.each([
    ["HomeHero", "col-start-1 phone-wide:row-start-2"],
    ["TrainingScheduleCard", "col-start-2 phone-wide:row-start-1"],
    ["CareerTiles", "col-span-full phone-wide:row-start-3"],
  ])("keeps the home %s in a fixed cell above an open game", (name, cell) => {
    const home = read("src/pages/index.astro");
    expect(home).toMatch(/phone-wide:grid-home-phone/);
    expect(home).toMatch(new RegExp(`<${name}\\s+class="phone-wide:${cell} `));
  });

  it("shows the home career tiles as three columns", () => {
    const tiles = layout("home/CareerTiles");
    expect(tiles).toMatch(/"grid grid-cols-3 /);
    expect(tiles).not.toMatch(/phone-wide:grid-cols-\d/);
  });

  it("gives an open game a full row on Home and leaves no hole without one", () => {
    const home = read("src/pages/index.astro");
    expect(home).toMatch(
      /<ResumeSessionDeck class="phone-wide:col-span-full tablet:/,
    );
    for (const [name, column] of [
      ["DailyAverageCard", 1],
      ["LandingHeatmapCard", 2],
    ])
      expect(home).toMatch(
        new RegExp(
          `<${name} class="phone-wide:col-start-${column} phone-wide:h-68 tablet:`,
        ),
      );
  });

  it("shows the legend on one full-width row", () => {
    expect(read("src/components/ui/DifficultyLegend.astro")).toMatch(
      /phone-wide:flex phone-wide:h-10 phone-wide:items-center phone-wide:justify-between/,
    );
  });

  it("lists the routines in two columns with one line of steps", () => {
    expect(read("src/pages/training/index.astro")).toMatch(
      /phone-wide:grid phone-wide:grid-cols-2/,
    );
    expect(layout("training/routines/RoutineRow")).toMatch(
      /flex-wrap[^"]*phone-wide:h-5 phone-wide:overflow-hidden/,
    );
  });

  it("builds every game's statistics on the shared two columns", () => {
    const dir = "src/components/layout/games/statistics";
    const overviews = readdirSync(join(appRoot, dir)).filter((name) =>
      name.endsWith("StatsOverview.astro"),
    );
    expect(overviews).toHaveLength(10);
    for (const name of overviews)
      expect(read(`${dir}/${name}`)).toMatch(/<StatsColumns[\s>]/);
  });

  it("keeps the heatmap in view beside the figures", () => {
    expect(layout("games/statistics/GameHeatmapSection")).toMatch(
      /phone-wide:sticky phone-wide:top-2/,
    );
  });

  it("stacks Doubles and Switching", () => {
    expect(read("src/pages/statistics/index.astro")).toMatch(
      /class="flex flex-col gap-6[^"]*">\s*<RoutineDoubles \/>\s*<RoutineSwitching \/>/,
    );
  });

  it("lines the profile settings up in a label and a field column", () => {
    expect(read("src/components/forms/SettingRow.astro")).toMatch(
      /phone-wide:grid phone-wide:grid-cols-setting/,
    );
    expect(read("src/components/forms/PlayerSettingsCard.astro")).toMatch(
      /phone-wide:grid phone-wide:grid-cols-setting/,
    );
  });

  it.each(["profile/PasswordCard", "bug-report/BugReportCard"])(
    "shows %s as a full-width bar with its button on the right",
    (name) => {
      const card = layout(name);
      expect(card).toMatch(
        /<section\s+class="[^"]*phone-wide:col-span-full phone-wide:grid phone-wide:grid-cols-2/,
      );
      expect(card).toMatch(
        /<Button[^>]*class="[^"]*phone-wide:col-start-2 phone-wide:row-span-2/,
      );
    },
  );

  it("splits the filter and schedule sheets", () => {
    expect(read("src/components/ui/FilterSheet.astro")).toMatch(
      /<Modal\s[^>]*\bsplit\b/,
    );
    expect(layout("training/schedules/ScheduleFormModal")).toMatch(
      /<ExpandingModal\s[^>]*\bsplit\b/,
    );
  });
});
