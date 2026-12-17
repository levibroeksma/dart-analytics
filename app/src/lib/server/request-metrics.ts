import { AsyncLocalStorage } from "node:async_hooks";
import type { RequestMetrics } from "./types";

const scope = new AsyncLocalStorage<RequestMetrics>();

/**
 * Runs `fn` inside a fresh per-request metrics scope and returns its result
 * with the Neon HTTP calls it made. Concurrent scopes never share a record.
 */
export async function runWithMetrics<T>(
  fn: () => Promise<T>,
): Promise<{ result: T; metrics: RequestMetrics }> {
  const metrics: RequestMetrics = { dbCalls: 0, dbMs: 0 };
  const result = await scope.run(metrics, fn);
  return { result, metrics };
}

/** Adds one database call of `ms` to the current scope; a no-op outside one. */
export function recordDbCall(ms: number): void {
  const metrics = scope.getStore();
  if (!metrics) return;
  metrics.dbCalls += 1;
  metrics.dbMs += ms;
}

/**
 * `fetch`, timed: every call, resolved or rejected, is recorded as one
 * database call. Installed as Neon's `fetchFunction` in `db/client.ts`.
 */
export async function timedFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const started = performance.now();
  try {
    return await globalThis.fetch(input, init);
  } finally {
    recordDbCall(performance.now() - started);
  }
}
