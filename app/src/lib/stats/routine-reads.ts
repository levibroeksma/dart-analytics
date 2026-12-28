import {
  fetchRoutineSection,
  fetchRoutineStepSection,
  fetchRoutineStepSessions,
} from "@client/api/statistics";
import { readSection, readSessionPage } from "@client/stats-cache/cache";
import {
  sectionsForRoutine,
  sectionsForStep,
} from "@lib/stats/section-registry";
import { stepScope } from "@lib/stats/step-scope";
import {
  routineScopeKey,
  stepScopeKey,
} from "@modules/stats/routine-scope.module";
import type { CachedSeries, CacheScope, StatsCacheQuery } from "@client/types";
import type {
  RoutineSectionId,
  RoutineSectionMeta,
  RoutineSeriesView,
  RoutineStatsRange,
  RoutineStepDescriptor,
  RoutineStepSession,
  SectionMeta,
} from "@lib/types";

/** A synthetic browser-scoped cache identity: the client never learns its own `player_id`, and sign-out wipes the whole cache. */
export const CACHE_PLAYER_ID = "me";

/**
 * `StatsCacheParams`' `context`/`inputMode`, fixed for every routine read.
 * `paramsKey` hashes them, but no routine fetcher ever sends either: the
 * routine routes fix context server-side and accept no input mode (D372
 * decision 4).
 */
const ROUTINE_CACHE_PARAMS = {
  context: "routine" as const,
  inputMode: "ALL",
};

/** One step session page, matching the Games tab's own page size. */
const STEP_SESSION_LIMIT = 25;

/**
 * A section's fetch parameters: the page range, except a section that is not
 * bucketable, which always reads as one un-bucketed request over the whole
 * range.
 */
function sectionParams(
  meta: SectionMeta | RoutineSectionMeta,
  range: RoutineStatsRange,
): RoutineStatsRange {
  if (!meta.bucketable) {
    return { from: range.from, to: range.to, bucket: "none" };
  }
  return { ...range };
}

function cacheQuery(params: RoutineStatsRange): StatsCacheQuery {
  return { ...params, ...ROUTINE_CACHE_PARAMS };
}

/** One section of `scope` over `range`, through the cache: `fetchSpan` reads each span the cache is missing. */
function readRoutineSection(
  scope: CacheScope,
  meta: SectionMeta | RoutineSectionMeta,
  range: RoutineStatsRange,
  fetchSpan: (params: RoutineStatsRange) => Promise<unknown>,
): Promise<RoutineSeriesView> {
  const params = sectionParams(meta, range);
  return readSection<unknown>(
    CACHE_PLAYER_ID,
    scope,
    meta,
    cacheQuery(params),
    (span) =>
      fetchSpan({ ...params, ...span }) as Promise<CachedSeries<unknown>>,
  );
}

/** Both run-level sections of a routine, keyed by section id. */
export async function readRoutineSections(
  routineKey: string,
  range: RoutineStatsRange,
): Promise<Partial<Record<RoutineSectionId, RoutineSeriesView>>> {
  const key = routineScopeKey(routineKey);
  const scope: CacheScope = { key, gameTypeKey: null, versionKey: key };
  const entries = sectionsForRoutine().map(async (meta) => [
    meta.id,
    await readRoutineSection(scope, meta, range, (params) =>
      fetchRoutineSection(routineKey, meta.id, params),
    ),
  ]);
  return Object.fromEntries(await Promise.all(entries));
}

/** Every card a step shows (`sectionsForStep`), keyed by section id. */
export async function readStepSections(
  routineKey: string,
  step: RoutineStepDescriptor,
  range: RoutineStatsRange,
): Promise<Record<string, RoutineSeriesView>> {
  const scope = stepScope(routineKey, step);
  const { sections } = sectionsForStep({
    exerciseTypeKey: step.exerciseTypeKey,
    exerciseRulesetVersionKey: step.exerciseRulesetVersionKey,
    gameTypeKey: scope.gameTypeKey,
  });
  const entries = sections.map(async (meta) => [
    meta.id,
    await readRoutineSection(scope, meta, range, (params) =>
      fetchRoutineStepSection(routineKey, step.stepKey, meta.id, params),
    ),
  ]);
  return Object.fromEntries(await Promise.all(entries));
}

/** One page of a step's sessions; no `cursor` reads the first. */
export function readStepSessionPage(
  routineKey: string,
  stepKey: string,
  range: RoutineStatsRange,
  cursor?: string,
) {
  return readSessionPage<RoutineStepSession>(
    CACHE_PLAYER_ID,
    stepScopeKey(routineKey, stepKey),
    { ...cacheQuery(range), cursor },
    () =>
      fetchRoutineStepSessions(routineKey, stepKey, {
        from: range.from,
        to: range.to,
        limit: STEP_SESSION_LIMIT,
        cursor,
      }),
    routineScopeKey(routineKey),
  );
}
