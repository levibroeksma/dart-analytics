import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const appRoot = fileURLToPath(new URL("../../../", import.meta.url));
const read = (path: string) => readFileSync(join(appRoot, path), "utf8");

const SUB_PAGES = [
  ["src/pages/training/schedules/index.astro", "/training"],
  ["src/pages/training/schedules/new/index.astro", "/training/schedules"],
  ["src/pages/training/schedules/edit/index.astro", "/training/schedules"],
  ["src/pages/training/routines/edit/index.astro", "/training"],
];

describe("PageHeader on the training sub-pages (static source, #1612)", () => {
  it.each(SUB_PAGES)("%s opens with it, back to %s", (path, backHref) => {
    const src = read(path);
    expect(src).toMatch(
      new RegExp(
        `<AppLayout[^>]*>\\s*<div\\s[^>]*>\\s*<PageHeader\\s+backHref="${backHref}"`,
      ),
    );
    expect(src).not.toMatch(/<h1\b/);
  });
});
