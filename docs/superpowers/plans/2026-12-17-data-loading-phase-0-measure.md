# Data Loading Phase 0 — Request Timing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Measure database round trips and time per API request, and requests per page, without changing behaviour.

**Architecture:** Neon's HTTP driver takes a global `neonConfig.fetchFunction`. A wrapper counts and times every Neon call into a per-request `AsyncLocalStorage` record that the middleware opens. The middleware writes a `Server-Timing` header and one structured log line per `/api/*` request; Workers observability (already enabled in `wrangler.jsonc`) keeps the logs. A dev-only client hook logs the number of `/api/*` requests a page made.

**Tech Stack:** Astro on Cloudflare Workers (`nodejs_compat`), `@neondatabase/serverless` 1.2.2, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-17-data-loading-design.md` (Phases, item 0)

## Global Constraints

- No change to any response body or status code.
- Header format, exact: `Server-Timing: db;dur=<ms, 1 decimal>;desc="<n> queries", app;dur=<ms, 1 decimal>`.
- Log line, exact prefix: `[api-timing]`, followed by JSON `{ path, status, dbCalls, dbMs, totalMs }` (numbers in ms, 1 decimal; `dbCalls` is a count of Neon HTTP calls).
- The client counter runs only when `import.meta.env.DEV` is true.

## Review Focus

- A request that throws inside the handler still gets its timing line (the error boundary path in `middleware.ts`).
- Parallel queries (`Promise.all`) in one request are all counted: `dbCalls` equals the number of Neon calls, and `dbMs` is summed wall time per call, not elapsed time.
- A Neon call made outside any request scope (scripts, tests) must not throw.
- Transactional writes over the WebSocket `Pool` (`withTransaction`) are not counted. That is a documented gap: the log says HTTP calls only.
- `/api/auth/*` proxy routes skip the middleware boundary today and stay untimed.

---

### Task 1: Request metrics scope

**Files:**
- Create: `app/src/lib/server/request-metrics.ts`
- Test: `app/tests/lib/server/request-metrics.test.ts`

**Interfaces:**
- Produces:
  - `type RequestMetrics = { dbCalls: number; dbMs: number }`
  - `runWithMetrics<T>(fn: () => Promise<T>): Promise<{ result: T; metrics: RequestMetrics }>`
  - `recordDbCall(ms: number): void`, a no-op outside a scope
  - `timedFetch: typeof fetch`, which wraps `globalThis.fetch` and calls `recordDbCall(elapsed)`

- [ ] **Step 1: Write the failing tests**

```ts
it("counts calls and sums time inside a scope", async () => {
  const { metrics } = await runWithMetrics(async () => {
    recordDbCall(2.5);
    await Promise.all([Promise.resolve(recordDbCall(1)), Promise.resolve(recordDbCall(1))]);
  });
  expect(metrics).toEqual({ dbCalls: 3, dbMs: 4.5 });
});
it("ignores calls outside a scope", () => {
  expect(() => recordDbCall(1)).not.toThrow();
});
it("keeps concurrent scopes apart", async () => {
  const [a, b] = await Promise.all([
    runWithMetrics(async () => recordDbCall(1)),
    runWithMetrics(async () => { recordDbCall(1); recordDbCall(1); }),
  ]);
  expect([a.metrics.dbCalls, b.metrics.dbCalls]).toEqual([1, 2]);
});
```

- [ ] **Step 2: Run** `cd app && npx vitest run tests/lib/server/request-metrics.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** with `AsyncLocalStorage` from `node:async_hooks`.
- [ ] **Step 4: Run the same command.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(api): per-request database timing scope`.

### Task 2: Count Neon HTTP calls

**Files:**
- Modify: `app/src/db/client.ts` (set `neonConfig.fetchFunction = timedFetch` once, at module scope)
- Test: `app/tests/db/client-timing.test.ts`

**Interfaces:**
- Consumes: `timedFetch`, `runWithMetrics` (Task 1)

- [ ] **Step 1: Write the failing test.** Stub `globalThis.fetch` to resolve a Neon-shaped JSON body. Run `getDb().execute(sql\`select 1\`)` twice inside `runWithMetrics`, and assert `metrics.dbCalls === 2`.
- [ ] **Step 2: Run** `npx vitest run tests/db/client-timing.test.ts`. Expected: FAIL (`dbCalls` 0).
- [ ] **Step 3: Implement.** Set `neonConfig.fetchFunction` at module scope in `client.ts`. The prerender build imports this module, so the assignment must not read `env`.
- [ ] **Step 4: Run the same command.** Expected: PASS. Then run `npm run build`. Expected: exit 0 (the prerender guard in `07-Frontend/01-Rendering-Strategy.md` holds).
- [ ] **Step 5: Commit** `feat(api): count Neon HTTP calls per request`.

### Task 3: Header and log line in middleware

**Files:**
- Modify: `app/src/middleware.ts` (wrap `handleApiRequest` in `runWithMetrics`; set the header and log on success and inside the catch)
- Test: `app/tests/middleware.test.ts` (extend)

**Interfaces:**
- Consumes: `runWithMetrics` (Task 1)

- [ ] **Step 1: Write the failing tests.**
  - `"/api/sessions/active"` response has a `Server-Timing` header matching `/^db;dur=\d+\.\d;desc="\d+ queries", app;dur=\d+\.\d$/`.
  - The error-boundary case (handler throws) still logs one `[api-timing]` line, with `status: 500`, through `console.info`.
- [ ] **Step 2: Run** `npx vitest run tests/middleware.test.ts`. Expected: the new cases FAIL.
- [ ] **Step 3: Implement.** Build the response through a `new Response(res.body, res)` copy if headers are immutable.
- [ ] **Step 4: Run the same command.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(api): Server-Timing header and timing log per API request`.

### Task 4: Dev-only request counter

**Files:**
- Create: `app/src/lib/client/dev-request-counter.ts`, exporting `countApiRequests(entries: PerformanceResourceTiming[]): number` (counts entries whose pathname starts with `/api/` and not `/api/auth/`) and `installDevRequestCounter(): void`
- Modify: `app/src/lib/client/alpine/app.factory.ts` (call `installDevRequestCounter()` when `import.meta.env.DEV`)
- Test: `app/tests/lib/client/dev-request-counter.test.ts`

- [ ] **Step 1: Write the failing test.** Given entries for `/api/statistics/home`, `/api/auth/get-session`, `/_astro/x.js` and `/api/players/me`, `countApiRequests` returns `2`.
- [ ] **Step 2: Run** `npx vitest run tests/lib/client/dev-request-counter.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** `installDevRequestCounter` logs `[page-requests] <pathname> <count>` on `pagehide`, from `performance.getEntriesByType("resource")`.
- [ ] **Step 4: Run the same command.** Expected: PASS.
- [ ] **Step 5: Commit** `chore(dev): log API requests per page in development`.

### Task 5: Baseline

- [ ] **Step 1:** After deploy, open Home and `/statistics` (501, 30 days) once on a cleared site cache and once more. Record each page's `[api-timing]` lines from the Cloudflare Workers logs: count, sum of `dbCalls`, and p50/max `totalMs`.
- [ ] **Step 2:** In Neon, run `select calls, round(mean_exec_time::numeric,1), left(query,120) from pg_stat_statements order by total_exec_time desc limit 20` on the production branch after one day of use.
- [ ] **Step 3:** Append both tables to the spec under "Baseline (Phase 0, measured <date>)", then commit `docs(specs): phase 0 data-loading baseline`.

Gates before the PR: `run-all-gates` for `app/` (validate-app sequence), `scripts/check-context-map.sh`.
