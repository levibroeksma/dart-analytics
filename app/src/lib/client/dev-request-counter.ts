/** The `/api/*` requests among `entries`, auth-proxy calls left out. */
export function countApiRequests(
  entries: readonly Pick<PerformanceResourceTiming, "name">[],
): number {
  return entries.filter((entry) => {
    const path = new URL(entry.name, "http://local").pathname;
    return path.startsWith("/api/") && !path.startsWith("/api/auth/");
  }).length;
}

/**
 * Development only: logs `[page-requests] <path> <count>` when the page is
 * left, counting the `/api/*` requests it made. A no-op where there is no
 * window to listen on.
 */
export function installDevRequestCounter(): void {
  if (typeof globalThis.addEventListener !== "function") return;
  globalThis.addEventListener("pagehide", () => {
    const entries = performance.getEntriesByType(
      "resource",
    ) as PerformanceResourceTiming[];
    console.info(
      "[page-requests]",
      globalThis.location.pathname,
      countApiRequests(entries),
    );
  });
}
