import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * `Select` opens a menu over the page. `.astro` carries no render test (D101),
 * so this pins the source of what keeps its last options reachable (#1600)
 * and readable (#1588).
 */
const source = readFileSync(
  new URL("../../../src/components/forms/Select.astro", import.meta.url),
  "utf8",
);
const menuClass =
  source.match(/class="([^"]*)"\s+:data-open="open"/)?.[1].split(" ") ?? [];

describe("Select", () => {
  it("reserves room for the fixed bars below the open menu", () => {
    expect(menuClass).toContain("data-open:pb-above-bars");
  });

  it("lets taps through the reserved room, so they close the menu", () => {
    expect(menuClass).toContain("pointer-events-none");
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

  it("scrolls the menu into view once it has grown", () => {
    expect(source).toContain("@transitionend.self={reveal}");
    const onGrown = source.match(/const reveal =\s+"([^"]*)"/)?.[1] ?? "";
    expect(onGrown).toMatch(/^open && \$refs\.menu\.scrollIntoView\(/);
  });
});
