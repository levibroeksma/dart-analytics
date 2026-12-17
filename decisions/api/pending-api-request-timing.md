---
id: pending
status: accepted
date: 2026-12-17
origin: contemporaneous
original-date:
tags: [api, observability, performance]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Time every API request's database calls with a Neon fetch hook and Server-Timing

## Context and Problem Statement
The owner reported slow screens despite extra Neon compute. The data-loading audit (`docs/superpowers/specs/2026-12-17-data-loading-design.md`) could count client requests but not database round trips or time per request, and `pg_stat_statements` resets on every cold start. Phase 0 of that spec needs a per-request measurement before anything changes.

## Decision Drivers
* Measure round trips per request without touching any repository or service.
* No change to response bodies or status codes.
* Readable from the browser (one request) and from Workers logs (many).

## Considered Options
* `neonConfig.fetchFunction` wrapped with a timer, per-request `AsyncLocalStorage` scope opened by the middleware, `Server-Timing` header plus one `[api-timing]` log line.
* Drizzle's `logger` option (sees query text, not timing).
* Timing inside each repository function.

## Decision Outcome
Chosen option: "`neonConfig.fetchFunction` wrapped with a timer, per-request `AsyncLocalStorage` scope opened by the middleware, `Server-Timing` header plus one `[api-timing]` log line", because one hook covers every HTTP query with no per-repository edits, and the header and log line serve both the single-request and the aggregate view.

### Consequences
* Good, because every api-* response reports its database calls and time, error-boundary responses included.
* Bad, because WebSocket transactions (`withTransaction`) are not counted, and every API response is copied once to set the header.
* Bad, because on Workers `performance.now()` advances only on I/O, so `app;dur` is I/O wait, not CPU time; CPU per invocation is read from the Workers observability record instead.
* Neutral, because `db;dur` is the time at least one query was in flight (parallel queries counted once), while the log line also carries the summed `dbMs`.
* Neutral, because the header is sent only on authenticated responses, and the auth proxy (`/api/auth/*`) stays untimed, as it bypasses the middleware boundary (D172).
* Neutral, because timing never throws: a failure returns the response untouched, so the error-boundary envelope is kept.

### Confidence
High — the hook is the driver's documented extension point; the unit tests pin counting, concurrency and the header format.

### Revisit When
Transactions need timing, or Neon's driver drops `fetchFunction`.

### Confirmation
`app/tests/lib/server/request-metrics.test.ts`, `app/tests/middleware.test.ts` ("middleware request timing"), `app/tests/db/client.test.ts` ("Neon HTTP timing").

## Pros and Cons of the Options
### Neon fetch hook + Server-Timing
* Good, because one hook covers every HTTP query.
* Bad, because transactions over WebSocket are not covered.
### Drizzle logger
* Good, because it is built in.
* Bad, because it has no timing and no request scope.
### Timing in each repository function
* Good, because it can name each query.
* Bad, because it touches every repository and drifts as queries are added.

## Evidence / More Information
Spec: `docs/superpowers/specs/2026-12-17-data-loading-design.md` (Phases, item 0). Plan: `docs/superpowers/plans/2026-12-17-data-loading-phase-0-measure.md`. Decided: 2026-12-17.
