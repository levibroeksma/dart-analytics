import { BOARD_RADII_MM } from "@lib/game/board/board-geometry.module";
import {
  binPoints,
  HEATMAP_CELL_MM,
} from "@modules/stats/sections/heatmap.module";
import { heatStamps } from "@modules/stats/sections/heatmap-density.module";
import type { LoadedReplayTurn } from "@lib/types";
import type { HeatStamp } from "@modules/types";

const BOARD_SPAN_MM = BOARD_RADII_MM.surroundOuter * 2;

/** Every located dart of `turns` as heatmap density stamps for the board canvas. */
export function replayHeatStamps(
  turns: readonly LoadedReplayTurn[],
): HeatStamp[] {
  const points = turns
    .flatMap((turn) => turn.darts)
    .flatMap(({ locationX: x, locationY: y }) =>
      x === null || y === null ? [] : [{ x, y }],
    );
  const cells = binPoints(points).map((row): [number, number, number] => [
    row.ix,
    row.iy,
    row.darts,
  ]);
  return heatStamps(
    { cellMm: HEATMAP_CELL_MM, target: null, cells },
    BOARD_SPAN_MM,
  );
}
