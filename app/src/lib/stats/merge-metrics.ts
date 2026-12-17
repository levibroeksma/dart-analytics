import { addFivesMetrics } from "@modules/stats/sections/fives.module";
import { addEliminationMetrics } from "@modules/stats/sections/elimination.module";
import { addMarksMetrics } from "@modules/stats/sections/marks.module";
import type {
  Bucket,
  ChunkWindow,
  CivilDate,
  ServerSectionId,
  ServerSectionMetrics,
} from "./types";
import type {
  Bobs27SurvivalGroupMetrics,
  MissDirectionEntry,
} from "@modules/types";

/**
 * `instant`'s wall-clock date and time in `tz`, read through
 * `Intl.DateTimeFormat` rather than a fixed-offset table — correct across a
 * DST transition by construction.
 */
function zonedParts(
  instant: Date,
  tz: string,
): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
} {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const map: Record<string, string> = {};
  for (const part of formatter.formatToParts(instant)) {
    if (part.type !== "literal") map[part.type] = part.value;
  }
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour) % 24,
    minute: Number(map.minute),
    second: Number(map.second),
  };
}

/** `instant`'s calendar date in `tz`. */
export function civilOf(instant: Date, tz: string): CivilDate {
  const parts = zonedParts(instant, tz);
  return { year: parts.year, month: parts.month, day: parts.day };
}

/**
 * The UTC instant of `civil`'s local midnight in `tz`. Two passes of
 * "format the guess, correct by the difference" converge even across a DST
 * jump, since the offset changes by at most a few hours and the first pass
 * already lands within one such jump of the target. Where a DST jump skips
 * midnight itself (America/Santiago, America/Havana), the day starts at the
 * first instant after the gap, as Postgres `date_trunc` has it.
 */
export function utcForZonedMidnight(civil: CivilDate, tz: string): Date {
  const desiredMs = Date.UTC(civil.year, civil.month - 1, civil.day);
  let guessMs = desiredMs;
  for (let pass = 0; pass < 2; pass += 1) {
    const diff = desiredMs - localWallMs(new Date(guessMs), tz);
    if (diff === 0) break;
    guessMs += diff;
  }
  const short = desiredMs - localWallMs(new Date(guessMs), tz);
  return new Date(short > 0 ? guessMs + short : guessMs);
}

/** `instant`'s local wall-clock time in `tz`, read as if it were UTC. */
function localWallMs(instant: Date, tz: string): number {
  const parts = zonedParts(instant, tz);
  return Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
}

/** `civil` moved by `days` calendar days. */
export function addDaysCivil(civil: CivilDate, days: number): CivilDate {
  const ms =
    Date.UTC(civil.year, civil.month - 1, civil.day) + days * 86_400_000;
  const date = new Date(ms);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}

function addMonthsCivil(civil: CivilDate, months: number): CivilDate {
  const total = civil.year * 12 + (civil.month - 1) + months;
  const year = Math.floor(total / 12);
  return { year, month: total - year * 12 + 1, day: 1 };
}

function startOfMonthCivil(civil: CivilDate): CivilDate {
  return { year: civil.year, month: civil.month, day: 1 };
}

function isoWeekdayOfCivil(civil: CivilDate): number {
  const day = new Date(
    Date.UTC(civil.year, civil.month - 1, civil.day),
  ).getUTCDay();
  return day === 0 ? 7 : day;
}

function startOfWeekCivil(civil: CivilDate): CivilDate {
  return addDaysCivil(civil, -(isoWeekdayOfCivil(civil) - 1));
}

type ChunkUnit = "day" | "week" | "month";

/** `day`/`week` chunk at their own unit; every other bucket (`month`, `none`, `year`) chunks by calendar month. */
function chunkUnitOf(bucket: Bucket): ChunkUnit {
  if (bucket === "day" || bucket === "week") return bucket;
  return "month";
}

function startOfUnitCivil(unit: ChunkUnit, civil: CivilDate): CivilDate {
  if (unit === "day") return civil;
  if (unit === "week") return startOfWeekCivil(civil);
  return startOfMonthCivil(civil);
}

function nextUnitCivil(unit: ChunkUnit, civil: CivilDate): CivilDate {
  if (unit === "day") return addDaysCivil(civil, 1);
  if (unit === "week") return addDaysCivil(civil, 7);
  return addMonthsCivil(civil, 1);
}

/** One window clipped to `[fromInstant, toInstant)`, or `null` once clipping leaves nothing. */
function clipWindow(
  windowStart: Date,
  windowEnd: Date,
  fromInstant: Date,
  toInstant: Date,
): ChunkWindow | null {
  const from =
    windowStart.getTime() < fromInstant.getTime() ? fromInstant : windowStart;
  const to = windowEnd.getTime() > toInstant.getTime() ? toInstant : windowEnd;
  if (from.getTime() >= to.getTime()) return null;
  return { from: from.toISOString(), to: to.toISOString() };
}

/**
 * The chunk windows a server section's `[from, to)` splits into for chunked,
 * per-window caching (`00-Overview.md` §4, phase-3 decision 2): the bucket
 * unit itself for `day`/`week`/`month`, calendar months in `tz` for
 * `none`/`year` (a `year` view is a client regroup of its months,
 * `regroupMonthsIntoYears`). Every boundary is local midnight in `tz`, so it
 * is correct across a DST transition. The first and last windows are clipped
 * to the requested `from`/`to`; isomorphic and pure.
 */
export function chunkWindows(
  from: string,
  to: string,
  bucket: Bucket,
  tz: string,
): ChunkWindow[] {
  const fromInstant = new Date(from);
  const toInstant = new Date(to);
  const unit = chunkUnitOf(bucket);

  let cursorCivil = startOfUnitCivil(unit, civilOf(fromInstant, tz));
  let cursorUtc = utcForZonedMidnight(cursorCivil, tz);

  const windows: ChunkWindow[] = [];
  while (cursorUtc.getTime() < toInstant.getTime()) {
    const nextCivil = nextUnitCivil(unit, cursorCivil);
    const nextUtc = utcForZonedMidnight(nextCivil, tz);

    const window = clipWindow(cursorUtc, nextUtc, fromInstant, toInstant);
    if (window !== null) windows.push(window);

    cursorCivil = nextCivil;
    cursorUtc = nextUtc;
  }

  return windows;
}

/** The local-midnight start, in `tz`, of the day, Monday-started week, month or year holding `instant`. */
export function zonedUnitStart(
  instant: string,
  unit: ChunkUnit | "year",
  tz: string,
): Date {
  const civil = civilOf(new Date(instant), tz);
  const start =
    unit === "year"
      ? { year: civil.year, month: 1, day: 1 }
      : startOfUnitCivil(unit, civil);
  return utcForZonedMidnight(start, tz);
}

/** Whether `instant` is the local-midnight start of its own `bucket` chunk unit in `tz`. */
export function isChunkStart(
  instant: string,
  bucket: Bucket,
  tz: string,
): boolean {
  return (
    zonedUnitStart(instant, chunkUnitOf(bucket), tz).toISOString() === instant
  );
}

/** The calendar-year window in `tz` containing `instant` — the year a `year`-bucket regroup keys its months by. */
export function zonedYearWindow(instant: string, tz: string): ChunkWindow {
  const civil = civilOf(new Date(instant), tz);
  const start = utcForZonedMidnight({ year: civil.year, month: 1, day: 1 }, tz);
  const end = utcForZonedMidnight(
    { year: civil.year + 1, month: 1, day: 1 },
    tz,
  );
  return { from: start.toISOString(), to: end.toISOString() };
}

function unionKeys(
  a: Record<string, unknown>,
  b: Record<string, unknown>,
): string[] {
  return Array.from(new Set([...Object.keys(a), ...Object.keys(b)]));
}

/** Sums two same-shaped numeric records key by key, key sets unioned and a missing key read as `0`. */
function mergeCounts<T extends Record<string, number>>(a: T, b: T): T {
  const result: Record<string, number> = {};
  for (const key of unionKeys(a, b)) {
    result[key] = (a[key] ?? 0) + (b[key] ?? 0);
  }
  return result as T;
}

/** Merges two records key by key, key sets unioned: a key missing on one side reads as `empty` before `merge`. */
function mergeByKey<V>(
  a: Record<string, V>,
  b: Record<string, V>,
  empty: V,
  merge: (left: V, right: V) => V,
): Record<string, V> {
  const result: Record<string, V> = {};
  for (const key of unionKeys(a, b)) {
    result[key] = merge(a[key] ?? empty, b[key] ?? empty);
  }
  return result;
}

/** Sums two records of same-shaped numeric leaves, one level deep (`checkout-rate`, `double-performance`, `bust-rate`, `ladder-progress.targets`). */
function mergeCountRecord<V extends Record<string, number>>(
  a: Record<string, V>,
  b: Record<string, V>,
): Record<string, V> {
  return mergeByKey(a, b, {} as V, mergeCounts);
}

/**
 * Sums two records of `mergeCountRecord` records, two levels deep: outer
 * `startingRemaining`/inner route label (`checkout-path`), outer
 * `configGroupKey`/inner aim (`atc-darts-per-target`, phase-4 decision 13).
 */
function mergeNestedCountRecord<V extends Record<string, number>>(
  a: Record<string, Record<string, V>>,
  b: Record<string, Record<string, V>>,
): Record<string, Record<string, V>> {
  return mergeByKey(a, b, {}, mergeCountRecord);
}

/** Merges two records key by key: a key on one side only keeps that side's value as is; a key on both goes through `merge`. */
function mergePresentSides<V>(
  a: Record<string, V>,
  b: Record<string, V>,
  merge: (left: V, right: V) => V,
): Record<string, V> {
  const result: Record<string, V> = {};
  for (const key of unionKeys(a, b)) {
    const left = a[key];
    const right = b[key];
    result[key] =
      left === undefined
        ? right!
        : right === undefined
          ? left
          : merge(left, right);
  }
  return result;
}

/** `maxTarget` merges by `max`, with `null` as the identity (phase-3 decision 3). */
function mergeMaxTarget(a: number | null, b: number | null): number | null {
  if (a === null) return b;
  if (b === null) return a;
  return Math.max(a, b);
}

/** A `MissDirectionEntry`'s composite key: the (sector, radial) pair two chunks must match on to be the same slice. */
function missEntryKey(entry: MissDirectionEntry): string {
  return `${entry.sector}:${entry.radial}`;
}

/** Sums two aims' missed-dart entry lists by `(sector, radial)`, never double-counting or dropping a key only one side has. */
function mergeMissEntries(
  a: readonly MissDirectionEntry[],
  b: readonly MissDirectionEntry[],
): MissDirectionEntry[] {
  const totals = new Map<string, MissDirectionEntry>();
  for (const entry of [...a, ...b]) {
    const key = missEntryKey(entry);
    const existing = totals.get(key);
    totals.set(key, {
      sector: entry.sector,
      radial: entry.radial,
      darts: (existing?.darts ?? 0) + entry.darts,
    });
  }
  return Array.from(totals.values());
}

/** `miss-direction`'s per-aim entry lists, merged by `(target, sector, radial)` (phase-4 decision 7). */
function mergeMissDirection(
  a: ServerSectionMetrics["miss-direction"],
  b: ServerSectionMetrics["miss-direction"],
): ServerSectionMetrics["miss-direction"] {
  return mergeByKey(a, b, [], mergeMissEntries);
}

/** One `scoreAfter` target's counts: `runs`/`sum` add, `min`/`max` merge to the smaller/larger side (phase-4 decision 15). */
function mergeScoreAfterEntry(
  a: { runs: number; sum: number; min: number; max: number },
  b: { runs: number; sum: number; min: number; max: number },
): { runs: number; sum: number; min: number; max: number } {
  return {
    runs: a.runs + b.runs,
    sum: a.sum + b.sum,
    min: Math.min(a.min, b.min),
    max: Math.max(a.max, b.max),
  };
}

function mergeScoreAfter(
  a: Bobs27SurvivalGroupMetrics["scoreAfter"],
  b: Bobs27SurvivalGroupMetrics["scoreAfter"],
): Bobs27SurvivalGroupMetrics["scoreAfter"] {
  return mergePresentSides(a, b, mergeScoreAfterEntry);
}

/** One config group's Bob's 27 survival counts: everything additive except `scoreAfter`'s `min`/`max` (phase-4 decision 15). */
function mergeBobs27Group(
  a: Bobs27SurvivalGroupMetrics,
  b: Bobs27SurvivalGroupMetrics,
): Bobs27SurvivalGroupMetrics {
  return {
    runs: a.runs + b.runs,
    completed: a.completed + b.completed,
    reached: mergeCounts(a.reached, b.reached),
    died: mergeCounts(a.died, b.died),
    scoreAfter: mergeScoreAfter(a.scoreAfter, b.scoreAfter),
  };
}

/** `bobs27-survival`'s outer `configGroupKey` level, folding each group with `mergeBobs27Group`. */
function mergeBobs27Survival(
  a: ServerSectionMetrics["bobs27-survival"],
  b: ServerSectionMetrics["bobs27-survival"],
): ServerSectionMetrics["bobs27-survival"] {
  return mergePresentSides(a, b, mergeBobs27Group);
}

/** `shanghai-count`'s three additive fields: `sessions`, `shanghais` and the `byRound` histogram (phase-4 decision 12). */
function mergeShanghaiCount(
  a: ServerSectionMetrics["shanghai-count"],
  b: ServerSectionMetrics["shanghai-count"],
): ServerSectionMetrics["shanghai-count"] {
  return {
    sessions: a.sessions + b.sessions,
    shanghais: a.shanghais + b.shanghais,
    byRound: mergeCounts(a.byRound, b.byRound),
  };
}

/** `training-result`'s per-group `sessions`/`total` sum and `best` takes the max (#738). */
function mergeTrainingResult(
  a: ServerSectionMetrics["training-result"],
  b: ServerSectionMetrics["training-result"],
): ServerSectionMetrics["training-result"] {
  const result: ServerSectionMetrics["training-result"] = { ...a };
  for (const [group, entry] of Object.entries(b)) {
    const existing = result[group];
    result[group] = existing
      ? {
          sessions: existing.sessions + entry.sessions,
          total: existing.total + entry.total,
          best: Math.max(existing.best, entry.best),
        }
      : entry;
  }
  return result;
}

function mergeLadderProgress(
  a: ServerSectionMetrics["ladder-progress"],
  b: ServerSectionMetrics["ladder-progress"],
): ServerSectionMetrics["ladder-progress"] {
  return {
    targets: mergeCountRecord(a.targets, b.targets),
    maxTarget: mergeMaxTarget(a.maxTarget, b.maxTarget),
    afterMiss: a.afterMiss + b.afterMiss,
    recovered: a.recovered + b.recovered,
  };
}

/** `leg-stats`: histograms summed, best leg the fewest darts (`a` keeps a tie). */
function mergeLegStats(
  a: ServerSectionMetrics["leg-stats"],
  b: ServerSectionMetrics["leg-stats"],
): ServerSectionMetrics["leg-stats"] {
  const bestLeg =
    a.bestLeg !== null &&
    (b.bestLeg === null || a.bestLeg.darts <= b.bestLeg.darts)
      ? a.bestLeg
      : b.bestLeg;
  return { legs: mergeCounts(a.legs, b.legs), bestLeg };
}

/** `heatmap` (filtered, derived game): cells summed by `ix,iy`; `cellMm` and `target` are the same on every chunk. */
function mergeHeatmap(
  a: ServerSectionMetrics["heatmap"],
  b: ServerSectionMetrics["heatmap"],
): ServerSectionMetrics["heatmap"] {
  const cells = new Map<string, [number, number, number]>();
  for (const [ix, iy, darts] of [...a.cells, ...b.cells]) {
    const key = `${ix},${iy}`;
    const existing = cells.get(key);
    if (existing) {
      existing[2] += darts;
      continue;
    }
    cells.set(key, [ix, iy, darts]);
  }
  return { cellMm: a.cellMm, target: a.target, cells: [...cells.values()] };
}

/**
 * One merger per server section — a `Record` over every `ServerSectionId`,
 * so a new server section that skips a merger is a type error rather than a
 * silent gap.
 */
const MERGERS: {
  [K in ServerSectionId]: (
    a: ServerSectionMetrics[K],
    b: ServerSectionMetrics[K],
  ) => ServerSectionMetrics[K];
} = {
  "checkout-rate": mergeCountRecord,
  "double-performance": mergeCountRecord,
  "large-target-accuracy": mergeCountRecord,
  "aim-drift": mergeCountRecord,
  "double-accuracy": mergeCountRecord,
  "double-preference": mergeCountRecord,
  "setup-success": mergeCountRecord,
  "bust-rate": mergeCountRecord,
  "leg-stats": mergeLegStats,
  "checkout-path": mergeNestedCountRecord,
  "ladder-progress": mergeLadderProgress,
  "target-accuracy": mergeCountRecord,
  confusion: mergeCountRecord,
  "loose-darts": mergeCountRecord,
  "miss-direction": mergeMissDirection,
  "atc-darts-per-target": mergeNestedCountRecord,
  "bobs27-survival": mergeBobs27Survival,
  "shanghai-count": mergeShanghaiCount,
  marks: addMarksMetrics,
  elimination: addEliminationMetrics,
  fives: addFivesMetrics,
  "training-result": mergeTrainingResult,
  heatmap: mergeHeatmap,
};

/**
 * Merges two chunks of one server section's metrics (phase-3 decision 2/3):
 * numeric leaves sum, `maxTarget` merges by `max` with `null` as identity,
 * and records merge by key. Every server metric is additive, so this is
 * exact regardless of chunk boundaries.
 */
export function mergeMetrics<K extends ServerSectionId>(
  sectionId: K,
  a: ServerSectionMetrics[K],
  b: ServerSectionMetrics[K],
): ServerSectionMetrics[K] {
  return MERGERS[sectionId](a, b);
}
