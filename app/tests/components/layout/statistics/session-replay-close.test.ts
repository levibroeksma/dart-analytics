import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * The replay brings its own close button, so a card that opens one must not
 * add a second (#1648). `.astro` carries no render test (D101), so this pins
 * the source.
 */
const source = (path: string) =>
  readFileSync(
    new URL(`../../../../src/components/layout/${path}`, import.meta.url),
    "utf8",
  );

describe("replay close button", () => {
  it("is the glass button in SessionReplay", () => {
    const replay = source("statistics/SessionReplay.astro");
    expect(replay.match(/aria-label="Close replay"/g)).toHaveLength(1);
    expect(replay).toMatch(/closeButtonClass = cn\(\s*roundButtonClass/);
    expect(replay).toMatch(/roundButtonClass =\s+"glass-button /);
  });

  it.each([
    "games/statistics/BestLegTile.astro",
    "statistics/ReplayCard.astro",
  ])("is not repeated by %s", (path) => {
    const card = source(path);
    expect(card).toContain("<SessionReplay");
    expect(card).not.toMatch(/GrowingCardClose|Close replay/);
  });
});
