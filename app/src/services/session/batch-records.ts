import { getDb } from "@db/client";
import { generateId } from "@lib/id";
import {
  findDartDeclarationIdMap,
  findDartZoneIdMap,
  findStageTypeIdMap,
} from "@repositories/session.repository";
import type { EventsBatchRequestInput } from "@routes/types";
import type { ServiceResult } from "@services/types";

function collectDartZoneKeys(batch: EventsBatchRequestInput): string[] {
  const keys = new Set<string>();
  for (const stage of batch.stages) {
    for (const turn of stage.turns) {
      for (const dart of turn.darts) {
        if (dart.intendedZoneKey) keys.add(dart.intendedZoneKey);
        keys.add(dart.hitZoneKey);
      }
    }
  }
  return [...keys];
}

function collectDeclaredResultKeys(batch: EventsBatchRequestInput): string[] {
  const keys = new Set<string>();
  for (const stage of batch.stages)
    for (const turn of stage.turns)
      for (const dart of turn.darts)
        if (dart.declaredResultKey) keys.add(dart.declaredResultKey);
  return [...keys];
}

/** Resolves stage-type, dart-zone and declared-result keys referenced by a batch to their lookup ids. */
export async function resolveBatchIdMaps(
  db: ReturnType<typeof getDb>,
  batch: EventsBatchRequestInput,
): Promise<
  ServiceResult<{
    stageTypeIdMap: Map<string, number>;
    zoneIdMap: Map<string, number>;
    declarationIdMap: Map<string, number>;
  }>
> {
  const stageTypeIdMap = await findStageTypeIdMap(db);
  const zoneKeys = collectDartZoneKeys(batch);
  const zoneIdMap =
    zoneKeys.length > 0
      ? await findDartZoneIdMap(db)
      : new Map<string, number>();
  const unresolvedZoneKey = zoneKeys.find((k) => !zoneIdMap.has(k));
  if (unresolvedZoneKey) {
    return {
      ok: false,
      code: "VALIDATION_FAILED",
      details: { reason: `unknown dart zone key: ${unresolvedZoneKey}` },
    };
  }

  const declaredKeys = collectDeclaredResultKeys(batch);
  const declarationIdMap =
    declaredKeys.length > 0
      ? await findDartDeclarationIdMap(db)
      : new Map<string, number>();
  const unresolvedDeclaredKey = declaredKeys.find(
    (k) => !declarationIdMap.has(k),
  );
  if (unresolvedDeclaredKey) {
    return {
      ok: false,
      code: "VALIDATION_FAILED",
      details: {
        reason: `unknown declared result key: ${unresolvedDeclaredKey}`,
      },
    };
  }

  const unresolvedStageTypeKey = batch.stages.find(
    (stage) => !stageTypeIdMap.has(stage.stageTypeKey),
  )?.stageTypeKey;
  if (unresolvedStageTypeKey) {
    return {
      ok: false,
      code: "VALIDATION_FAILED",
      details: { reason: `unknown stageTypeKey: ${unresolvedStageTypeKey}` },
    };
  }

  return { ok: true, data: { stageTypeIdMap, zoneIdMap, declarationIdMap } };
}

/** Assembles the stage/turn/dart insert-payload arrays from a batch and its resolved id maps. */
export function buildBatchInsertPayload(
  batch: EventsBatchRequestInput,
  stageIds: Map<string, string>,
  stageTypeIdMap: Map<string, number>,
  zoneIdMap: Map<string, number>,
  declarationIdMap: Map<string, number>,
) {
  const insertStages = batch.stages.map((stage) => ({
    id: stageIds.get(stage.clientKey)!,
    parentStageId: stage.parentClientKey
      ? stageIds.get(stage.parentClientKey)!
      : null,
    stageTypeId: stageTypeIdMap.get(stage.stageTypeKey)!,
    sequenceNumber: stage.sequence,
  }));

  const insertTurns = batch.stages.flatMap((stage) =>
    stage.turns.map((turn) => ({
      id: generateId(),
      stageId: stageIds.get(stage.clientKey)!,
      participantId: turn.participantRef,
      sequenceNumber: turn.sequence,
      totalScore: turn.totalScore,
      kept: turn.kept,
      completedAt: turn.completedAt,
      darts: turn.darts.map((dart) => ({
        id: generateId(),
        dartNumber: dart.sequence,
        intendedTargetNumber: dart.intendedTargetNumber,
        intendedZoneId: dart.intendedZoneKey
          ? zoneIdMap.get(dart.intendedZoneKey)!
          : null,
        hitTargetNumber: dart.hitTargetNumber,
        hitZoneId: zoneIdMap.get(dart.hitZoneKey)!,
        score: dart.score,
        locationX: dart.locationX,
        locationY: dart.locationY,
        declaredResultId: dart.declaredResultKey
          ? declarationIdMap.get(dart.declaredResultKey)!
          : null,
        picks: dart.picks?.map((targetNumber, index) => ({
          id: generateId(),
          pickNumber: index + 1,
          targetNumber,
        })),
      })),
    })),
  );

  return { insertStages, insertTurns };
}
