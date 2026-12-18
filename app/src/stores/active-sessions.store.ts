import {
  completeSession,
  fetchActiveSessions,
  type SessionActiveData,
} from "@client/api/sessions";
import { staleEmptySessions } from "@lib/game/empty-sessions";
import type { ActiveSessionsStore, DeviceRecordsAccess } from "@lib/types";

/**
 * Abandons every listed session that is empty on this device and older than
 * the empty-session threshold, all at once. Each success drops its device
 * record; a failure leaves session and record for the next load.
 *
 * @returns The ids that were abandoned.
 */
async function abandonStaleEmpty(
  sessions: SessionActiveData[],
  device: DeviceRecordsAccess,
): Promise<Set<string>> {
  const stale = staleEmptySessions(sessions, device.records(), new Date());
  const results = await Promise.allSettled(
    stale.map((session) =>
      completeSession(session.sessionId, "ABANDONED").then(
        () => session.sessionId,
      ),
    ),
  );
  const abandoned = new Set<string>();
  for (const result of results) {
    if (result.status !== "fulfilled") continue;
    device.drop(result.value);
    abandoned.add(result.value);
  }
  return abandoned;
}

/**
 * The player's active sessions, shared by every scope on the page that lists
 * them (`/games`' card visibility and the resume deck). Nothing loads until a
 * scope calls `load()`; every later or concurrent call awaits the same fetch,
 * so a page fetches at most once. A failed fetch leaves `sessions` empty and
 * sets `failed`; each consumer picks its own fallback.
 *
 * @param beginSync - Called as the fetch starts; the function it returns is
 *   called once with the listed session ids when the fetch succeeds, never on
 *   failure. Registration wires it to the `game` store's device records.
 * @param device - The `game` store's records. With it, a successful load
 *   abandons the sessions that are empty here and older than 12 hours and
 *   leaves them out of `sessions`; `loaded` turns true once that settles.
 */
export function activeSessionsStore(
  beginSync?: () => (sessionIds: string[]) => void,
  device?: DeviceRecordsAccess,
) {
  let pending: Promise<void> | null = null;
  return {
    sessions: [] as ActiveSessionsStore["sessions"],
    loaded: false,
    failed: false,

    load(this: ActiveSessionsStore): Promise<void> {
      if (pending) return pending;
      const finishSync = beginSync?.();
      pending = fetchActiveSessions()
        .then(
          async (sessions) => {
            finishSync?.(sessions.map((session) => session.sessionId));
            const abandoned = device
              ? await abandonStaleEmpty(sessions, device)
              : new Set<string>();
            this.sessions = sessions.filter(
              (session) => !abandoned.has(session.sessionId),
            );
          },
          () => {
            this.sessions = [];
            this.failed = true;
          },
        )
        .finally(() => {
          this.loaded = true;
        });
      return pending;
    },
  };
}
