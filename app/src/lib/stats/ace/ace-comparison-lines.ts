import { ratioTile, withTone } from "@lib/stats/sections/comparison-tile";
import type { AceComparison, TonedTile } from "@lib/types";

/** The three Ace comparison tiles: target hit rate, drift (the largest miss direction's share) and near miss share, each with its change in points once both periods reach `MIN_TARGET_SAMPLE`, coloured by direction: less drift is better. */
export function aceComparisonTiles(comparison: AceComparison): TonedTile[] {
  const { direction } = comparison.drift;
  const noMisses =
    comparison.hit.current.whole === 0 ? "No darts yet" : "No misses yet";
  return [
    withTone(
      ratioTile("Target hit rate", comparison.hit, "No darts yet"),
      "higher",
    ),
    withTone(
      ratioTile(
        "Drift",
        comparison.drift,
        noMisses,
        direction === null ? "" : `${direction} `,
      ),
      "lower",
    ),
    withTone(ratioTile("Near miss share", comparison.near, noMisses), "higher"),
  ];
}
