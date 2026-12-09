import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * The heatmap follows the Score Training "Heatmap" card in Stats.dc.html:
 * the blue (accent) board under the density canvas, and while loading the
 * same board with a pulsing disc over it. `.astro` carries no render test
 * (D101), so this pins the source by extracted values.
 */
const read = (path: string) =>
  readFileSync(new URL(`../../../src/${path}`, import.meta.url), "utf8");

const heatmap = read("components/ui/StatsDensityHeatmap.astro");
const section = read(
  "components/layout/games/statistics/GameHeatmapSection.astro",
);

const has = (src: string, needle: string) => src.includes(needle);
const capture = (src: string, re: RegExp) => src.match(re)?.[1] ?? null;
const openingTag = (src: string, name: string) => {
  const start = src.indexOf(`<${name}`);
  return start === -1 ? null : src.slice(start, src.indexOf(">", start) + 1);
};

describe("StatsDensityHeatmap", () => {
  it("always draws on the blue accent board", () =>
    expect(capture(heatmap, /cn\("([^"]*)"/)?.split(" ")).toContain(
      "dartboard-accent",
    ));

  it("takes a loading expression", () =>
    expect(has(heatmap, "loadingExpr?: string;")).toBe(true));

  it("pulses a disc over the board while loading", () =>
    expect(
      capture(heatmap, /class="([^"]*animate-pulse[^"]*)"/)?.split(" "),
    ).toEqual(
      expect.arrayContaining([
        "absolute",
        "inset-0",
        "rounded-full",
        "bg-foreground/10",
      ]),
    ));

  it("hides the density canvas while loading", () =>
    expect(has(openingTag(heatmap, "canvas") ?? "", "x-show={hideWhile}")).toBe(
      true,
    ));
});

describe("GameHeatmapSection", () => {
  it("titles the card in the display card-title type", () =>
    expect(capture(section, /<h2 class="([^"]*)">Heatmap<\/h2>/)).toBe(
      "font-display text-card-title",
    ));

  it("hands loading to the heatmap instead of a separate dimmed board", () => {
    expect(
      has(
        openingTag(section, "StatsDensityHeatmap") ?? "",
        'loadingExpr="loading"',
      ),
    ).toBe(true);
    expect(has(section, "DartBoard")).toBe(false);
  });
});

describe("heatmap callers", () => {
  it.each([
    "components/layout/home/LandingHeatmapCard.astro",
    "components/layout/statistics/SessionReplay.astro",
  ])("%s leaves the board colours to the component", (path) => {
    const src = read(path);
    const start = src.indexOf("<StatsDensityHeatmap");
    const tag = src.slice(start, src.indexOf("/>", start));
    expect(has(tag, "dartboard-accent")).toBe(false);
  });
});
