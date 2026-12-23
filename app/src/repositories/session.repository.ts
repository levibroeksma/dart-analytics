import { and, eq, isNull, or, sql, type SQL } from "drizzle-orm";
import {
  activities,
  activityConfigurations,
  captureModes,
  configurationTemplates,
  dartDeclarations,
  dartPicks,
  dartZones,
  darts,
  exerciseConfigurations,
  exerciseRulesetVersions,
  exerciseSessions,
  exerciseStages,
  exerciseTypes,
  gameStatuses,
  gameTypes,
  inputModes,
  participantTypes,
  participants,
  players,
  rulesetVersions,
  sessionWriteIdempotency,
  stageTypes,
  turns,
  vActiveSessions,
  vConfigurationPresets,
} from "@db/schema";
import { getDb, withTransaction } from "@db/client";
import type {
  ActiveSessionSummary,
  BatchInsertInput,
  ConfigurationTemplateRow,
  CreateSessionRecordsInput,
  ExistingTurnCounts,
  GameTypeRulesetRow,
  IdempotencyRecord,
  SessionRow,
} from "./interfaces";

type Db = ReturnType<typeof getDb>;

/**
 * Converts a dart landing coordinate to the string form Drizzle's default
 * `numeric` column type expects on write. Postgres `NUMERIC` round-trips
 * through node-postgres as text, not a JS number, since a JS number cannot
 * represent arbitrary-precision decimals; `null` is passed through rather
 * than stringified to `"null"`.
 */
function toNumericString(value: number | null): string | null {
  return value === null ? null : String(value);
}

export async function findGameTypeAndRuleset(
  db: Db,
  gameTypeKey: string,
  rulesetVersionKey: string,
): Promise<GameTypeRulesetRow | undefined> {
  const [row] = await db
    .select({ gameTypeId: gameTypes.id, rulesetVersionId: rulesetVersions.id })
    .from(gameTypes)
    .innerJoin(rulesetVersions, eq(rulesetVersions.gameTypeId, gameTypes.id))
    .where(
      and(
        eq(gameTypes.implementationKey, gameTypeKey),
        eq(rulesetVersions.implementationKey, rulesetVersionKey),
      ),
    )
    .limit(1);
  return row;
}

export async function findCaptureModeId(
  db: Db,
  key: string,
): Promise<number | undefined> {
  const [row] = await db
    .select({ id: captureModes.id })
    .from(captureModes)
    .where(eq(captureModes.implementationKey, key))
    .limit(1);
  return row?.id;
}

export async function findInputModeId(
  db: Db,
  key: string,
): Promise<number | undefined> {
  const [row] = await db
    .select({ id: inputModes.id })
    .from(inputModes)
    .where(eq(inputModes.implementationKey, key))
    .limit(1);
  return row?.id;
}

export async function findGameStatusId(
  db: Db,
  key: string,
): Promise<number | undefined> {
  const [row] = await db
    .select({ id: gameStatuses.id })
    .from(gameStatuses)
    .where(eq(gameStatuses.implementationKey, key))
    .limit(1);
  return row?.id;
}

export async function findExerciseTypeId(
  db: Db,
  key: string,
): Promise<string | undefined> {
  const [row] = await db
    .select({ id: exerciseTypes.id })
    .from(exerciseTypes)
    .where(eq(exerciseTypes.implementationKey, key))
    .limit(1);
  return row?.id;
}

export async function findParticipantTypeId(
  db: Db,
  key: string,
): Promise<number | undefined> {
  const [row] = await db
    .select({ id: participantTypes.id })
    .from(participantTypes)
    .where(eq(participantTypes.implementationKey, key))
    .limit(1);
  return row?.id;
}

/** A seeded lookup with an implementation key. */
type KeyedLookup =
  typeof stageTypes | typeof dartZones | typeof dartDeclarations;

async function implementationKeyIdMap(
  db: Db,
  table: KeyedLookup,
): Promise<Map<string, number>> {
  const rows: { id: number; key: string }[] = await db
    .select({ id: table.id, key: table.implementationKey })
    .from(table);
  return new Map(rows.map((r) => [r.key, r.id]));
}

export function findStageTypeIdMap(db: Db): Promise<Map<string, number>> {
  return implementationKeyIdMap(db, stageTypes);
}

export function findDartZoneIdMap(db: Db): Promise<Map<string, number>> {
  return implementationKeyIdMap(db, dartZones);
}

/** The declared-result lookup (`dart_declarations`, migration `0057`) by implementation key. */
export function findDartDeclarationIdMap(db: Db): Promise<Map<string, number>> {
  return implementationKeyIdMap(db, dartDeclarations);
}

export async function findPlayerDisplayName(
  db: Db,
  playerId: string,
): Promise<string | undefined> {
  const [row] = await db
    .select({ displayName: players.displayName })
    .from(players)
    .where(eq(players.id, playerId))
    .limit(1);
  return row?.displayName;
}

export async function findConfigurationTemplate(
  db: Db,
  templateId: string,
  gameTypeId: string,
  playerId: string,
): Promise<ConfigurationTemplateRow | undefined> {
  const [row] = await db
    .select({
      id: configurationTemplates.id,
      configuration: configurationTemplates.configuration,
    })
    .from(configurationTemplates)
    .where(
      and(
        eq(configurationTemplates.id, templateId),
        eq(configurationTemplates.gameTypeId, gameTypeId),
        or(
          isNull(configurationTemplates.playerId),
          eq(configurationTemplates.playerId, playerId),
        ),
      ),
    )
    .limit(1);
  return row;
}

export async function findSessionRow(
  db: Db,
  sessionId: string,
): Promise<SessionRow | undefined> {
  const [row] = await db
    .select({
      id: exerciseSessions.id,
      playerId: exerciseSessions.playerId,
      statusId: exerciseSessions.statusId,
      rulesetVersionKey: rulesetVersions.implementationKey,
      exerciseRulesetVersionKey: exerciseRulesetVersions.implementationKey,
      captureModeKey: captureModes.implementationKey,
      inputModeKey: inputModes.implementationKey,
    })
    .from(exerciseSessions)
    .leftJoin(
      rulesetVersions,
      eq(rulesetVersions.id, exerciseSessions.rulesetVersionId),
    )
    .leftJoin(
      exerciseRulesetVersions,
      eq(exerciseRulesetVersions.id, exerciseSessions.exerciseRulesetVersionId),
    )
    .leftJoin(captureModes, eq(captureModes.id, exerciseSessions.captureModeId))
    .leftJoin(inputModes, eq(inputModes.id, exerciseSessions.inputModeId))
    .where(eq(exerciseSessions.id, sessionId))
    .limit(1);
  return row;
}

export async function findSessionConfiguration(
  db: Db,
  sessionId: string,
): Promise<Record<string, unknown> | undefined> {
  const [row] = await db
    .select({ configuration: exerciseConfigurations.configuration })
    .from(exerciseConfigurations)
    .where(eq(exerciseConfigurations.exerciseSessionId, sessionId))
    .limit(1);
  return row?.configuration as Record<string, unknown> | undefined;
}

export async function findSessionParticipantIds(
  db: Db,
  sessionId: string,
): Promise<string[]> {
  const rows = await db
    .select({ id: participants.id })
    .from(participants)
    .where(eq(participants.exerciseSessionId, sessionId));
  return rows.map((r) => r.id);
}

export async function countTurnsForSession(
  db: Db,
  sessionId: string,
): Promise<ExistingTurnCounts> {
  const rows = await db
    .select({
      participantId: turns.participantId,
      count: sql<number>`count(*)::int`,
    })
    .from(turns)
    .innerJoin(exerciseStages, eq(exerciseStages.id, turns.exerciseStageId))
    .where(eq(exerciseStages.exerciseSessionId, sessionId))
    .groupBy(turns.participantId);
  return Object.fromEntries(rows.map((r) => [r.participantId, r.count]));
}

export async function findIdempotencyRecord(
  db: Db,
  sessionId: string,
  idempotencyKey: string,
): Promise<IdempotencyRecord | undefined> {
  const [row] = await db
    .select({
      normalizedPayloadHash: sessionWriteIdempotency.normalizedPayloadHash,
      result: sessionWriteIdempotency.result,
    })
    .from(sessionWriteIdempotency)
    .where(
      and(
        eq(sessionWriteIdempotency.sessionId, sessionId),
        eq(sessionWriteIdempotency.idempotencyKey, idempotencyKey),
      ),
    )
    .limit(1);
  return row;
}

/**
 * Active (unfinished) sessions for a player, read from `v_active_sessions` alone.
 *
 * `isRoutineStep` is true for a routine step (migration 0054; standalone
 * sessions are false). `configuration` is the session's configuration snapshot,
 * NULL if absent.
 */
export async function findActiveSessions(db: Db, playerId: string) {
  const rows = await db
    .select({
      sessionId: vActiveSessions.sessionId,
      gameTypeKey: vActiveSessions.gameTypeKey,
      gameTypeName: vActiveSessions.gameTypeName,
      captureModeKey: vActiveSessions.captureModeKey,
      inputModeKey: vActiveSessions.inputModeKey,
      rulesetVersionKey: vActiveSessions.rulesetVersionKey,
      startedAt: vActiveSessions.startedAt,
      isRoutineStep: vActiveSessions.isRoutineStep,
      configuration: vActiveSessions.configuration,
    })
    .from(vActiveSessions)
    .where(eq(vActiveSessions.playerId, playerId));
  return rows.map((row) => ({
    ...row,
    isRoutineStep: row.isRoutineStep === true,
    configuration: row.configuration as Record<string, unknown> | null,
  }));
}

/** The player's first session matching every condition, scoped by `player_id` first. */
async function findActiveSessionWhere(
  db: Db,
  playerId: string,
  ...conditions: SQL[]
): Promise<ActiveSessionSummary | undefined> {
  const [row] = await db
    .select({
      sessionId: exerciseSessions.id,
      startedAt: exerciseSessions.startedAt,
    })
    .from(exerciseSessions)
    .where(and(eq(exerciseSessions.playerId, playerId), ...conditions))
    .limit(1);
  return row;
}

export async function findActiveSessionForGameType(
  db: Db,
  playerId: string,
  gameTypeId: string,
): Promise<ActiveSessionSummary | undefined> {
  return findActiveSessionWhere(
    db,
    playerId,
    eq(exerciseSessions.gameTypeId, gameTypeId),
    isNull(exerciseSessions.completedAt),
  );
}

/**
 * The player's open session for a non-game exercise type. Mirrors
 * `findActiveSessionForGameType` for the half of `uq_sessions_single_active`
 * that keys on `exercise_type_id` (migration `0034`).
 */
export async function findActiveSessionForExerciseType(
  db: Db,
  playerId: string,
  exerciseTypeId: string,
): Promise<ActiveSessionSummary | undefined> {
  return findActiveSessionWhere(
    db,
    playerId,
    eq(exerciseSessions.exerciseTypeId, exerciseTypeId),
    isNull(exerciseSessions.gameTypeId),
    isNull(exerciseSessions.completedAt),
  );
}

export async function findConfigurationPresets(
  db: Db,
  gameTypeKey: string,
  playerId: string,
) {
  return db
    .select({
      configurationTemplateId: vConfigurationPresets.configurationTemplateId,
      gameTypeKey: vConfigurationPresets.gameTypeKey,
      name: vConfigurationPresets.name,
      description: vConfigurationPresets.description,
      configuration: vConfigurationPresets.configuration,
      isSystemTemplate: vConfigurationPresets.isSystemTemplate,
    })
    .from(vConfigurationPresets)
    .where(
      and(
        eq(vConfigurationPresets.gameTypeKey, gameTypeKey),
        or(
          isNull(vConfigurationPresets.playerId),
          eq(vConfigurationPresets.playerId, playerId),
        ),
      ),
    );
}

type Tx = Parameters<typeof withTransaction>[0] extends (tx: infer T) => unknown
  ? T
  : never;

export async function insertActivityRecord(
  tx: Tx,
  input: { activityId: string; playerId: string; activeStatusId: number },
): Promise<void> {
  const now = new Date().toISOString();
  await tx.insert(activities).values({
    id: input.activityId,
    playerId: input.playerId,
    statusId: input.activeStatusId,
    startedAt: now,
    createdAt: now,
  });
}

export async function insertExerciseSessionRecord(
  tx: Tx,
  input: CreateSessionRecordsInput,
): Promise<{ sessionId: string }> {
  const now = new Date().toISOString();
  await tx.insert(exerciseSessions).values({
    id: input.sessionId,
    activityId: input.activityId,
    playerId: input.playerId,
    gameTypeId: input.gameTypeId ?? null,
    captureModeId: input.captureModeId ?? null,
    inputModeId: input.inputModeId ?? null,
    statusId: input.activeStatusId,
    rulesetVersionId: input.rulesetVersionId ?? null,
    exerciseTypeId: input.exerciseTypeId,
    exerciseRulesetVersionId: input.exerciseRulesetVersionId ?? null,
    routineStepSequenceNumber: input.routineStepSequenceNumber ?? null,
    startedAt: now,
    createdAt: now,
  });
  await tx.insert(exerciseConfigurations).values({
    id: input.configurationId,
    exerciseSessionId: input.sessionId,
    configuration: input.configuration,
    createdAt: now,
  });
  await tx.insert(participants).values(
    input.participants.map((participant) => ({
      id: participant.id,
      exerciseSessionId: input.sessionId,
      participantTypeId: participant.participantTypeId,
      playerId: participant.playerId,
      displayName: participant.displayName,
      createdAt: now,
    })),
  );
  return { sessionId: input.sessionId };
}

export async function insertSessionRecords(
  input: CreateSessionRecordsInput,
): Promise<{ sessionId: string }> {
  return withTransaction(async (tx) => {
    await insertActivityRecord(tx, {
      activityId: input.activityId,
      playerId: input.playerId,
      activeStatusId: input.activeStatusId,
    });
    return insertExerciseSessionRecord(tx, input);
  });
}

export async function findExerciseRulesetVersionId(
  db: Db,
  key: string,
): Promise<string | undefined> {
  const [row] = await db
    .select({ id: exerciseRulesetVersions.id })
    .from(exerciseRulesetVersions)
    .where(eq(exerciseRulesetVersions.implementationKey, key))
    .limit(1);
  return row?.id;
}

/** The `exercise_stages` rows of a batch. */
function batchStageRows(input: BatchInsertInput, now: string) {
  return input.stages.map((stage) => ({
    id: stage.id,
    exerciseSessionId: input.sessionId,
    parentStageId: stage.parentStageId,
    stageTypeId: stage.stageTypeId,
    sequenceNumber: stage.sequenceNumber,
    createdAt: now,
  }));
}

/** The `turns` rows of a batch. */
function batchTurnRows(input: BatchInsertInput, now: string) {
  return input.turns.map((turn) => ({
    id: turn.id,
    exerciseStageId: turn.stageId,
    participantId: turn.participantId,
    sequenceNumber: turn.sequenceNumber,
    totalScore: turn.totalScore,
    kept: turn.kept,
    completedAt: turn.completedAt,
    createdAt: now,
  }));
}

/** The `darts` rows of a batch, every turn's darts in turn order. */
function batchDartRows(input: BatchInsertInput, now: string) {
  return input.turns.flatMap((turn) =>
    turn.darts.map((dart) => ({
      id: dart.id,
      turnId: turn.id,
      dartNumber: dart.dartNumber,
      intendedTargetNumber: dart.intendedTargetNumber,
      intendedZoneId: dart.intendedZoneId,
      hitTargetNumber: dart.hitTargetNumber,
      hitZoneId: dart.hitZoneId,
      score: dart.score,
      locationX: toNumericString(dart.locationX),
      locationY: toNumericString(dart.locationY),
      declaredResultId: dart.declaredResultId ?? null,
      createdAt: now,
    })),
  );
}

/** The `dart_picks` rows of a batch, every dart's picks in pick order. */
function batchPickRows(input: BatchInsertInput, now: string) {
  return input.turns.flatMap((turn) =>
    turn.darts.flatMap((dart) =>
      (dart.picks ?? []).map((pick) => ({
        id: pick.id,
        dartId: dart.id,
        pickNumber: pick.pickNumber,
        targetNumber: pick.targetNumber,
        createdAt: now,
      })),
    ),
  );
}

export async function insertBatchRecords(
  input: BatchInsertInput,
): Promise<{ stages: number; turns: number; darts: number }> {
  return withTransaction(async (tx) => {
    const now = new Date().toISOString();
    const stageRows = batchStageRows(input, now);
    const turnRows = batchTurnRows(input, now);
    const dartRows = batchDartRows(input, now);
    const pickRows = batchPickRows(input, now);
    const created = {
      stages: stageRows.length,
      turns: turnRows.length,
      darts: dartRows.length,
    };

    if (stageRows.length > 0) {
      await tx.insert(exerciseStages).values(stageRows);
    }
    if (turnRows.length > 0) {
      await tx.insert(turns).values(turnRows);
    }
    if (dartRows.length > 0) {
      await tx.insert(darts).values(dartRows);
    }
    if (pickRows.length > 0) {
      await tx.insert(dartPicks).values(pickRows);
    }

    await tx.insert(sessionWriteIdempotency).values({
      id: input.idempotencyRecordId,
      sessionId: input.sessionId,
      idempotencyKey: input.idempotencyKey,
      normalizedPayloadHash: input.normalizedPayloadHash,
      result: { created },
      createdAt: now,
    });

    return created;
  });
}

export async function updateSessionStatusRecord(
  db: Db | Tx,
  sessionId: string,
  statusId: number,
  completedAt: string,
): Promise<void> {
  await (db as Db)
    .update(exerciseSessions)
    .set({ statusId, completedAt })
    .where(eq(exerciseSessions.id, sessionId));
}

/**
 * Closes a standalone game's activity with its session's terminal status and
 * instant. A training activity (one with an `activity_configurations`
 * snapshot) holds several step sessions and closes through
 * `completeTraining`/`abandonTraining`, so it is left open here.
 */
async function closeStandaloneActivityRecord(
  db: Db | Tx,
  sessionId: string,
  statusId: number,
  completedAt: string,
): Promise<void> {
  await (db as Db)
    .update(activities)
    .set({ statusId, completedAt })
    .where(
      and(
        isNull(activities.completedAt),
        sql`${activities.id} = (select ${exerciseSessions.activityId} from ${exerciseSessions} where ${exerciseSessions.id} = ${sessionId})`,
        sql`not exists (select 1 from ${activityConfigurations} where ${activityConfigurations.activityId} = ${activities.id})`,
      ),
    );
}

/** Terminal session transition plus its standalone activity close, atomically. */
export async function finishSessionRecords(
  sessionId: string,
  statusId: number,
  completedAt: string,
): Promise<void> {
  await withTransaction(async (tx) => {
    await updateSessionStatusRecord(tx, sessionId, statusId, completedAt);
    await closeStandaloneActivityRecord(tx, sessionId, statusId, completedAt);
  });
}
