import type { SessionActiveData } from "@client/api/sessions";
import type { DeviceSessionRecords } from "@lib/types";

/**
 * Shared reconciliation decision table (identical on setup and play, and
 * across every game). The only implementation — each game's setup and play
 * data factories import this directly and pass their own `gameTypeKey`, so a
 * session belonging to another game is never matched here. It never ends a
 * session: only the player abandons one (D460).
 *
 * "match": this device holds a record for the server's ACTIVE session of
 *   this game type; that record is made current, whichever game was current.
 * "elsewhere": server ACTIVE session this device holds no record for
 *   (another device, or a record lost). Records are left untouched; setup
 *   asks before abandoning it, play shows no session.
 * "no_active": no server ACTIVE session for this game type. This game's
 *   record, if any, is dropped; other games' records are kept.
 *
 * @param gameTypeKey - The game whose ACTIVE session this caller owns; server
 *   sessions for any other game type are ignored entirely.
 */
export async function reconcileActiveSession(
  gameTypeKey: string,
  serverSessions: SessionActiveData[],
  store: DeviceSessionRecords,
): Promise<{
  action: "match" | "elsewhere" | "no_active";
  activeSession: SessionActiveData | null;
}> {
  const serverActive = serverSessions.find(
    (s) => s.gameTypeKey === gameTypeKey,
  );

  if (serverActive) {
    return {
      action: store.select(serverActive.sessionId) ? "match" : "elsewhere",
      activeSession: serverActive,
    };
  }

  const stale = store.recordFor(gameTypeKey);
  if (stale) store.drop(stale.sessionId);
  return { action: "no_active", activeSession: null };
}
