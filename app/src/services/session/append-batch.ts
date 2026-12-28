import { getDb } from "@db/client";
import { generateId } from "@lib/id";
import {
  countTurnsForSession,
  findGameStatusId,
  findIdempotencyRecord,
  findSessionConfiguration,
  findSessionParticipantIds,
  findSessionRow,
  insertBatchRecords,
} from "@repositories/session.repository";
import { exerciseRulesetWritesDarts } from "@services/exercise-rulesets/registry";
import { getRulesetValidator } from "@services/rulesets/registry";
import {
  hashBatchPayload,
  hashBatchPayloadWithDefaults,
} from "@services/session/batch-hash";
import {
  buildBatchInsertPayload,
  resolveBatchIdMaps,
} from "@services/session/batch-records";
import { resolveBatchStructure } from "@services/session/batch-structure";
import type { SessionRow } from "@repositories/interfaces";
import type { EventsBatchRequestInput } from "@routes/types";
import type { AppendBatchResult, ServiceResult } from "@services/types";

/**
 * Runs the session's own ruleset rules over one batch. A game session is
 * validated by its `RulesetValidator` (the registry's only kind); a training
 * routine's dart-exercise step carries an exercise ruleset instead, which
 * validates configuration only, so its batch is admitted on `appendBatch`'s
 * structural checks alone (D277). A capture pair is required only once a
 * batch actually carries a turn — a dart-less batch (Warm-Up's
 * `EXERCISE_SECTION` stages) needs no capture pair and no ruleset check,
 * since there is no dart to validate (D281).
 */
async function validateBatchAgainstRuleset(
  db: ReturnType<typeof getDb>,
  session: SessionRow,
  batch: EventsBatchRequestInput,
): Promise<ServiceResult<null>> {
  const hasTurns = batch.stages.some((stage) => stage.turns.length > 0);
  if (!hasTurns) return { ok: true, data: null };

  if (!session.captureModeKey || !session.inputModeKey) {
    return { ok: false, code: "INTERNAL_ERROR" };
  }
  const config = await findSessionConfiguration(db, session.id);
  if (!config) return { ok: false, code: "INTERNAL_ERROR" };

  if (!session.rulesetVersionKey) {
    return exerciseRulesetWritesDarts(session.exerciseRulesetVersionKey)
      ? { ok: true, data: null }
      : { ok: false, code: "INTERNAL_ERROR" };
  }

  const validator = getRulesetValidator(session.rulesetVersionKey);
  if (!validator) return { ok: false, code: "INTERNAL_ERROR" };

  const validation = validator.validateBatch({
    config,
    batch,
    existingTurnCounts: await countTurnsForSession(db, session.id),
    captureModeKey: session.captureModeKey,
    inputModeKey: session.inputModeKey,
  });
  return validation.valid
    ? { ok: true, data: null }
    : {
        ok: false,
        code: validation.code,
        details: { issues: validation.issues },
      };
}

/**
 * The stored result of a batch already written under this idempotency key,
 * or a failure when the key is reused with a different payload.
 */
async function replayIdempotentBatch(
  existing: { normalizedPayloadHash: string; result: unknown },
  hash: string,
  batch: EventsBatchRequestInput,
): Promise<ServiceResult<AppendBatchResult>> {
  const stored = existing.normalizedPayloadHash;
  if (
    stored !== hash &&
    stored !== (await hashBatchPayloadWithDefaults(batch))
  ) {
    return {
      ok: false,
      code: "IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_PAYLOAD",
    };
  }
  return { ok: true, data: existing.result as AppendBatchResult };
}

export async function appendBatch(
  playerId: string,
  sessionId: string,
  idempotencyKey: string,
  batch: EventsBatchRequestInput,
): Promise<ServiceResult<AppendBatchResult>> {
  const db = getDb();

  const session = await findSessionRow(db, sessionId);
  if (!session) return { ok: false, code: "NOT_FOUND" };
  if (session.playerId !== playerId)
    return { ok: false, code: "SESSION_OWNERSHIP_MISMATCH" };

  const activeStatusId = await findGameStatusId(db, "ACTIVE");
  if (session.statusId !== activeStatusId)
    return { ok: false, code: "SESSION_ALREADY_COMPLETED" };

  const hash = await hashBatchPayload(batch);
  const existingIdempotency = await findIdempotencyRecord(
    db,
    sessionId,
    idempotencyKey,
  );
  if (existingIdempotency) {
    return replayIdempotentBatch(existingIdempotency, hash, batch);
  }

  const participantIds = await findSessionParticipantIds(db, sessionId);
  const structure = resolveBatchStructure(batch, participantIds);
  if (!structure.ok) return structure;
  const stageIds = structure.data;

  const rulesetCheck = await validateBatchAgainstRuleset(db, session, batch);
  if (!rulesetCheck.ok) return rulesetCheck;

  const idMaps = await resolveBatchIdMaps(db, batch);
  if (!idMaps.ok) return idMaps;
  const { stageTypeIdMap, zoneIdMap, declarationIdMap } = idMaps.data;

  const { insertStages, insertTurns } = buildBatchInsertPayload(
    batch,
    stageIds,
    stageTypeIdMap,
    zoneIdMap,
    declarationIdMap,
  );

  const result = await insertBatchRecords({
    sessionId,
    idempotencyRecordId: generateId(),
    idempotencyKey,
    normalizedPayloadHash: hash,
    stages: insertStages,
    turns: insertTurns,
  });

  return { ok: true, data: { created: result } };
}
