import { getDb } from "@db/client";
import { generateId } from "@lib/id";
import {
  findActiveSessionForGameType,
  insertSessionRecords,
} from "@repositories/session.repository";
import { matchesConstraintError } from "@services/db-errors";
import type { CreateSessionRecordsInput } from "@repositories/interfaces";
import type { ServiceResult } from "@services/types";

/**
 * True when the error is the uq_sessions_single_active unique violation
 * (Postgres 23505 on that partial index), i.e. an active session for this
 * (player, game type) already exists.
 *
 * Walks the `cause` chain: drizzle wraps every query error in a
 * `DrizzleQueryError` whose own message is `Failed query: ...` and whose
 * `code`/`constraint` are undefined — the Postgres fields survive only on
 * `cause`. Reading the top-level error alone made a conflict look like an
 * unrelated throw, so it escaped to the middleware boundary as a 500
 * instead of SESSION_ALREADY_ACTIVE (issue #355).
 */
export function isActiveSessionConflict(error: unknown): boolean {
  return matchesConstraintError(error, {
    code: "23505",
    constraint: "uq_sessions_single_active",
  });
}

/**
 * Inserts a new session row set, translating a unique-index race on
 * uq_sessions_single_active into SESSION_ALREADY_ACTIVE when another writer wins.
 */
export async function insertSessionWithActiveGuard(
  db: ReturnType<typeof getDb>,
  params: Pick<
    Required<CreateSessionRecordsInput>,
    | "sessionId"
    | "participants"
    | "playerId"
    | "gameTypeId"
    | "rulesetVersionId"
    | "captureModeId"
    | "inputModeId"
    | "activeStatusId"
    | "exerciseTypeId"
  > & { configuration: Record<string, unknown> },
): Promise<ServiceResult<{ sessionId: string }>> {
  try {
    await insertSessionRecords({
      activityId: generateId(),
      sessionId: params.sessionId,
      configurationId: generateId(),
      participants: params.participants,
      playerId: params.playerId,
      gameTypeId: params.gameTypeId,
      rulesetVersionId: params.rulesetVersionId,
      captureModeId: params.captureModeId,
      inputModeId: params.inputModeId,
      activeStatusId: params.activeStatusId,
      exerciseTypeId: params.exerciseTypeId,
      configuration: params.configuration,
    });
  } catch (error) {
    if (!isActiveSessionConflict(error)) throw error;
    const active = await findActiveSessionForGameType(
      db,
      params.playerId,
      params.gameTypeId,
    );
    return active
      ? {
          ok: false,
          code: "SESSION_ALREADY_ACTIVE",
          details: {
            sessionId: active.sessionId,
            startedAt: active.startedAt,
          },
        }
      : { ok: false, code: "INTERNAL_ERROR" };
  }

  return { ok: true, data: { sessionId: params.sessionId } };
}

/** The `SESSION_ALREADY_ACTIVE` failure when the player has an active session of the game type, else null. */
export async function rejectActiveSession(
  db: ReturnType<typeof getDb>,
  playerId: string,
  gameTypeId: string,
) {
  const existingActive = await findActiveSessionForGameType(
    db,
    playerId,
    gameTypeId,
  );
  if (!existingActive) return null;
  return {
    ok: false as const,
    code: "SESSION_ALREADY_ACTIVE" as const,
    details: {
      sessionId: existingActive.sessionId,
      startedAt: existingActive.startedAt,
    },
  };
}
