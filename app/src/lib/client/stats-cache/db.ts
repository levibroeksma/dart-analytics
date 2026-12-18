export const STATS_DB_NAME = "dart-stats";
export const STATS_SCHEMA_VERSION = 6;

const STORES = [
  "sectionResults",
  "coverage",
  "sessionLists",
  "meta",
  "replayPages",
] as const;

/**
 * Opens the statistics cache database, wiping and recreating every store on
 * a version bump (`10-Statistics/00-Overview.md` §7: "schema bump wipes all
 * stores"). `replayPages` joined `STORES` in phase 5b (D371 decision 7);
 * `STATS_SCHEMA_VERSION` 3 (D372 decision 12) wipes every store
 * again for the cache key's move from a bare `gameTypeKey` to a general
 * scope key, without changing `STORES` itself; `STATS_SCHEMA_VERSION` 5
 * wipes every store again, discarding any cache keyed to an exercise type
 * erased by migration `0048`; `STATS_SCHEMA_VERSION` 6 wipes them once more
 * as windows move to local midnight, which changes every cache key; `facts` joins in its own future phase, each
 * bumping `STATS_SCHEMA_VERSION`.
 *
 * Returns `null` when IndexedDB is missing or the open fails for any reason
 * (private browsing, quota, a blocked upgrade) — every caller degrades to
 * network-only rather than throwing.
 */
export async function openStatsDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return null;
  try {
    return await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(STATS_DB_NAME, STATS_SCHEMA_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        for (const name of Array.from(db.objectStoreNames)) {
          db.deleteObjectStore(name);
        }
        for (const store of STORES) db.createObjectStore(store);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error("stats db upgrade blocked"));
    });
  } catch {
    return null;
  }
}
