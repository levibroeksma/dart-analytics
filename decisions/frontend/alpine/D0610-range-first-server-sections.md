---
id: D0610
status: accepted
date: 2026-12-17
origin: contemporaneous
original-date:
tags: [frontend, alpine, stats-cache, performance]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Read server sections range-first, one request per run of missing chunks

## Context and Problem Statement
D0369 had the client fetch each missing chunk window of a `server` section one at a time, so no fold ran over more than one month. With rolling windows that started at millisecond precision, every visit missed the cache, and an all-time personal-best read cost 120 sequential requests on a cold device; each request paid 3–5 Neon round trips. The data-loading audit (`docs/superpowers/specs/2026-12-17-data-loading-design.md`) measured every game scope below the 5,000-dart fold cap (501: 2,060 darts). This record replaces only D0369's sequential-chunk clause; its chunk windows, the cap and the closed-chunk cache stand.

## Decision Drivers
* A first visit to a stats page needs at most ten requests.
* Closed chunks stay cached forever; repeat visits read only the open chunk.
* No SQL change; game rules stay out of SQL.

## Considered Options
* One range request per run of missing chunks, split back into chunks client-side, with a per-chunk fallback over the cap.
* Personal bests computed in SQL views.
* Keep sequential chunk reads and only align windows to midnight.

## Decision Outcome
Chosen option: "One range request per run of missing chunks", because it keeps the chunk cache and needs no schema change while cutting the cold all-time read to one request. Owner decision of 2026-12-17: "One read per screen", with repeat visits showing cached numbers ("Cached numbers, no hint").

Rolling windows end at the next local midnight and count civil days or months, so their keys stay stable for a day (`STATS_SCHEMA_VERSION` 6). A `none` read uses month buckets and folds each chunk's buckets back into one; a `none` run starting mid-month fetches its first chunk on its own. Runs are cut into requests that each fit the API's 120-bucket cap (2026-12-18: day buckets over a year exceeded it). A run over the fold cap or whose response skipped sessions falls back to one request per chunk, four in flight; a single chunk over the cap still shows the card error. The first chunk keeps the bucket the server floored to before its start, as a lone fetch of that chunk would.

### Consequences
* Good, because a first visit to the 501 overview drops from 13 + 120 requests to 7 + 1, and switching to all time from 289 to 7.
* Good, because a run's response is split into chunks, so later reads stay cache hits.
* Bad, because one range response can hold up to 5,000 darts of rows.
* Neutral, because reads without `tz` now chunk in the browser's zone.

### Confidence
High — `app/tests/lib/client/stats-cache/cache.test.ts` covers runs, the cap fallback and the error paths; a request-count harness gave the same counts in UTC and Europe/Amsterdam.

### Revisit When
A game scope approaches the 5,000-dart cap, or stats move to one view-model read per screen (data-loading phase 3).

### Confirmation
`app/tests/lib/client/stats-cache/cache.test.ts`, `app/tests/lib/stats/sections/score-trend-window.test.ts`, `app/tests/lib/stats/bucket-floor.test.ts`.

## Pros and Cons of the Options
### Range-first runs
* Good, because one request covers any number of closed chunks.
* Bad, because a run over the cap costs one extra request before the fallback.
### Personal bests in SQL views
* Good, because the server returns one row.
* Bad, because it puts game rules in SQL.
### Sequential reads with midnight windows
* Good, because it is the smallest change.
* Bad, because a cold all-time read stays at 120 requests.

## Evidence / More Information
Spec: `docs/superpowers/specs/2026-12-17-data-loading-design.md` (Phase 1). Plan: `docs/superpowers/plans/2026-12-17-data-loading-phase-1-quick-wins.md`. Partially supersedes D0369 (sequential chunk reads only). Decided: 2026-12-17.
