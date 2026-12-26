import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const appRoot = fileURLToPath(new URL("../../../", import.meta.url));
const read = (path: string) => readFileSync(join(appRoot, path), "utf8");

const TAB_PAGES = [
  "src/pages/index.astro",
  "src/pages/games/index.astro",
  "src/pages/training/index.astro",
  "src/pages/statistics/index.astro",
  "src/pages/profile/index.astro",
];

describe("ScreenHeader (static source)", () => {
  it("keeps one row height with or without a trailing action", () => {
    expect(read("src/components/layout/ScreenHeader.astro")).toMatch(
      /flex min-h-11 items-center/,
    );
  });

  it.each(TAB_PAGES)("%s opens with it, at the same top offset", (path) => {
    expect(read(path)).toMatch(
      /<AppLayout[^>]*>\s*<div\s[^>]*?class="flex flex-col gap-\d px-4 pt-2(?: (?:tablet|phone-wide)[^"]*)?"[^>]*>\s*<ScreenHeader\b/,
    );
  });
});
