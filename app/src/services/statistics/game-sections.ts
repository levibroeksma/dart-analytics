import { getDb } from "@db/client";
import {
  SECTIONS,
  sectionsForGame,
  sectionSite,
} from "@lib/stats/section-registry";
import { formatTargetKey } from "@lib/stats/target-key";
import { encodeDataVersion } from "@modules/stats/sections/series.module";
import {
  findGameDataVersion,
  findRoutineDataVersion,
} from "@repositories/statistics.repository";
import {
  foldBoundReason,
  landingBoundReason,
} from "@services/statistics/fold-bounds";
import { resolveVariation } from "@services/statistics/game-sessions";
import { resolveSectionHandler } from "@services/statistics/section-handlers";
import { sectionTarget } from "@services/statistics/section-target";
import {
  queryScope,
  resolveSectionRange,
  validationFailed,
} from "@services/statistics/shared";
import type {
  AimKey,
  Bucket,
  GameTypeKey,
  IntentZoneKey,
  SectionId,
  SectionMeta,
} from "@lib/types";
import type { RoutineStepScope } from "@modules/types";
import type { StatisticsRangeQueryData } from "@routes/types";
import type {
  SectionContext,
  SectionHandler,
  SeriesResponse,
  ServiceResult,
  StatisticsDb,
} from "@services/types";

/** `resolveGameSectionRequest`'s success shape: everything `dispatchGameSection` needs to build its `SectionContext` once every check has passed. */
type ResolvedGameSectionRequest = {
  from: string;
  statuses: string[];
  target: { number: number; zone: IntentZoneKey } | null;
  inferredAim: AimKey | null;
  variation: number | undefined;
};

/**
 * Every check a game section dispatch runs before it can read anything, in
 * the original order (`00-Overview.md` §5): whether `bucket` is allowed on
 * this section, then whether `target` is valid, then whether `status` is
 * valid, then the request's own `from` (floored to the bucket start once
 * bucketed). This order matters when more than one check would fail --
 * `target` is named over `status` when both are invalid, matching the
 * dispatch's behaviour before the routine-step refactor.
 */
function resolveGameSectionRequest(
  meta: SectionMeta,
  gameTypeKey: GameTypeKey,
  q: StatisticsRangeQueryData,
  routineStep: RoutineStepScope | undefined,
): ResolvedGameSectionRequest | { error: string } {
  const resolvedVariation = resolveVariation(
    gameTypeKey,
    q.variation,
    routineStep,
  );
  if ("error" in resolvedVariation) {
    return { error: resolvedVariation.error };
  }

  if (q.bucket !== "none" && !meta.bucketable) {
    return { error: "this section does not support bucket" };
  }

  const resolvedTarget = sectionTarget(meta, gameTypeKey, q.target);
  if ("error" in resolvedTarget) {
    return { error: resolvedTarget.error };
  }

  const resolvedRange = resolveSectionRange(meta, q);
  if ("error" in resolvedRange) {
    return { error: resolvedRange.error };
  }

  return {
    from: resolvedRange.from,
    statuses: resolvedRange.statuses,
    target: resolvedTarget.target,
    inferredAim: resolvedTarget.inferredAim,
    variation: resolvedVariation.variation,
  };
}

/**
 * The routine's own `dataVersion` token -- its terminal-run population,
 * encoded the same way a game's is. Every routine and step entry point
 * shares this, including `loadDataVersion` when a GAME step delegates here.
 */
export async function routineDataVersion(
  db: StatisticsDb,
  playerId: string,
  routineKey: string,
): Promise<string> {
  const { runCount, maxCompletedAt } = await findRoutineDataVersion(
    db,
    playerId,
    routineKey,
  );
  return encodeDataVersion({ count: runCount, maxCompletedAt });
}

/**
 * The `dataVersion` a section dispatch encodes: the game's own terminal
 * population, or -- when scoped to one routine step (`routineStep` set) --
 * the owning routine's own population instead, so the client keys a step
 * scope's cache under the routine's own version, never the game's.
 */
async function loadDataVersion(
  db: StatisticsDb,
  playerId: string,
  gameTypeKey: GameTypeKey,
  routineStep: RoutineStepScope | undefined,
): Promise<string> {
  if (routineStep === undefined) {
    return encodeDataVersion(
      await findGameDataVersion(db, playerId, gameTypeKey),
    );
  }
  return routineDataVersion(db, playerId, routineStep.routineKey);
}

/**
 * The site a game section resolves to, its registered handler, and the
 * `MAX_FOLD_DARTS` fold-bound check against that site -- the second of
 * `dispatchGameSection`'s three phases (request resolution, site
 * resolution, load+shape). A missing handler is a registry bug, never a
 * caller error, so it throws rather than returning `{ error }`.
 */
async function resolveGameSectionSite(
  db: StatisticsDb,
  sectionId: SectionId,
  gameTypeKey: GameTypeKey,
  meta: SectionMeta,
  ctx: SectionContext,
): Promise<{ handler: SectionHandler } | { error: string }> {
  const hasTarget = ctx.target !== null || ctx.inferredAim !== null;
  const site = sectionSite(meta, gameTypeKey, hasTarget);
  const sectionHandler = resolveSectionHandler(
    sectionId,
    gameTypeKey,
    hasTarget,
  );
  if (sectionHandler === undefined) {
    throw new Error(`no ${site} handler registered for section "${sectionId}"`);
  }

  const foldError =
    (await foldBoundReason(db, site, ctx)) ??
    (await landingBoundReason(db, sectionId, site, ctx));
  if (foldError !== null) {
    return { error: foldError };
  }

  return { handler: sectionHandler };
}

/**
 * A game section's load+shape+envelope phase -- `dispatchGameSection`'s
 * third and last phase, run once request and site resolution have both
 * passed. `dataVersion` and the section's own rows load in parallel, since
 * neither depends on the other.
 */
async function loadGameSectionResponse(
  db: StatisticsDb,
  playerId: string,
  gameTypeKey: GameTypeKey,
  sectionId: SectionId,
  meta: SectionMeta,
  handler: SectionHandler,
  ctx: SectionContext,
  routineStep: RoutineStepScope | undefined,
  q: { bucket: Bucket; to: string; tz?: string },
  now: Date,
): Promise<SeriesResponse> {
  const [dataVersion, loadResult] = await Promise.all([
    loadDataVersion(db, playerId, gameTypeKey, routineStep),
    handler.load(db, ctx),
  ]);

  const targetKey: AimKey | null =
    ctx.inferredAim ??
    (ctx.target === null
      ? null
      : formatTargetKey(ctx.target.number, ctx.target.zone));

  const buckets = handler.shape(loadResult.rows, {
    from: ctx.from,
    to: q.to,
    now,
    target: targetKey,
  });

  return {
    sectionId,
    sectionVersion: meta.version,
    dataVersion,
    bucket: q.bucket,
    tz: q.bucket === "none" ? null : (q.tz ?? null),
    range: { from: ctx.from, to: q.to },
    buckets,
    ...(loadResult.skippedSessions === undefined
      ? {}
      : { skippedSessions: loadResult.skippedSessions }),
  } as SeriesResponse;
}

/**
 * Dispatches one section result through the registry (`00-Overview.md` §2, §6),
 * in three phases: resolve the request (`resolveGameSectionRequest`), resolve
 * the site and fold bound (`resolveGameSectionSite`), then load, shape and
 * envelope the result (`loadGameSectionResponse`). `now` is injected so the
 * closed-bucket boundary is deterministic in tests. `routineStep`, when set,
 * scopes every reader to one GAME routine step's own sessions, forces
 * `context` to `"routine"` regardless of `q.context`, and swaps the returned
 * `dataVersion` for the routine's own -- the exported `getGameSection` never
 * sets it, so a game page reads its whole game scope.
 */
export async function dispatchGameSection(
  playerId: string,
  gameTypeKey: GameTypeKey,
  sectionId: SectionId,
  q: StatisticsRangeQueryData,
  now: Date,
  routineStep?: RoutineStepScope,
): Promise<ServiceResult<SeriesResponse>> {
  if (!sectionsForGame(gameTypeKey).includes(sectionId)) {
    return { ok: false, code: "NOT_FOUND" };
  }
  const meta = SECTIONS[sectionId];
  const db = getDb();

  const resolvedRequest = resolveGameSectionRequest(
    meta,
    gameTypeKey,
    q,
    routineStep,
  );
  if ("error" in resolvedRequest) {
    return validationFailed(resolvedRequest.error);
  }
  const sectionContext: SectionContext = {
    playerId,
    gameTypeKey,
    ...resolvedRequest,
    routineStep,
    ...queryScope(q, routineStep),
  };

  const resolvedSite = await resolveGameSectionSite(
    db,
    sectionId,
    gameTypeKey,
    meta,
    sectionContext,
  );
  if ("error" in resolvedSite) {
    return validationFailed(resolvedSite.error);
  }

  const response = await loadGameSectionResponse(
    db,
    playerId,
    gameTypeKey,
    sectionId,
    meta,
    resolvedSite.handler,
    sectionContext,
    routineStep,
    q,
    now,
  );

  return { ok: true, data: response };
}

/**
 * A game's own section dispatch (`00-Overview.md` §2, §6): the public entry
 * point every game page route calls — it never sets `routineStep`, so
 * `dispatchGameSection` takes `context` from the query and `dataVersion`
 * from the game's own sessions.
 */
export async function getGameSection(
  playerId: string,
  gameTypeKey: GameTypeKey,
  sectionId: SectionId,
  q: StatisticsRangeQueryData,
  now: Date = new Date(),
): Promise<ServiceResult<SeriesResponse>> {
  return dispatchGameSection(playerId, gameTypeKey, sectionId, q, now);
}
