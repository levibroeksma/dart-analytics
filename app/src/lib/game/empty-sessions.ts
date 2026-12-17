import type { SessionActiveData } from "@client/api/sessions";
import type { LocalGame } from "@lib/types";

/** How long an empty open session may stay open before the active-sessions load abandons it. */
export const EMPTY_SESSION_MAX_AGE_MS = 12 * 60 * 60 * 1000;

/**
 * Whether no dart of this session was thrown on this device: this device
 * holds its record and the record has no turns. The server cannot tell,
 * because turns upload at completion, so a session without a record here is
 * never empty. Routine steps belong to their routine and are never empty.
 */
export function isEmptyHere(
  session: SessionActiveData,
  records: Readonly<Record<string, LocalGame>>,
): boolean {
  if (session.isRoutineStep) return false;
  const record = records[session.sessionId];
  return record !== undefined && record.turns.length === 0;
}

/**
 * The empty sessions strictly older than `EMPTY_SESSION_MAX_AGE_MS`, measured
 * from the server's `startedAt`. A start time ahead of `now` counts as age 0.
 */
export function staleEmptySessions(
  sessions: readonly SessionActiveData[],
  records: Readonly<Record<string, LocalGame>>,
  now: Date,
): SessionActiveData[] {
  return sessions.filter((session) => {
    const age = Math.max(0, now.getTime() - Date.parse(session.startedAt));
    return age > EMPTY_SESSION_MAX_AGE_MS && isEmptyHere(session, records);
  });
}
