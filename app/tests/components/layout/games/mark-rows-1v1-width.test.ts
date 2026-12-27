import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const appRoot = fileURLToPath(new URL("../../../../", import.meta.url));
const rows = readFileSync(
  join(appRoot, "src/components/layout/games/MarkRows.astro"),
  "utf8",
);

/**
 * In a 1v1 the "Doubles" row was wider than its column on a 390px phone, so
 * its marks stood out of line (#1645). `.astro` carries no render test (D101),
 * so the source is pinned.
 */
describe("MarkRows 1v1 row width (static source)", () => {
  it("lets the label give way instead of the marks", () => {
    expect(rows).toContain('"min-w-0 truncate text-body-sm');
    expect(rows).toMatch(/class="ml-auto flex shrink-0 gap-0\.5 opacity-40"/);
    expect(rows).toMatch(
      /class="ml-1 flex shrink-0 gap-1 tablet:ml-3 tablet:gap-1\.5"/,
    );
  });

  it("sets the label closer to the marks when there are two groups", () => {
    expect(rows).toContain("justify-between gap-1");
    expect(rows).toContain("'tracking-tight': row.opponentMarks != null");
  });
});
