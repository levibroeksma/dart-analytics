import { getDb } from "@db/client";
import { sectionsForRoutine } from "@lib/stats/section-registry";
import { isRoutineKey } from "@modules/stats/routine-scope.module";
import { routineCompletionBuckets } from "@modules/stats/sections/routine-completion.module";
import { routineVolumeBuckets } from "@modules/stats/sections/routine-volume.module";
import {
  findRoutineHeader,
  findRoutineRunBuckets,
  findRoutineStepDescriptors,
  findTrainedRoutines,
} from "@repositories/statistics.repository";
import { routineDataVersion } from "@services/statistics/game-sections";
import {
  resolveSectionRange,
  validationFailed,
} from "@services/statistics/shared";
import type {
  Bucket,
  RoutineSectionMeta,
  RoutineSeries,
  SeriesBucket,
} from "@lib/types";
import type { RoutineHeaderRow } from "@modules/types";
import type {
  RoutineHeader,
  RoutineSectionQuery,
  ServiceResult,
  StatisticsDb,
  TrainedRoutine,
} from "@services/types";

/**
 * Assembles a routine-tab section's response envelope: the same six fields
 * every routine or step section returns, whatever its own reader and shape
 * function produced.
 */
export function buildRoutineSeries(
  meta: RoutineSectionMeta,
  dataVersion: string,
  q: { bucket: Bucket; tz?: string; to: string },
  from: string,
  buckets: SeriesBucket<unknown>[],
): RoutineSeries<unknown> {
  return {
    sectionId: meta.id,
    sectionVersion: meta.version,
    dataVersion,
    bucket: q.bucket,
    tz: q.bucket === "none" ? null : (q.tz ?? null),
    range: { from, to: q.to },
    buckets,
  };
}

/** `VALIDATION_FAILED` for a `routineKey` that fails `isRoutineKey` -- shared by every routine-scoped entry point, so a malformed key never even reaches the database. */
export function malformedRoutineKey(): ServiceResult<never> {
  return validationFailed("routineKey is malformed");
}

/** The routine-ownership gate every routine-scoped entry point runs first: `NOT_FOUND` for a routine the player has never trained, so no further reader ever runs against it. */
export async function requireRoutineHeader(
  db: StatisticsDb,
  playerId: string,
  routineKey: string,
): Promise<ServiceResult<RoutineHeaderRow>> {
  const header = await findRoutineHeader(db, playerId, routineKey);
  if (header === null) {
    return { ok: false, code: "NOT_FOUND" };
  }
  return { ok: true, data: header };
}

/** Every routine the player has trained, unpaginated -- bounded by routines trained, not by runs. */
export async function listTrainedRoutines(
  playerId: string,
): Promise<ServiceResult<{ items: TrainedRoutine[] }>> {
  const db = getDb();
  const items = await findTrainedRoutines(db, playerId);
  return { ok: true, data: { items } };
}

/**
 * One routine's header and step descriptors: `latestStepCount` off
 * `findRoutineHeader` bounds `findRoutineStepDescriptors`'s `current` flag --
 * a step index the routine no longer has can never read as current, however
 * recently it last ran. `dataVersion` is encoded from the routine's own
 * terminal-run population, mirroring how a game's is encoded.
 */
export async function getRoutineHeader(
  playerId: string,
  routineKey: string,
): Promise<ServiceResult<RoutineHeader>> {
  if (!isRoutineKey(routineKey)) return malformedRoutineKey();

  const db = getDb();
  const headerResult = await requireRoutineHeader(db, playerId, routineKey);
  if (!headerResult.ok) return headerResult;
  const header = headerResult.data;

  const [steps, dataVersion] = await Promise.all([
    findRoutineStepDescriptors(
      db,
      playerId,
      routineKey,
      header.latestStepCount,
    ),
    routineDataVersion(db, playerId, routineKey),
  ]);

  return {
    ok: true,
    data: {
      routineKey: header.routineKey,
      routineName: header.routineName,
      runCount: header.runCount,
      firstRunAt: header.firstRunAt,
      lastRunAt: header.lastRunAt,
      dataVersion,
      steps,
    },
  };
}

/** Shapes the run buckets for a run-surface routine section; a step-surface id is a programming error. */
function routineRunSectionBuckets(
  sectionId: RoutineSectionMeta["id"],
  rows: Awaited<ReturnType<typeof findRoutineRunBuckets>>,
  shapeCtx: { to: string; now: Date },
): SeriesBucket<unknown>[] {
  switch (sectionId) {
    case "routine-volume":
      return routineVolumeBuckets(rows, shapeCtx);
    case "routine-completion":
      return routineCompletionBuckets(rows, shapeCtx);
    case "step-volume":
    case "step-result":
      throw new Error(
        `sectionsForRoutine() returned a step-surface section "${sectionId}"`,
      );
    default: {
      const exhaustive: never = sectionId;
      throw new Error(`unhandled routine section "${String(exhaustive)}"`);
    }
  }
}

/**
 * One routine's run-level section (`routine-volume`/`routine-completion`):
 * both share `findRoutineRunBuckets`'s one aggregate query, differing only
 * in their shape function. Status/bucket rules mirror the game dispatch's
 * own; `dataVersion` is the routine's own.
 */
export async function getRoutineSection(
  playerId: string,
  routineKey: string,
  sectionId: string,
  q: RoutineSectionQuery,
  now: Date = new Date(),
): Promise<ServiceResult<RoutineSeries<unknown>>> {
  if (!isRoutineKey(routineKey)) return malformedRoutineKey();

  const db = getDb();
  const headerResult = await requireRoutineHeader(db, playerId, routineKey);
  if (!headerResult.ok) return headerResult;

  const meta = sectionsForRoutine().find((section) => section.id === sectionId);
  if (meta === undefined) {
    return { ok: false, code: "NOT_FOUND" };
  }

  const resolvedRange = resolveSectionRange(meta, q);
  if ("error" in resolvedRange) {
    return validationFailed(resolvedRange.error);
  }
  const { from, statuses } = resolvedRange;

  const [dataVersion, rows] = await Promise.all([
    routineDataVersion(db, playerId, routineKey),
    findRoutineRunBuckets(db, {
      playerId,
      routineKey,
      from,
      to: q.to,
      statuses,
      bucket: q.bucket,
      tz: q.bucket === "none" ? undefined : q.tz,
    }),
  ]);

  const buckets = routineRunSectionBuckets(meta.id, rows, { to: q.to, now });

  return {
    ok: true,
    data: buildRoutineSeries(meta, dataVersion, q, from, buckets),
  };
}
