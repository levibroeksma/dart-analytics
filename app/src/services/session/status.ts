import { getDb } from "@db/client";
import {
  findGameStatusId,
  findSessionRow,
  finishSessionRecords,
} from "@repositories/session.repository";
import type { UpdateSessionRequestInput } from "@routes/types";
import type { ServiceResult } from "@services/types";

const TERMINAL_TARGETS = new Set(["COMPLETED", "ABANDONED"]);

export async function updateSessionStatus(
  playerId: string,
  sessionId: string,
  input: UpdateSessionRequestInput,
): Promise<
  ServiceResult<{ sessionId: string; statusKey: string; completedAt: string }>
> {
  const db = getDb();
  const session = await findSessionRow(db, sessionId);
  if (!session) return { ok: false, code: "NOT_FOUND" };
  if (session.playerId !== playerId)
    return { ok: false, code: "SESSION_OWNERSHIP_MISMATCH" };

  if (!TERMINAL_TARGETS.has(input.status)) {
    return {
      ok: false,
      code: "INVALID_STATUS_TRANSITION",
      details: { reason: `unsupported target status ${input.status}` },
    };
  }

  const activeStatusId = await findGameStatusId(db, "ACTIVE");
  if (session.statusId !== activeStatusId) {
    return { ok: false, code: "SESSION_ALREADY_COMPLETED" };
  }

  const targetStatusId = await findGameStatusId(db, input.status);
  if (!targetStatusId) return { ok: false, code: "INTERNAL_ERROR" };

  const completedAt = input.completedAt ?? new Date().toISOString();
  await finishSessionRecords(sessionId, targetStatusId, completedAt);

  return {
    ok: true,
    data: { sessionId, statusKey: input.status, completedAt },
  };
}
