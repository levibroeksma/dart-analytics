import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { FILTER_SHEET_GROUPS } from "@lib/game/games-filter";
import { EXERCISE_FILTER_GROUPS } from "@lib/training/routines/exercise-filter";

const appRoot = fileURLToPath(new URL("../../../", import.meta.url));
const read = (path: string) => readFileSync(join(appRoot, path), "utf8");
const layout = (path: string) => read(`src/components/layout/${path}.astro`);
const TRAINING = [
  "routines/detail",
  "routines/edit",
  "schedules",
  "schedules/new",
  "schedules/edit",
].map((path) => `src/pages/training/${path}/index.astro`);

/**
 * Setup, login, routine and schedule pages and the opened cards on a phone on
 * its side (Landscape Setup.html in the Darts Analytics Screens artifact).
 * `.astro` carries no render test (D101), so the source is pinned.
 */
describe("other pages on a phone on its side (static source)", () => {
  it.each([
    ...TRAINING,
    "src/components/layout/games/setup/GameSetupPage.astro",
  ])("%s opts in and keeps clear of the menu", (path) => {
    expect(read(path)).toMatch(
      /<AppLayout[^>]*\bphoneWide\b[\s\S]*phone-wide:px-beside-menu/,
    );
  });

  it("opts the login page in, which has no menu", () => {
    expect(read("src/pages/login/index.astro")).toMatch(
      /<\w+Layout[^>]*\bphoneWide\b/,
    );
  });

  it("keeps the slide to start in the right column on every setup", () => {
    expect(layout("games/setup/SetupShell")).toMatch(
      /<SlideToStart[^>]*phone-wide:static phone-wide:col-start-2 phone-wide:row-start-3/,
    );
  });

  it("opens the rules card by the side the phone is on", () => {
    expect(read("src/components/ui/InfoSection.astro")).toContain(
      'x-data="rulesCard()"',
    );
  });

  it("puts Skill, Order and the buttons in the filter sheet's right column", () => {
    const sheet = read("src/components/ui/FilterSheet.astro");
    expect(sheet).toMatch(
      /groups\.slice\(-2\)\}\s*class="phone-wide:col-start-2/,
    );
    expect(sheet).toMatch(
      /<FilterSheetActions[^>]*phone-wide:col-start-2 phone-wide:row-start-3/,
    );
    for (const groups of [FILTER_SHEET_GROUPS, EXERCISE_FILTER_GROUPS])
      expect(groups.slice(-2).map((group) => group.label)).toEqual([
        "Skill",
        "Order",
      ]);
  });

  it.each(["ScheduleEditor", "ScheduleFormModal"])(
    "shows the week beside the picked day's routines in %s",
    (name) => {
      expect(layout(`training/schedules/${name}`)).toMatch(
        /phone-wide:grid-cols-2[^>]*>\s*<ScheduleWeekList[^>]*\/>\s*<ScheduleDayRoutines/,
      );
    },
  );

  it.each([
    "training/routines/RoutineDetailLoading",
    "statistics/ReplayLoading",
    "training/schedules/ScheduleListLoading",
    "training/schedules/ScheduleWeekPreview",
    "training/schedules/RoutineOptionsLoading",
  ])("%s draws loading blocks", (path) => {
    const source = layout(path);
    expect(source).toMatch(
      /aria-hidden="true"[\s\S]*animate-pulse|<LoadingBar/,
    );
  });

  it("gives an open replay no scroll and the board its own column", () => {
    const replay = layout("statistics/SessionReplay");
    expect(replay).toMatch(/phone-wide:replay-panes/);
    expect(replay).toMatch(/phone-wide:col-start-2 phone-wide:row-span-full/);
    for (const host of [
      "statistics/ReplayCard",
      "games/statistics/BestLegTile",
    ])
      expect(layout(host)).toMatch(
        /openClass="[^"]*phone-wide:overflow-hidden/,
      );
  });
});
