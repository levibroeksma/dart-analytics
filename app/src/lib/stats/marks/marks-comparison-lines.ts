import {
  meanTile,
  ratioTile,
  withTone,
} from "@lib/stats/sections/comparison-tile";
import type { MarksComparison, TonedTile } from "@lib/types";

const NO_DARTS = "No darts yet";

/** The four Marks comparison tiles: marks per round, darts to close out, wasted darts and 1v1 win rate, each with its change once both periods reach `MIN_TARGET_SAMPLE`, coloured by direction (fewer darts to close out and wasted darts are better). */
export function marksComparisonTiles(c: MarksComparison): TonedTile[] {
  return [
    withTone(meanTile("Marks per round", c.mpr, NO_DARTS, 2), "higher"),
    withTone(
      meanTile("Darts to close out", c.close, "No close-outs yet", 1),
      "lower",
    ),
    withTone(ratioTile("Wasted darts", c.wasted, NO_DARTS), "lower"),
    withTone(
      ratioTile(
        "Win rate",
        c.wins,
        c.mpr.current.whole === 0 ? NO_DARTS : "Solo games only",
      ),
      "higher",
    ),
  ];
}

/** The 1v1 points-per-round tile, or none when the period has no 1v1 darts. */
export function pointsTiles(c: MarksComparison): TonedTile[] {
  if (c.ppr.current.whole === 0) return [];
  return [withTone(meanTile("Points per round", c.ppr, NO_DARTS, 1), "higher")];
}
