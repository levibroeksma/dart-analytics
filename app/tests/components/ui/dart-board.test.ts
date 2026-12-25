import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * The accent board's segment colours are see-through, so the board draws an
 * opaque disc behind them: nothing behind the card may show through (#1650).
 * `.astro` carries no render test (D101), so this pins the source.
 */
const read = (path: string) =>
  readFileSync(new URL(`../../../src/${path}`, import.meta.url), "utf8");
const board = read("components/ui/DartBoard.astro");
const css = read("styles/global.css");

describe("DartBoard base", () => {
  it("draws the disc behind every segment, out to the double ring", () => {
    const disc = board.match(/<circle[^>]*class="board-base[^>]*>/)?.[0] ?? "";
    expect(disc).toContain('r="169"');
    expect(board.indexOf(disc)).toBeLessThan(
      board.indexOf("BOARD_SEGMENTS.map"),
    );
  });

  it("leaves pointer input to the segments", () =>
    expect(board).toMatch(/class="board-base pointer-events-none"/));

  it("fills the disc with the opaque surface colour", () => {
    expect(css).toMatch(
      /\.dartboard-group \.board-base \{\s+fill: var\(--surface\);/,
    );
    expect(css.match(/^\s+--surface: (oklch\([^)]*\));/m)?.[1]).not.toContain(
      "/",
    );
  });
});
