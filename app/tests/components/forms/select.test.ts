import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * `Select` opens a menu over the page. `.astro` carries no render test (D101),
 * so this pins the source of what keeps it readable (#1588) and hands it to
 * `selectMenu()`, whose own test covers its last options (#1600).
 */
const source = readFileSync(
  new URL("../../../src/components/forms/Select.astro", import.meta.url),
  "utf8",
);
describe("Select", () => {
  it("opens and closes through selectMenu(), which puts it over the page", () => {
    expect(source).toContain("selectMenu(${JSON.stringify(options)})");
    expect(source).toContain('@click="toggleMenu()"');
    expect(source).toMatch(/x-ref="menu"/);
    expect(source).toMatch(/x-ref="list"/);
    expect(source).not.toMatch(/open = /);
  });

  it("puts the list above the bar when it opens upward", () => {
    expect(source).toContain("group-data-up:flex-col-reverse");
  });

  it("covers what is behind the open menu, until it has collapsed (#1588)", () => {
    const panel = source.match(/class="(inset-well [^"]*)"/)?.[1].split(" ");
    expect(panel).toEqual(
      expect.arrayContaining([
        "group-data-open:bg-surface",
        "transition-colors",
        "duration-0",
        "delay-250",
        "group-data-open:delay-0",
      ]),
    );
  });
});
