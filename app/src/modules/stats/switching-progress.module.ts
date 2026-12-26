import {
  boardNeighbours,
  SECTOR_ORDER,
  zoneCentroid,
} from "@lib/game/board/board-geometry.module";
import type { BoardPoint } from "@lib/types";
import { BULL_TARGET_NUMBER } from "@modules/game/board-progression.module";
import { bedOf, sameBed } from "@modules/game/follow-the-leader-policy";
import {
  compareGroups,
  median,
  VISIT_DARTS,
} from "@modules/stats/skill-progress.module";
import type {
  RandomTargetsProgress,
  SwitchingAim,
  SwitchingAimProgress,
  SwitchingBed,
  SwitchingDartInVisit,
  SwitchingDartRow,
  SwitchingExerciseKey,
  SwitchingProgress,
  SwitchingWindow,
} from "@modules/types";

/** Every exercise whose darts count as switching. */
export const SWITCHING_EXERCISES = [
  "SWITCHING",
  "SWITCHBLADE",
  "CRICKET_NUMBERS",
  "DOUBLE_PATTERN",
  "RANDOM_TARGETS",
] as const satisfies readonly SwitchingExerciseKey[];

/** The exercises where any ring of the number counts; the treble they store as intended is not what is judged. */
const SEGMENT_EXERCISES: ReadonlySet<SwitchingExerciseKey> = new Set([
  "SWITCHING",
  "SWITCHBLADE",
  "CRICKET_NUMBERS",
]);

/** The share of a dart's throws one number needs before it is named as that dart's target. */
const NAMED_TARGET_SHARE = 0.9;

type AnyAim = SwitchingAim | "single" | "bull";

/** One dart with what it was aimed at and how it ended; `offset` is `null` when it cannot be measured. */
type JudgedDart = SwitchingDartRow & {
  aim: AnyAim;
  hit: boolean;
  offset: BoardPoint | null;
  distance: number | null;
};

function aimOf(row: SwitchingDartRow): AnyAim {
  if (SEGMENT_EXERCISES.has(row.exerciseTypeKey)) return "segment";
  if (row.intendedZoneKey === "DOUBLE") return "double";
  if (row.intendedZoneKey === "TREBLE") return "treble";
  return row.intendedTargetNumber === BULL_TARGET_NUMBER ? "bull" : "single";
}

function isHit(row: SwitchingDartRow, aim: AnyAim): boolean {
  const landed = bedOf(row);
  if (landed === null) return false;
  if (aim === "segment") {
    return (landed.number ?? BULL_TARGET_NUMBER) === row.intendedTargetNumber;
  }
  const intended =
    row.intendedZoneKey === null
      ? null
      : bedOf({
          ...row,
          hitTargetNumber: row.intendedTargetNumber,
          hitZoneKey: row.intendedZoneKey,
        });
  return intended !== null && sameBed(landed, intended);
}

/** Whether a number sits in the lower half of the board, where clockwise runs to the left. */
function isLowerHalf(number: number): boolean {
  const index = SECTOR_ORDER.indexOf(number);
  const quarter = SECTOR_ORDER.length / 4;
  return index > quarter && index < 3 * quarter;
}

/** Millimetres off the middle line of a segment, positive to the thrower's right; at 6 and 11 positive is clockwise. */
function sidewaysOf(number: number, point: BoardPoint): number | null {
  const middle = zoneCentroid(number, "TREBLE");
  if (middle === null) return null;
  const clockwise =
    (point.y * middle.x - point.x * middle.y) / Math.hypot(middle.x, middle.y);
  return isLowerHalf(number) ? -clockwise : clockwise;
}

/** How far a dart landed off its target: sideways for a segment, both ways for a bed or the bull. */
function offsetOf(row: SwitchingDartRow, aim: AnyAim): BoardPoint | null {
  if (row.locationX === null || row.locationY === null) return null;
  const point = { x: row.locationX, y: row.locationY };
  const number = row.intendedTargetNumber;
  if (number === BULL_TARGET_NUMBER) return point;
  if (aim === "segment") {
    const x = sidewaysOf(number, point);
    return x === null ? null : { x, y: 0 };
  }
  const centre = zoneCentroid(number, aim === "double" ? "DOUBLE" : "TREBLE");
  return centre && { x: point.x - centre.x, y: point.y - centre.y };
}

function judge(row: SwitchingDartRow): JudgedDart {
  const aim = aimOf(row);
  const offset = aim === "single" ? null : offsetOf(row, aim);
  const measured = row.intendedTargetNumber !== BULL_TARGET_NUMBER;
  return {
    ...row,
    aim,
    hit: isHit(row, aim),
    offset,
    distance: offset && measured ? Math.hypot(offset.x, offset.y) : null,
  };
}

function dartsAndHits(darts: readonly JudgedDart[]) {
  return { darts: darts.length, hits: darts.filter(({ hit }) => hit).length };
}

/** Hits, landed trebles and median distance of a group; the bull has no middle line, so it is not measured. */
function switchingWindow(darts: readonly JudgedDart[]): SwitchingWindow {
  return {
    ...dartsAndHits(darts),
    medianMm: median(
      darts.map(({ distance }) => distance).filter((mm) => mm !== null),
    ),
    trebles: darts.filter(
      ({ hit, hitZoneKey }) => hit && hitZoneKey === "TREBLE",
    ).length,
  };
}

function groupBy<Key>(
  darts: readonly JudgedDart[],
  keyOf: (dart: JudgedDart) => Key,
): Map<Key, JudgedDart[]> {
  const groups = new Map<Key, JudgedDart[]>();
  for (const dart of darts) {
    const key = keyOf(dart);
    const group = groups.get(key);
    if (group) group.push(dart);
    else groups.set(key, [dart]);
  }
  return groups;
}

/** The number nearly all of these darts were aimed at, else `null`. */
function namedTarget(darts: readonly JudgedDart[]): number | null {
  const byNumber = groupBy(darts, (dart) => dart.intendedTargetNumber);
  for (const [number, group] of byNumber) {
    if (group.length >= NAMED_TARGET_SHARE * darts.length) return number;
  }
  return null;
}

function dartInVisit(
  darts: readonly JudgedDart[],
  dartNumber: number,
): SwitchingDartInVisit {
  const thrown = darts.filter((dart) => dart.dartNumber === dartNumber);
  return { dartNumber, ...dartsAndHits(thrown), target: namedTarget(thrown) };
}

function sidesOf(
  number: number,
  darts: readonly JudgedDart[],
): SwitchingBed["sides"] {
  if (darts[0]?.aim !== "segment" || number === BULL_TARGET_NUMBER) return null;
  const side = (neighbour: number) => ({
    number: neighbour,
    misses: darts.filter((dart) => bedOf(dart)?.number === neighbour).length,
  });
  const [anticlockwise, clockwise] = boardNeighbours(number);
  return isLowerHalf(number)
    ? { left: side(clockwise), right: side(anticlockwise) }
    : { left: side(anticlockwise), right: side(clockwise) };
}

function switchingBed(
  number: number,
  darts: readonly JudgedDart[],
): SwitchingBed {
  const offsets = darts.map(({ offset }) => offset).filter((o) => o !== null);
  const x = median(offsets.map((offset) => offset.x));
  const y = median(offsets.map((offset) => offset.y));
  return {
    number,
    ...dartsAndHits(darts),
    drift: x === null || y === null ? null : { x, y },
    sides: sidesOf(number, darts),
  };
}

/** The hits of every visit of exactly three darts. */
function hitsPerFullVisit(darts: readonly JudgedDart[]): number[] {
  return [...groupBy(darts, (dart) => dart.visitKey).values()]
    .filter((visit) => visit.length === VISIT_DARTS.length)
    .map((visit) => dartsAndHits(visit).hits);
}

const isRandomTargets = (dart: JudgedDart) =>
  dart.exerciseTypeKey === "RANDOM_TARGETS";

/** Three-dart visits by their number of hits; Random Targets mixes aims in a visit and is left out. */
function visitsByHits(darts: readonly JudgedDart[]): number[] | null {
  const hits = hitsPerFullVisit(darts.filter((dart) => !isRandomTargets(dart)));
  if (hits.length === 0) return null;
  return [0, ...VISIT_DARTS].map(
    (count) => hits.filter((value) => value === count).length,
  );
}

function aimProgress(darts: readonly JudgedDart[]): SwitchingAimProgress {
  const byNumber = groupBy(darts, (dart) => dart.intendedTargetNumber);
  return {
    darts: darts.length,
    ...compareGroups(darts, switchingWindow),
    byDart: VISIT_DARTS.map((dartNumber) => dartInVisit(darts, dartNumber)),
    beds: [...byNumber]
      .sort(([a], [b]) => a - b)
      .map(([number, group]) => switchingBed(number, group)),
    visits: visitsByHits(darts),
  };
}

function randomTargets(darts: readonly JudgedDart[]): RandomTargetsProgress {
  const own = darts.filter(isRandomTargets);
  const visits = hitsPerFullVisit(own);
  const at = (aim: AnyAim) => dartsAndHits(own.filter((d) => d.aim === aim));
  return {
    single: at("single"),
    bull: at("bull"),
    visits: visits.length,
    fullVisits: visits.filter((hits) => hits === VISIT_DARTS.length).length,
  };
}

/** The Switching section from every switching dart, newest first; each aim is judged on its own. */
export function switchingProgress(
  rows: readonly SwitchingDartRow[],
): SwitchingProgress {
  const darts = rows.map(judge);
  const of = (aim: SwitchingAim) =>
    aimProgress(darts.filter((dart) => dart.aim === aim));
  return {
    segment: of("segment"),
    double: of("double"),
    treble: of("treble"),
    randomTargets: randomTargets(darts),
  };
}
