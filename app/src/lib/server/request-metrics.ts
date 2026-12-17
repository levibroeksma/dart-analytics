import { AsyncLocalStorage } from "node:async_hooks";
import type { RequestMetrics } from "./types";

type Scope = { metrics: RequestMetrics; inFlight: number; wallStart: number };

const store = new AsyncLocalStorage<Scope>();

/**
 * Runs `fn` inside a fresh per-request metrics scope and returns its result
 * with the Neon HTTP calls it made. Concurrent scopes never share a record.
 */
export async function runWithMetrics<T>(
  fn: () => Promise<T>,
): Promise<{ result: T; metrics: RequestMetrics }> {
  const scope: Scope = {
    metrics: { dbCalls: 0, dbMs: 0, dbWallMs: 0 },
    inFlight: 0,
    wallStart: 0,
  };
  const result = await store.run(scope, fn);
  return { result, metrics: scope.metrics };
}

/**
 * Starts one database call in the current scope and returns the function
 * that ends it. `dbWallMs` grows only while at least one call is in flight,
 * so parallel calls are not double-counted there. A no-op outside a scope.
 */
export function beginDbCall(
  now: () => number = () => performance.now(),
): () => void {
  const scope = store.getStore();
  if (!scope) return () => {};
  const started = now();
  if (scope.inFlight === 0) scope.wallStart = started;
  scope.inFlight += 1;
  return () => {
    const ended = now();
    scope.metrics.dbCalls += 1;
    scope.metrics.dbMs += ended - started;
    scope.inFlight -= 1;
    if (scope.inFlight === 0) scope.metrics.dbWallMs += ended - scope.wallStart;
  };
}

/**
 * `fetch`, timed: every call, resolved or rejected, is recorded as one
 * database call. Installed as Neon's `fetchFunction` in `db/client.ts`.
 */
export async function timedFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const end = beginDbCall();
  try {
    return await globalThis.fetch(input, init);
  } finally {
    end();
  }
}

/** A duration in ms to one decimal, as `Server-Timing` and the timing log write it. */
function ms(value: number): string {
  return value.toFixed(1);
}

/**
 * The `Server-Timing` value: the time database calls were in flight with
 * their count, then the rest of the request's elapsed time. On Workers the
 * clock moves only on I/O, so `app` is I/O-bound wait, not CPU time; CPU
 * time per invocation is in the Workers observability record.
 */
export function serverTimingHeader(
  metrics: RequestMetrics,
  totalMs: number,
): string {
  const appMs = Math.max(0, totalMs - metrics.dbWallMs);
  return `db;dur=${ms(metrics.dbWallMs)};desc="${metrics.dbCalls} queries", app;dur=${ms(appMs)}`;
}

/**
 * `response` with one `[api-timing]` log line written for Workers
 * observability and, when `exposeHeader` is true, the `Server-Timing` header
 * set on a copy (a response from `fetch` has immutable headers). Never
 * throws: any failure returns `response` untouched, so the API error
 * boundary's envelope always reaches the caller.
 */
export function withTiming(
  response: Response,
  metrics: RequestMetrics,
  totalMs: number,
  path: string,
  exposeHeader: boolean,
): Response {
  try {
    console.info(
      "[api-timing]",
      JSON.stringify({
        path,
        status: response.status,
        dbCalls: metrics.dbCalls,
        dbMs: Number(ms(metrics.dbMs)),
        dbWallMs: Number(ms(metrics.dbWallMs)),
        totalMs: Number(ms(totalMs)),
      }),
    );
    if (!exposeHeader) return response;
    const timed = new Response(response.body, response);
    timed.headers.set("Server-Timing", serverTimingHeader(metrics, totalMs));
    return timed;
  } catch {
    return response;
  }
}
