import { zoneCentroid } from "@lib/game/board/board-geometry.module";
import {
  compareGroups,
  median,
  VISIT_DARTS,
} from "@modules/stats/skill-progress.module";
import type { BoardPoint } from "@lib/types";
import type {
  DoubleCountRow,
  DoubleDartRow,
  DoublesProgress,
  DoublesWindow,
  SkillComparison,
} from "@modules/types";

/** Millimetres from the centre of the intended double, or `null` without a landing point. */
function offsetOf(row: DoubleDartRow): BoardPoint | null {
  if (row.locationX === null || row.locationY === null) return null;
  const centre = zoneCentroid(row.intendedTargetNumber, "DOUBLE");
  if (centre === null) return null;
  return { x: row.locationX - centre.x, y: row.locationY - centre.y };
}

/** Hits, median distance and median drift of one group of darts; a dart without a landing point counts but is not measured. */
export function doublesWindow(rows: readonly DoubleDartRow[]): DoublesWindow {
  const offsets = rows.map(offsetOf).filter((offset) => offset !== null);
  return {
    darts: rows.length,
    hits: rows.filter((row) => row.hit).length,
    medianMm: median(offsets.map(({ x, y }) => Math.hypot(x, y))),
    driftX: median(offsets.map(({ x }) => x)),
    driftY: median(offsets.map(({ y }) => y)),
  };
}

/** The latest group of darts at doubles against the group before it; `rows` are newest first. */
export function compareDoubles(
  rows: readonly DoubleDartRow[],
): SkillComparison<DoublesWindow> {
  return compareGroups(rows, doublesWindow);
}

function sumDarts(rows: readonly DoubleCountRow[]): number {
  return rows.reduce((sum, row) => sum + row.darts, 0);
}

function dartsAndHits(rows: readonly DoubleCountRow[]) {
  return {
    darts: sumDarts(rows),
    hits: sumDarts(rows.filter((row) => row.outcome === "HIT")),
  };
}

/** The counts per double (lowest number first), per miss side and per dart in the visit. */
export function doublesCounts(
  rows: readonly DoubleCountRow[],
): Pick<DoublesProgress, "darts" | "doubles" | "misses" | "byDart"> {
  const numbers = [...new Set(rows.map((row) => row.intendedTargetNumber))];
  const missed = (outcome: DoubleCountRow["outcome"]) =>
    sumDarts(rows.filter((row) => row.outcome === outcome));
  return {
    darts: sumDarts(rows),
    doubles: numbers
      .sort((a, b) => a - b)
      .map((number) => ({
        number,
        ...dartsAndHits(
          rows.filter((row) => row.intendedTargetNumber === number),
        ),
      })),
    misses: {
      inside: missed("INSIDE"),
      outside: missed("OUTSIDE"),
      other: missed("OTHER"),
    },
    byDart: VISIT_DARTS.map((dartNumber) => ({
      dartNumber,
      ...dartsAndHits(rows.filter((row) => row.dartNumber === dartNumber)),
    })),
  };
}
