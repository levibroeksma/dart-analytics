import {
  chunkWindows,
  isChunkStart,
  mergeMetrics,
  zonedYearWindow,
} from "@lib/stats/merge-metrics";
import { sectionSite } from "@lib/stats/section-registry";
import { localTz } from "@lib/stats/sections/score-trend-window";
import {
  mergeStepResult,
  STEP_METRIC_SPECS,
} from "@modules/stats/step-metrics.module";
import { openStatsDb } from "./db";
import { paramsKey } from "./keys";
import type {
  Bucket,
  RoutineSectionId,
  RoutineSectionMeta,
  SectionId,
  SectionMeta,
  ServerSectionId,
} from "@lib/types";
import type { DartExerciseKind, StepResultMetric } from "@modules/types";
import type {
  CachedSeries,
  CachedSessionPage,
  CacheScope,
  SeriesFetcher,
  StatsCacheQuery,
} from "./types";

const SECTION_RESULTS = "sectionResults";
const COVERAGE = "coverage";
const SESSION_LISTS = "sessionLists";
const META = "meta";
const REPLAY_PAGES = "replayPages";

/** Chunk requests in flight at once when a run falls back to one request per window. */
const CHUNK_CONCURRENCY = 4;

type CoverageRecord = {
  coveredFrom: string;
  coveredTo: string;
  dataVersion: string;
};

function idbRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Every IndexedDB call goes through this: any throw degrades to `fallback`, never an error. */
async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch {
    return fallback;
  }
}

function getRecord<T>(
  db: IDBDatabase,
  store: string,
  key: string,
): Promise<T | undefined> {
  return safe(async () => {
    const tx = db.transaction(store, "readonly");
    return await idbRequest<T>(tx.objectStore(store).get(key));
  }, undefined);
}

function putRecord<T>(
  db: IDBDatabase,
  store: string,
  key: string,
  value: T,
): Promise<void> {
  return safe(async () => {
    const tx = db.transaction(store, "readwrite");
    await idbRequest(tx.objectStore(store).put(value, key));
  }, undefined);
}

function getPrefixed<T>(
  db: IDBDatabase,
  store: string,
  prefix: string,
): Promise<T[]> {
  return safe(async () => {
    const tx = db.transaction(store, "readonly");
    const range = IDBKeyRange.bound(`${prefix}:`, `${prefix}:￿`);
    return await idbRequest<T[]>(tx.objectStore(store).getAll(range));
  }, []);
}

/** Wipes every statistics cache store. Sign-out and a schema mismatch both call this. */
export async function clearStatsCache(): Promise<void> {
  const db = await openStatsDb();
  if (db === null) return;
  try {
    await safe(async () => {
      const stores = [
        SECTION_RESULTS,
        COVERAGE,
        SESSION_LISTS,
        META,
        REPLAY_PAGES,
      ];
      const tx = db.transaction(stores, "readwrite");
      for (const store of stores) {
        await idbRequest(tx.objectStore(store).clear());
      }
    }, undefined);
  } finally {
    db.close();
  }
}

function sectionKey(
  playerId: string,
  scopeKey: string,
  meta: SectionMeta | RoutineSectionMeta,
  key: string,
): string {
  return `${playerId}:${scopeKey}:${meta.id}:${meta.version}:${key}`;
}

/**
 * The fetch rule (`10-Statistics/00-Overview.md` §7): a closed bucket is
 * cached forever, keyed by its own `bucket_start`; only the still-uncovered
 * span (at most two: before and after the stored coverage) is ever fetched.
 * `bucket = none` has no partial coverage — the whole result is cached
 * together and served only while `scope`'s last-known `dataVersion` at its
 * `versionKey` (the game's, or the routine's for a routine or step scope,
 * D372 decision 12) still matches the cached response's own. The
 * compute-site resolution and, for a server section, `mergerFor`'s
 * `exerciseKind` contract check both run before the IndexedDB-unavailable
 * branch below, so a malformed `step-result` scope throws every time, not
 * only when IndexedDB happens to be available. The `meta as SectionMeta`
 * cast below is a narrowing assertion, not a type escape: `scope.gameTypeKey`
 * and `meta`'s own type are two independent parameters TypeScript cannot
 * correlate, so only a caller contract (never a `RoutineSectionMeta`
 * alongside a non-null `gameTypeKey`) makes it safe; an overload pair on
 * `readSection` would
 * check that contract at the call site but could not remove the cast here,
 * since the implementation body only ever sees the widened union regardless
 * of which overload a caller matched.
 */
export async function readSection<M>(
  playerId: string,
  scope: CacheScope,
  meta: SectionMeta | RoutineSectionMeta,
  q: StatsCacheQuery,
  fetcher: SeriesFetcher<M>,
  now: Date = new Date(),
): Promise<CachedSeries<M>> {
  const site =
    scope.gameTypeKey !== null
      ? sectionSite(
          meta as SectionMeta,
          scope.gameTypeKey,
          q.target !== undefined,
        )
      : meta.computeSite;
  const merge =
    site === "server" ? mergerFor(meta.id, scope.exerciseKind) : null;

  const db = await openStatsDb();
  if (db === null) return fetcher({ from: q.from, to: q.to });

  try {
    const key = sectionKey(playerId, scope.key, meta, paramsKey(q));
    if (site === "server") {
      return await readServerSection(db, meta, key, q, fetcher, now, merge!);
    }
    if (q.bucket === "none") {
      return await readNoneBucketSection(
        db,
        playerId,
        scope.versionKey ?? scope.key,
        key,
        q,
        fetcher,
      );
    }
    return await readBucketedSection(db, meta, key, q, fetcher);
  } finally {
    db.close();
  }
}

async function readNoneBucketSection<M>(
  db: IDBDatabase,
  playerId: string,
  versionKey: string,
  key: string,
  q: StatsCacheQuery,
  fetcher: SeriesFetcher<M>,
): Promise<CachedSeries<M>> {
  const resultKey = `${key}:${q.from}:${q.to}`;
  const dataVersionKey = `dataVersion:${playerId}:${versionKey}`;

  const [cached, latestDataVersion] = await Promise.all([
    getRecord<CachedSeries<M>>(db, SECTION_RESULTS, resultKey),
    getRecord<string>(db, META, dataVersionKey),
  ]);
  if (
    cached !== undefined &&
    latestDataVersion !== undefined &&
    cached.dataVersion === latestDataVersion
  ) {
    return cached;
  }

  const response = await fetcher({ from: q.from, to: q.to });
  await Promise.all([
    putRecord(db, SECTION_RESULTS, resultKey, response),
    putRecord(db, META, dataVersionKey, response.dataVersion),
  ]);
  return response;
}

type MissingSpan = { from: string; to: string };

type CoverageState = {
  coveredFrom: string | null;
  coveredTo: string | null;
  dataVersion: string;
};

function initCoverageState(
  coverage: CoverageRecord | undefined,
): CoverageState {
  if (coverage === undefined) {
    return { coveredFrom: null, coveredTo: null, dataVersion: "" };
  }
  return {
    coveredFrom: coverage.coveredFrom,
    coveredTo: coverage.coveredTo,
    dataVersion: coverage.dataVersion,
  };
}

/** The coverage record to persist after fetching, or `null` when nothing was fetched or nothing closed yet. */
function coverageRecordToPersist(
  missing: MissingSpan[],
  state: CoverageState,
): CoverageRecord | null {
  if (missing.length === 0) return null;
  if (state.coveredFrom === null || state.coveredTo === null) return null;
  return {
    coveredFrom: state.coveredFrom,
    coveredTo: state.coveredTo,
    dataVersion: state.dataVersion,
  };
}

/** The requested `[from, to)` minus the stored coverage: at most a before-span and an after-span. */
export function missingSpans(
  q: StatsCacheQuery,
  coverage: CoverageRecord | undefined,
): MissingSpan[] {
  if (coverage === undefined) return [{ from: q.from, to: q.to }];
  const spans: MissingSpan[] = [];
  if (q.from < coverage.coveredFrom) {
    spans.push({ from: q.from, to: coverage.coveredFrom });
  }
  if (q.to > coverage.coveredTo) {
    spans.push({ from: coverage.coveredTo, to: q.to });
  }
  return spans;
}

/** Fetches one missing span, persists its closed buckets, and widens the coverage state to include it. */
async function fetchMissingSpan<M>(
  db: IDBDatabase,
  key: string,
  span: MissingSpan,
  state: CoverageState,
  fetcher: SeriesFetcher<M>,
): Promise<{ state: CoverageState; openBuckets: CachedSeries<M>["buckets"] }> {
  const response = await fetcher(span);
  const closed = response.buckets.filter((bucket) => bucket.closed);
  const openBuckets = response.buckets.filter((bucket) => !bucket.closed);

  for (const bucket of closed) {
    await putRecord(db, SECTION_RESULTS, `${key}:${bucket.start}`, bucket);
  }

  const coveredFrom =
    state.coveredFrom === null || response.range.from < state.coveredFrom
      ? response.range.from
      : state.coveredFrom;
  const lastClosedEnd = closed.at(-1)?.end;
  const coveredTo =
    lastClosedEnd !== undefined &&
    (state.coveredTo === null || lastClosedEnd > state.coveredTo)
      ? lastClosedEnd
      : state.coveredTo;

  return {
    state: { coveredFrom, coveredTo, dataVersion: response.dataVersion },
    openBuckets,
  };
}

/** The stored closed buckets in range, plus the fresh open ones, in bucket-start order. */
async function assembleBuckets<M>(
  db: IDBDatabase,
  key: string,
  q: StatsCacheQuery,
  openBuckets: CachedSeries<M>["buckets"],
): Promise<CachedSeries<M>["buckets"]> {
  const stored = await getPrefixed<CachedSeries<M>["buckets"][number]>(
    db,
    SECTION_RESULTS,
    key,
  );
  const inRange = stored.filter(
    (bucket) => bucket.start >= q.from && bucket.start < q.to,
  );
  return [...inRange, ...openBuckets].sort((a, b) =>
    a.start.localeCompare(b.start),
  );
}

async function readBucketedSection<M>(
  db: IDBDatabase,
  meta: SectionMeta | RoutineSectionMeta,
  key: string,
  q: StatsCacheQuery,
  fetcher: SeriesFetcher<M>,
): Promise<CachedSeries<M>> {
  const coverage = await getRecord<CoverageRecord>(db, COVERAGE, key);
  const missing = missingSpans(q, coverage);

  let state = initCoverageState(coverage);
  let openBuckets: CachedSeries<M>["buckets"] = [];

  for (const span of missing) {
    const result = await fetchMissingSpan(db, key, span, state, fetcher);
    state = result.state;
    if (span.to === q.to) openBuckets = result.openBuckets;
  }

  const toPersist = coverageRecordToPersist(missing, state);
  if (toPersist !== null) await putRecord(db, COVERAGE, key, toPersist);

  const buckets = await assembleBuckets(db, key, q, openBuckets);
  const tz = q.tz === undefined ? null : q.tz;

  return {
    sectionId: meta.id,
    sectionVersion: meta.version,
    dataVersion: state.dataVersion,
    bucket: q.bucket,
    tz,
    range: { from: q.from, to: q.to },
    buckets,
  };
}

/**
 * The chunk merger for one server-computed section's own id: `step-result`
 * (the one server-site `RoutineSectionId`) merges via `mergeStepResult` and
 * its own dart exercise kind's spec (D372 decision 12) — a chunk read
 * with no `exerciseKind` is a caller contract break, not a fetch failure, so
 * this throws rather than silently skipping the merge. Every other id is a
 * `ServerSectionId`, merged as today via `mergeMetrics`, whose own `Record`
 * stays game-only.
 */
function mergerFor(
  sectionId: SectionId | RoutineSectionId,
  exerciseKind: DartExerciseKind | undefined,
): (a: unknown, b: unknown) => unknown {
  if (sectionId === "step-result") {
    if (exerciseKind === undefined) {
      throw new Error(
        "readSection: a step-result chunk merge needs its scope's exerciseKind",
      );
    }
    const spec = STEP_METRIC_SPECS[exerciseKind];
    return (a, b) =>
      mergeStepResult(spec, a as StepResultMetric, b as StepResultMetric);
  }
  return (a, b) =>
    mergeMetrics(sectionId as ServerSectionId, a as never, b as never);
}

/** The chunk-cache key for one server section's request bucket and window start. */
function chunkKey(
  sectionKeyValue: string,
  requestBucket: Bucket,
  windowFrom: string,
): string {
  return `${sectionKeyValue}:chunk:${requestBucket}:${windowFrom}`;
}

/**
 * `bucket = none`'s single aggregate bucket, folded across every chunk that
 * held data (phase-3 decision 2): metrics sum via `mergeMetrics`, sample
 * sizes sum, and the result is closed only once every contributing chunk is.
 * `[]` when no chunk held any data — the shared "empty buckets are not
 * emitted" convention (`00-Overview.md` §5.2).
 */
function mergeNoneChunks<M>(
  merge: (a: unknown, b: unknown) => unknown,
  chunks: readonly CachedSeries<M>[],
): CachedSeries<M>["buckets"] {
  const withData = chunks.filter((chunk) => chunk.buckets.length > 0);
  const first = withData[0]?.buckets[0];
  if (first === undefined) return [];

  let end = first.end;
  let sampleSize = first.sampleSize;
  let closed = first.closed;
  let metrics: unknown = first.metrics;

  for (const chunk of withData.slice(1)) {
    const bucket = chunk.buckets[0]!;
    metrics = merge(metrics, bucket.metrics);
    sampleSize += bucket.sampleSize;
    closed = closed && bucket.closed;
    if (bucket.end > end) end = bucket.end;
  }

  return [
    { start: first.start, end, closed, sampleSize, metrics },
  ] as CachedSeries<M>["buckets"];
}

/**
 * A `year` view's client regroup of its month chunks (decision 2): each
 * month chunk's own window decides which calendar year (in `tz`) it folds
 * into, then `mergeMetrics` sums same-year months together. A year with no
 * data in any of its months is omitted, matching every other section's
 * "empty buckets are not emitted" rule.
 */
function regroupMonthsIntoYears<M>(
  merge: (a: unknown, b: unknown) => unknown,
  windows: readonly { from: string; to: string }[],
  chunks: readonly CachedSeries<M>[],
  tz: string,
): CachedSeries<M>["buckets"] {
  const groups = new Map<
    string,
    { end: string; sampleSize: number; closed: boolean; metrics: unknown }
  >();

  chunks.forEach((chunk, index) => {
    const bucket = chunk.buckets[0];
    if (bucket === undefined) return;
    const window = windows[index]!;
    const yearWindow = zonedYearWindow(window.from, tz);
    const existing = groups.get(yearWindow.from);
    if (existing === undefined) {
      groups.set(yearWindow.from, {
        end: yearWindow.to,
        sampleSize: bucket.sampleSize,
        closed: bucket.closed,
        metrics: bucket.metrics,
      });
      return;
    }
    existing.sampleSize += bucket.sampleSize;
    existing.closed = existing.closed && bucket.closed;
    existing.metrics = merge(existing.metrics, bucket.metrics);
  });

  return Array.from(groups.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([start, group]) => ({
      start,
      end: group.end,
      closed: group.closed,
      sampleSize: group.sampleSize,
      metrics: group.metrics,
    })) as CachedSeries<M>["buckets"];
}

type ChunkWindowSpan = { from: string; to: string };

/** One run of consecutive uncached windows, fetched together when it can be. */
type MissingRun = { start: number; windows: ChunkWindowSpan[] };

/** What every chunk fetch of one section read shares. */
type ChunkRequest<M> = {
  db: IDBDatabase;
  fetcher: SeriesFetcher<M>;
  now: Date;
  key: string;
  requestBucket: Bucket;
  tz: string;
  merge: (a: unknown, b: unknown) => unknown;
};

/** Stores a chunk once its window has fully elapsed; an open window is never cached. */
async function storeIfClosed<M>(
  request: ChunkRequest<M>,
  window: ChunkWindowSpan,
  chunk: CachedSeries<M>,
): Promise<void> {
  if (Date.parse(window.to) > request.now.getTime()) return;
  await putRecord(
    request.db,
    SECTION_RESULTS,
    chunkKey(request.key, request.requestBucket, window.from),
    chunk,
  );
}

/** Fetches one chunk window from the server and stores it once the window has closed. */
async function fetchChunk<M>(
  request: ChunkRequest<M>,
  window: ChunkWindowSpan,
): Promise<CachedSeries<M>> {
  const response = await request.fetcher({
    from: window.from,
    to: window.to,
    bucket: request.requestBucket,
  });
  await storeIfClosed(request, window, response);
  return response;
}

/** `fn` over `items` with at most `limit` calls in flight, results in input order. */
async function mapWithLimit<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await fn(items[index]!);
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, worker),
  );
  return results;
}

/** Consecutive uncached windows, grouped: `[hit, miss, miss, hit, miss]` is two runs. */
function missingRuns<M>(
  windows: readonly ChunkWindowSpan[],
  cached: readonly (CachedSeries<M> | undefined)[],
): MissingRun[] {
  const runs: MissingRun[] = [];
  windows.forEach((window, index) => {
    if (cached[index] !== undefined) return;
    const last = runs[runs.length - 1];
    if (last && last.start + last.windows.length === index) {
      last.windows.push(window);
    } else {
      runs.push({ start: index, windows: [window] });
    }
  });
  return runs;
}

/** Whether `error` is the server's fold-cap refusal (`foldBoundMessage`). */
function isFoldCapError(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error as { code?: unknown }).code === "VALIDATION_FAILED" &&
    error.message.includes("server sections fold at most")
  );
}

/** A `none` window's buckets folded into its one bucket spanning the window; `[]` when none held data. */
function foldIntoWindow<M>(
  merge: (a: unknown, b: unknown) => unknown,
  window: ChunkWindowSpan,
  inside: CachedSeries<M>["buckets"],
): CachedSeries<M>["buckets"] {
  if (inside.length === 0) return [];
  const folded = inside.slice(1).reduce(
    (acc, b) => ({
      ...acc,
      closed: acc.closed && b.closed,
      sampleSize: acc.sampleSize + b.sampleSize,
      metrics: merge(acc.metrics, b.metrics) as M,
    }),
    inside[0]!,
  );
  return [{ ...folded, start: window.from, end: window.to }];
}

/**
 * One range response split back into per-window chunks, each shaped as if
 * its window had been fetched on its own: its own range and the buckets that
 * start inside it, folded into one bucket for a `none` read. The first chunk
 * also keeps a bucket the server floored to before its start, as a fetch of
 * that window alone would. Only called when the response skipped no
 * session, so no chunk carries a count that belongs to another.
 */
function splitRangeResponse<M>(
  request: ChunkRequest<M>,
  response: CachedSeries<M>,
  windows: readonly ChunkWindowSpan[],
): CachedSeries<M>[] {
  return windows.map((window, index) => {
    const inside = response.buckets.filter(
      (b) => (index === 0 || b.start >= window.from) && b.start < window.to,
    );
    const none = request.requestBucket === "none";
    return {
      ...response,
      bucket: request.requestBucket,
      tz: none ? null : response.tz,
      range: { from: window.from, to: window.to },
      buckets: none ? foldIntoWindow(request.merge, window, inside) : inside,
    };
  });
}

/**
 * The API's bucket cap (`MAX_BUCKETS`, D367): a request's span over its
 * nominal unit length, rounded up, plus one for the floor, at most 120.
 */
const MAX_RANGE_BUCKETS = 120;

const NOMINAL_UNIT_MS: Record<"day" | "week" | "month", number> = {
  day: 86_400_000,
  week: 7 * 86_400_000,
  month: 31 * 86_400_000,
};

/** The run cut into consecutive slices that each fit the API's bucket cap as one request. */
function capSlices<M>(
  request: ChunkRequest<M>,
  windows: readonly ChunkWindowSpan[],
): ChunkWindowSpan[][] {
  const bucket = rangeBucketOf(request);
  const unitMs = NOMINAL_UNIT_MS[bucket as keyof typeof NOMINAL_UNIT_MS];
  const fits = (from: string, to: string) =>
    unitMs === undefined ||
    Math.ceil((Date.parse(to) - Date.parse(from)) / unitMs) + 1 <=
      MAX_RANGE_BUCKETS;
  const slices: ChunkWindowSpan[][] = [];
  for (const window of windows) {
    const current = slices[slices.length - 1];
    if (current && fits(current[0]!.from, window.to)) current.push(window);
    else slices.push([window]);
  }
  return slices;
}

/** The bucket a range request asks for: the read's own, or months for a `none` read. */
function rangeBucketOf<M>(request: ChunkRequest<M>): Bucket {
  return request.requestBucket === "none" ? "month" : request.requestBucket;
}

/**
 * One request for a slice of a run, split into per-window chunks; closed
 * ones are stored. A `none` slice asks for month buckets (every window of
 * it starts a month). A response that skipped sessions (the count cannot be
 * split by window) is refetched one window at a time instead.
 */
async function fetchRange<M>(
  request: ChunkRequest<M>,
  windows: readonly ChunkWindowSpan[],
): Promise<CachedSeries<M>[]> {
  const bucket = rangeBucketOf(request);
  const response = await request.fetcher({
    from: windows[0]!.from,
    to: windows[windows.length - 1]!.to,
    bucket,
    tz: request.tz,
  });
  if (windows.length > 1 && (response.skippedSessions ?? 0) > 0) {
    return fetchEachWindow(request, windows);
  }
  const chunks = splitRangeResponse(request, response, windows);
  await Promise.all(
    chunks.map((chunk, index) =>
      storeIfClosed(request, windows[index]!, chunk),
    ),
  );
  return chunks;
}

/** Every window of a run on its own request, at most `CHUNK_CONCURRENCY` at once. */
function fetchEachWindow<M>(
  request: ChunkRequest<M>,
  windows: readonly ChunkWindowSpan[],
): Promise<CachedSeries<M>[]> {
  return mapWithLimit(windows, CHUNK_CONCURRENCY, (window) =>
    fetchChunk(request, window),
  );
}

/** A slice as one range request, or one request per window when it is over the fold cap. */
async function fetchSlice<M>(
  request: ChunkRequest<M>,
  windows: readonly ChunkWindowSpan[],
): Promise<CachedSeries<M>[]> {
  try {
    return await fetchRange(request, windows);
  } catch (error) {
    if (!isFoldCapError(error) || windows.length < 2) throw error;
    return fetchEachWindow(request, windows);
  }
}

/**
 * A run's chunks. A bucketable run is read as range requests of at most
 * requests that each fit the API's bucket cap. A `none` run whose first window does
 * not start a month fetches that window on its own: any bucket would floor
 * to before its start and take in darts outside the read.
 */
async function fetchRun<M>(
  request: ChunkRequest<M>,
  windows: readonly ChunkWindowSpan[],
  bucketable: boolean,
): Promise<CachedSeries<M>[]> {
  if (!bucketable) return fetchEachWindow(request, windows);
  const unaligned =
    request.requestBucket === "none" &&
    !isChunkStart(windows[0]!.from, "month", request.tz);
  const head = unaligned ? windows.slice(0, 1) : [];
  const rest = windows.slice(head.length);
  const slices = capSlices(request, rest);
  const parts = await Promise.all([
    fetchEachWindow(request, head),
    ...slices.map((slice) => fetchSlice(request, slice)),
  ]);
  return parts.flat();
}

/** The buckets of the whole range: one merged bucket for `none`, months regrouped for `year`, else every chunk's buckets in start order. */
function rangeBuckets<M>(
  bucket: Bucket,
  merge: (a: unknown, b: unknown) => unknown,
  windows: ReturnType<typeof chunkWindows>,
  chunks: CachedSeries<M>[],
  tz: string,
) {
  if (bucket === "none") return mergeNoneChunks(merge, chunks);
  if (bucket === "year") {
    return regroupMonthsIntoYears(merge, windows, chunks, tz);
  }
  return chunks
    .flatMap((chunk) => chunk.buckets)
    .sort((a, b) => a.start.localeCompare(b.start));
}

/**
 * `readSection`'s path for a server-computed section (`00-Overview.md` §4,
 * phase-3 decision 2): the request splits into `chunkWindows`, and a chunk
 * whose window has fully elapsed is cached forever, exactly like a closed
 * bucket. The windows not cached yet are fetched range-first: each run of
 * consecutive missing windows is one request, split back into its windows,
 * and only a run over the fold cap falls back to one request per window. A
 * single window over the cap rejects with the server's `VALIDATION_FAILED`.
 * A `year` view fetches at `month` granularity and regroups client-side;
 * `none` merges every chunk into the single requested bucket;
 * `day`/`week`/`month` chunks equal the requested bucket already, so their
 * buckets are just concatenated.
 */
async function readServerSection<M>(
  db: IDBDatabase,
  meta: SectionMeta | RoutineSectionMeta,
  key: string,
  q: StatsCacheQuery,
  fetcher: SeriesFetcher<M>,
  now: Date,
  merge: (a: unknown, b: unknown) => unknown,
): Promise<CachedSeries<M>> {
  const tz = q.tz ?? localTz();
  const windows = chunkWindows(q.from, q.to, q.bucket, tz);
  const requestBucket: Bucket = q.bucket === "year" ? "month" : q.bucket;
  const request: ChunkRequest<M> = {
    db,
    fetcher,
    now,
    key,
    requestBucket,
    tz,
    merge,
  };

  const cached = await Promise.all(
    windows.map((window) =>
      getRecord<CachedSeries<M>>(
        db,
        SECTION_RESULTS,
        chunkKey(key, requestBucket, window.from),
      ),
    ),
  );

  const slots = [...cached];
  for (const run of missingRuns(windows, cached)) {
    const fetched = await fetchRun(request, run.windows, meta.bucketable);
    fetched.forEach((chunk, offset) => {
      slots[run.start + offset] = chunk;
    });
  }
  const chunks = slots as CachedSeries<M>[];
  const dataVersion = chunks[chunks.length - 1]?.dataVersion ?? "";

  const buckets = rangeBuckets(q.bucket, merge, windows, chunks, tz);

  const skippedSessions = chunks.reduce(
    (total, chunk) => total + (chunk.skippedSessions ?? 0),
    0,
  );

  return {
    sectionId: meta.id,
    sectionVersion: meta.version,
    dataVersion,
    bucket: q.bucket,
    tz: q.bucket === "none" ? null : tz,
    range: { from: q.from, to: q.to },
    skippedSessions,
    buckets,
  };
}

/**
 * One session-list page, keyed by `(player, scope, paramsKey, from, to,
 * cursor)`; dropped when `dataVersion` changes. `versionKey` defaults to
 * `scopeKey` — a routine or step caller passes the routine's own
 * `routineScopeKey`, matching `readSection`'s `CacheScope`.
 */
export async function readSessionPage<T>(
  playerId: string,
  scopeKey: string,
  q: StatsCacheQuery & { cursor?: string },
  fetcher: () => Promise<CachedSessionPage<T>>,
  versionKey: string = scopeKey,
): Promise<CachedSessionPage<T>> {
  const db = await openStatsDb();
  if (db === null) return fetcher();

  try {
    const key = `${playerId}:${scopeKey}:${paramsKey(q)}:${q.from}:${q.to}:${q.cursor ?? ""}`;
    const dataVersionKey = `dataVersion:${playerId}:${versionKey}`;

    const [cached, latestDataVersion] = await Promise.all([
      getRecord<CachedSessionPage<T>>(db, SESSION_LISTS, key),
      getRecord<string>(db, META, dataVersionKey),
    ]);
    if (
      cached !== undefined &&
      latestDataVersion !== undefined &&
      cached.dataVersion === latestDataVersion
    ) {
      return cached;
    }

    const response = await fetcher();
    await Promise.all([
      putRecord(db, SESSION_LISTS, key, response),
      putRecord(db, META, dataVersionKey, response.dataVersion),
    ]);
    return response;
  } finally {
    db.close();
  }
}

/**
 * Records a fresh `dataVersion` token for `versionKey` without a section
 * fetch of its own, invalidating every cached entry that reads that same
 * meta row exactly as a fetched response would (D372 decision 12) — the
 * `routineStats` store calls this once per routine header load, so a
 * step scope sharing the routine's `versionKey` goes stale the moment the
 * routine's own token changes, even though the step was never fetched
 * directly. Degrades to a no-op without IndexedDB, matching every other
 * cache write.
 */
export async function noteDataVersion(
  playerId: string,
  versionKey: string,
  dataVersion: string,
): Promise<void> {
  const db = await openStatsDb();
  if (db === null) return;
  try {
    await putRecord(
      db,
      META,
      `dataVersion:${playerId}:${versionKey}`,
      dataVersion,
    );
  } finally {
    db.close();
  }
}

/**
 * One replay page, keyed by `(sessionId, cursor)` (`10-Statistics/02-Replay.md`,
 * D371 decision 7: pages are immutable, carry no `dataVersion`, and are never
 * invalidated — only cleared with the rest of the cache). A miss fetches,
 * stores only a successful page, and returns it. A null DB (IndexedDB
 * unavailable) degrades to network-only, calling `fetcher` every time.
 */
export async function readReplayPage<T>(
  sessionId: string,
  cursor: string | undefined,
  fetcher: () => Promise<T>,
): Promise<T> {
  const db = await openStatsDb();
  if (db === null) return fetcher();

  try {
    const key = `${sessionId}:${cursor ?? ""}`;
    const cached = await getRecord<T>(db, REPLAY_PAGES, key);
    if (cached !== undefined) return cached;

    const response = await fetcher();
    await putRecord(db, REPLAY_PAGES, key, response);
    return response;
  } finally {
    db.close();
  }
}
