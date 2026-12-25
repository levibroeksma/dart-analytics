import { zoneCentroid } from "@lib/game/board/board-geometry.module";
import { DOUBLES_GROUP_DARTS, DOUBLES_VERDICT_MM } from "@lib/stats/constants";
import type { BoardPoint } from "@lib/types";
import type {
  DoubleCountRow,
  DoubleDartRow,
  DoublesProgress,
  DoublesVerdict,
  DoublesWindow,
} from "@modules/types";

/** The darts of a visit, first to third. */
const VISIT_DARTS = [1, 2, 3] as const;

function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 === 1
    ? sorted[middle]!
    : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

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

function verdictOf(
  latest: DoublesWindow,
  previous: DoublesWindow,
): DoublesVerdict | null {
  if (latest.medianMm === null || previous.medianMm === null) return null;
  const closer = previous.medianMm - latest.medianMm;
  if (closer >= DOUBLES_VERDICT_MM) return "BETTER";
  return closer <= -DOUBLES_VERDICT_MM ? "WORSE" : "SAME";
}

/**
 * The latest group of darts at doubles against the group before it. `rows`
 * are newest first; below two full groups every row is the latest group and
 * there is nothing to compare with.
 */
export function compareDoubles(
  rows: readonly DoubleDartRow[],
): Pick<DoublesProgress, "latest" | "previous" | "verdict"> {
  if (rows.length < 2 * DOUBLES_GROUP_DARTS) {
    return { latest: doublesWindow(rows), previous: null, verdict: null };
  }
  const latest = doublesWindow(rows.slice(0, DOUBLES_GROUP_DARTS));
  const previous = doublesWindow(
    rows.slice(DOUBLES_GROUP_DARTS, 2 * DOUBLES_GROUP_DARTS),
  );
  return { latest, previous, verdict: verdictOf(latest, previous) };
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
