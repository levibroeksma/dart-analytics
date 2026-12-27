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

const disc = board.match(/<circle\s+r="169"[^>]*>/)?.[0] ?? "";

describe("DartBoard base", () => {
  it("draws the disc behind every segment, out to the double ring", () => {
    expect(disc).not.toBe("");
    expect(board.indexOf(disc)).toBeLessThan(
      board.indexOf('class="dartboard-group"'),
    );
  });

  it("fills it with the surface colour and leaves pointer input to the segments", () =>
    expect(
      disc
        .match(/class="([^"]*)"/)?.[1]
        .split(" ")
        .sort(),
    ).toEqual(["fill-surface", "pointer-events-none"]));

  it("has an opaque surface colour", () => {
    const surface = css.match(/^\s+--surface: (oklch\([^)]*\));/m)?.[1];
    expect(surface).toBeDefined();
    expect(surface).not.toContain("/");
  });
});

/**
 * Some browsers give `transparent` a hue of 0 when mixing in oklch, which
 * turned the accent blue segments purple on a tablet. Oklab has no hue.
 */
describe("accent board colours", () => {
  const palette = css.match(
    /^ {2}\.dartboard-accent \{([\s\S]*?)^ {2}\}/m,
  )?.[1];

  it("mixes the light segments with transparent in oklab", () =>
    expect(
      palette
        ?.match(/--dartboard-single-light: ([^;]*);/)?.[1]
        .replace(/\s+/g, " "),
    ).toBe("color-mix( in oklab, var(--accent) 35%, transparent )"));
});
