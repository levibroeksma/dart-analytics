import { generateId } from "@lib/id";
import type { EventsBatchRequestInput } from "@routes/types";
import type { ServiceResult } from "@services/types";

/**
 * Validates that every stage's parentClientKey and every turn's participantRef
 * resolve to something present in the batch/session.
 */
function validateBatchReferences(
  batch: EventsBatchRequestInput,
  stageIds: Map<string, string>,
  participantIds: string[],
): ServiceResult<void> {
  for (const stage of batch.stages) {
    if (stage.parentClientKey && !stageIds.has(stage.parentClientKey)) {
      return {
        ok: false,
        code: "BATCH_REFERENCE_MISSING",
        details: { clientKey: stage.parentClientKey },
      };
    }
    for (const turn of stage.turns) {
      if (!participantIds.includes(turn.participantRef)) {
        return {
          ok: false,
          code: "BATCH_REFERENCE_MISSING",
          details: { participantRef: turn.participantRef },
        };
      }
    }
  }
  return { ok: true, data: undefined };
}

/** Validates that each stage's turn sequence numbers are positive and unique within the stage. */
function validateBatchOrdering(
  batch: EventsBatchRequestInput,
): ServiceResult<void> {
  for (const stage of batch.stages) {
    const seen = new Set<number>();
    for (const turn of stage.turns) {
      if (turn.sequence <= 0 || seen.has(turn.sequence)) {
        return {
          ok: false,
          code: "BATCH_INCONSISTENT_ORDERING",
          details: { clientKey: turn.clientKey },
        };
      }
      seen.add(turn.sequence);
    }
  }
  return { ok: true, data: undefined };
}

/**
 * Validates structural references and ordering within a batch (parentClientKey
 * resolution, participantRef membership, turn sequence positivity/uniqueness)
 * and resolves each stage's clientKey to a freshly generated stage id.
 */
export function resolveBatchStructure(
  batch: EventsBatchRequestInput,
  participantIds: string[],
): ServiceResult<Map<string, string>> {
  const stageIds = new Map<string, string>();
  for (const stage of batch.stages) stageIds.set(stage.clientKey, generateId());

  const references = validateBatchReferences(batch, stageIds, participantIds);
  if (!references.ok) return references;

  const ordering = validateBatchOrdering(batch);
  if (!ordering.ok) return ordering;

  return { ok: true, data: stageIds };
}
