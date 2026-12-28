import { getDb } from "@db/client";
import {
  dartExerciseKindOf,
  MAX_FOLD_DARTS,
  sectionsForStep,
} from "@lib/stats/section-registry";
import {
  isRoutineKey,
  parseStepKey,
} from "@modules/stats/routine-scope.module";
import { stepResultBuckets } from "@modules/stats/sections/step-result.module";
import { stepVolumeBuckets } from "@modules/stats/sections/step-volume.module";
import {
  findRoutineStepDescriptors,
  findStepBuckets,
  findStepFoldRows,
  findStepScopeDartCount,
  findStepSessionPage,
} from "@repositories/statistics.repository";
import { foldBoundMessage } from "@services/statistics/fold-bounds";
import {
  dispatchGameSection,
  routineDataVersion,
} from "@services/statistics/game-sections";
import {
  buildRoutineSeries,
  malformedRoutineKey,
  requireRoutineHeader,
} from "@services/statistics/routines";
import {
  decodeSessionCursor,
  listStatuses,
  pageSessions,
  resolveSectionRange,
  validationFailed,
} from "@services/statistics/shared";
import type {
  RoutineSectionMeta,
  RoutineSeries,
  SectionId,
  Series,
  SeriesBucket,
} from "@lib/types";
import type {
  RoutineHeaderRow,
  RoutineStepDescriptorRow,
  StepScope,
} from "@modules/types";
import type { StatisticsRangeQueryData } from "@routes/types";
import type {
  RoutineSectionQuery,
  RoutineSessionListQuery,
  ServiceResult,
  SessionList,
  StatisticsDb,
} from "@services/types";

/**
 * Resolves and validates one routine step, shared by `getRoutineStepSection`
 * and `listRoutineStepSessions`: a malformed `routineKey`/`stepKey` is
 * `VALIDATION_FAILED` before any repository call; an unowned routine or a
 * `stepKey` absent from its descriptors is `NOT_FOUND`. A step's
 * `sequenceNumber` failing `Number.isSafeInteger` is treated as malformed
 * here rather than in `parseStepKey` itself, so the codec's own regex stays
 * the only place that shape is defined.
 */
async function resolveRoutineStep(
  db: StatisticsDb,
  playerId: string,
  routineKey: string,
  stepKey: string,
): Promise<
  ServiceResult<{ header: RoutineHeaderRow; step: RoutineStepDescriptorRow }>
> {
  if (!isRoutineKey(routineKey)) return malformedRoutineKey();

  const parsedStepKey = parseStepKey(stepKey);
  if (
    parsedStepKey === null ||
    !Number.isSafeInteger(parsedStepKey.sequenceNumber)
  ) {
    return validationFailed("stepKey is malformed");
  }

  const headerResult = await requireRoutineHeader(db, playerId, routineKey);
  if (!headerResult.ok) return headerResult;
  const header = headerResult.data;

  const steps = await findRoutineStepDescriptors(
    db,
    playerId,
    routineKey,
    header.latestStepCount,
  );
  const step = steps.find((candidate) => candidate.stepKey === stepKey);
  if (step === undefined) {
    return { ok: false, code: "NOT_FOUND" };
  }

  return { ok: true, data: { header, step } };
}

/** The game-section query a GAME routine step reads with: the caller's range, routine context, board input, no target. */
function gameStepQuery(q: RoutineSectionQuery): StatisticsRangeQueryData {
  return {
    from: q.from,
    to: q.to,
    tz: q.tz,
    bucket: q.bucket,
    status: q.status,
    context: "routine",
    inputMode: "VISUAL_BOARD",
    target: undefined,
  };
}

type StepSectionLoad = {
  stepScope: StepScope;
  bucketArgs: { bucket: RoutineSectionQuery["bucket"]; tz: string | undefined };
  shapeCtx: { to: string; now: Date };
};

type StepSectionData = {
  buckets: SeriesBucket<unknown>[];
  dataVersion: string;
};

/** `step-volume`: the step's own buckets beside the routine's data version. */
async function loadStepVolume(
  db: StatisticsDb,
  load: StepSectionLoad,
): Promise<StepSectionData> {
  const { playerId, routineKey } = load.stepScope;
  const [rows, dataVersion] = await Promise.all([
    findStepBuckets(db, { ...load.stepScope, ...load.bucketArgs }),
    routineDataVersion(db, playerId, routineKey),
  ]);
  return { buckets: stepVolumeBuckets(rows, load.shapeCtx), dataVersion };
}

/** `step-result`: refuses a scope over `MAX_FOLD_DARTS` before reading the fold rows. */
async function loadStepResult(
  db: StatisticsDb,
  step: Parameters<typeof dartExerciseKindOf>[0],
  load: StepSectionLoad,
): Promise<ServiceResult<StepSectionData>> {
  const { playerId, routineKey } = load.stepScope;
  const dartCount = await findStepScopeDartCount(db, load.stepScope);
  if (dartCount > MAX_FOLD_DARTS) {
    return validationFailed(foldBoundMessage(dartCount));
  }
  const kind = dartExerciseKindOf(step);
  if (kind === null) {
    throw new Error(
      `step-result dispatched for a step whose exerciseTypeKey "${step.exerciseTypeKey}" is not a dart exercise kind`,
    );
  }
  const [rows, dataVersion] = await Promise.all([
    findStepFoldRows(db, { ...load.stepScope, ...load.bucketArgs }),
    routineDataVersion(db, playerId, routineKey),
  ]);
  return {
    ok: true,
    data: {
      buckets: stepResultBuckets(kind, rows, load.shapeCtx),
      dataVersion,
    },
  };
}

/** Loads a step-surface routine section; a run-surface id is a programming error. */
async function loadStepSection(
  db: StatisticsDb,
  sectionId: RoutineSectionMeta["id"],
  step: Parameters<typeof dartExerciseKindOf>[0],
  load: StepSectionLoad,
): Promise<ServiceResult<StepSectionData>> {
  switch (sectionId) {
    case "step-volume":
      return { ok: true, data: await loadStepVolume(db, load) };
    case "step-result":
      return loadStepResult(db, step, load);
    case "routine-volume":
    case "routine-completion":
      throw new Error(
        `sectionsForStep() returned a run-surface section "${sectionId}"`,
      );
    default: {
      const exhaustive: never = sectionId;
      throw new Error(`unhandled routine section "${String(exhaustive)}"`);
    }
  }
}

/**
 * One routine step's section: a GAME step delegates to `dispatchGameSection`
 * with `context: "routine"` and `routineStep` set server-side, ignoring
 * whatever the caller's own query held for those two -- `dispatchGameSection`
 * validates the section against `sectionsForGame` itself, so no membership
 * check is duplicated here. A non-game step dispatches `step-volume`/
 * `step-result` directly; `step-result` checks `findStepScopeDartCount`
 * against `MAX_FOLD_DARTS` before ever reading `findStepFoldRows`.
 */
export async function getRoutineStepSection(
  playerId: string,
  routineKey: string,
  stepKey: string,
  sectionId: string,
  q: RoutineSectionQuery,
  now: Date = new Date(),
): Promise<
  ServiceResult<
    (Series<unknown> & { skippedSessions?: number }) | RoutineSeries<unknown>
  >
> {
  const db = getDb();
  const resolved = await resolveRoutineStep(db, playerId, routineKey, stepKey);
  if (!resolved.ok) return resolved;
  const { step } = resolved.data;

  const classification = sectionsForStep(step);

  if (classification.kind === "game") {
    return dispatchGameSection(
      playerId,
      classification.gameTypeKey,
      sectionId as SectionId,
      gameStepQuery(q),
      now,
      { routineKey, stepKey },
    );
  }

  const routineSectionMeta = classification.sections.find(
    (section) => section.id === sectionId,
  );
  if (routineSectionMeta === undefined) {
    return { ok: false, code: "NOT_FOUND" };
  }

  const resolvedRange = resolveSectionRange(routineSectionMeta, q);
  if ("error" in resolvedRange) {
    return validationFailed(resolvedRange.error);
  }
  const { from, statuses } = resolvedRange;

  const loaded = await loadStepSection(db, routineSectionMeta.id, step, {
    stepScope: { playerId, routineKey, stepKey, from, to: q.to, statuses },
    bucketArgs: {
      bucket: q.bucket,
      tz: q.bucket === "none" ? undefined : q.tz,
    },
    shapeCtx: { to: q.to, now },
  });
  if (!loaded.ok) return loaded;
  const { buckets, dataVersion } = loaded.data;

  return {
    ok: true,
    data: buildRoutineSeries(routineSectionMeta, dataVersion, q, from, buckets),
  };
}

/**
 * One step's paginated session list, newest first over
 * `v_stats_routine_step_facts` -- mirroring `listGameSessions`'s cursor and
 * `dataVersion` handling, but keyed to the owning routine.
 */
export async function listRoutineStepSessions(
  playerId: string,
  routineKey: string,
  stepKey: string,
  q: RoutineSessionListQuery,
): Promise<ServiceResult<SessionList>> {
  const db = getDb();
  const resolved = await resolveRoutineStep(db, playerId, routineKey, stepKey);
  if (!resolved.ok) return resolved;

  const cursor = decodeSessionCursor(q.cursor);
  if (!cursor.ok) {
    return validationFailed(cursor.reason);
  }

  const [rows, dataVersion] = await Promise.all([
    findStepSessionPage(db, {
      playerId,
      routineKey,
      stepKey,
      from: q.from,
      to: q.to,
      statuses: listStatuses(q.status),
      limit: q.limit,
      after: cursor.data,
    }),
    routineDataVersion(db, playerId, routineKey),
  ]);

  const { items, nextCursor } = pageSessions(rows, q.limit);

  return {
    ok: true,
    data: { items, nextCursor, dataVersion },
  };
}
