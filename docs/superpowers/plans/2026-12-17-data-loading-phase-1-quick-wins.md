# Data Loading Phase 1 — Quick Wins Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cut wasted requests and database round trips without changing any screen.

**Architecture:** Six independent fixes:
- remove the unused `stats` store;
- load `profile` and `settings` only on the routes that read them;
- read `server` sections range-first, falling back to monthly chunks only over the fold cap;
- align rolling windows to local midnight so their cache keys are stable;
- compute bucket floors in TypeScript;
- cache the auth-id → player-id lookup per Worker isolate.

**Tech Stack:** Alpine stores, IndexedDB stats cache (`lib/client/stats-cache`), Astro middleware, Drizzle over Neon HTTP, Vitest with `fake-indexeddb`.

**Spec:** `docs/superpowers/specs/2026-12-17-data-loading-design.md` (Findings F1–F4, F7, F8; Phases, item 1)

## Global Constraints

- No visible change; skeleton behaviour stays as it is.
- `MAX_FOLD_DARTS = 5_000` and its `VALIDATION_FAILED` reason text stay unchanged (`services/statistics.service.ts` `foldBoundMessage`).
- A cap failure is recognised client-side by `StatisticsApiError.code === "VALIDATION_FAILED"` plus a message containing `"server sections fold at most"`.
- Closed chunks stay cached forever under the existing `chunkKey(sectionKey, requestBucket, windowFrom)`; one stored record per calendar-month window.
- Store routes, exact: `settings` loads on paths starting `/games` or `/profile`; `profile` loads on `/games`, `/profile` or `/training`.
- Bump `STATS_SCHEMA_VERSION` 5 → 6 (window alignment changes cache keys).

## Review Focus

- **A range over the cap.** Today's single-chunk `VALIDATION_FAILED` error card must still appear when one month alone is over the cap.
- **Midnight alignment across a DST change** (last Sunday of March/October in Europe/Amsterdam). Windows start at local midnight, not 23:00 or 01:00.
- **A page that reads `$store.settings` before its route loads it** (any setup form): `loaded` stays false, and setup keeps its existing wait on `settings.loaded`.
- **Player cache:** a revoked or re-provisioned player (`PLAYER_NOT_PROVISIONED`) must not be cached as a hit; only successful lookups are cached.
- **Mixed runs:** a run that mixes a cached month in the middle (cached, missing, cached, missing) issues one request per missing run, not per month.

---

### Task 1: Remove the unused `stats` store

**Files:**
- Delete: `app/src/stores/stats.store.ts`, `app/tests/stores/stats.store.test.ts`
- Modify: `app/src/lib/client/alpine/register-stores.ts` (drop the import and `Alpine.store("stats", …)`)
- Check: `rg -n "formatStatisticsOverview" app/src`. If its only caller was the store, delete `lib/stats/format-statistics-overview.ts` and its test too. Per the test-deletion invariant, the deleted tests go with their subject.

- [ ] **Step 1:** `rg -n '\$store\.stats\b|store\("stats"\)' app/src`. Expected: only `register-stores.ts`.
- [ ] **Step 2:** Make the deletions.
- [ ] **Step 3:** `cd app && npx vitest run && npm run check`. Expected: PASS, 0 errors.
- [ ] **Step 4:** Commit `perf(stores): drop unused stats store that fetched the career overview on every page`.

### Task 2: Route-scoped `profile` and `settings` loads

**Files:**
- Create: `app/src/lib/client/alpine/store-routes.ts`
- Modify: `app/src/stores/profile.store.ts`, `app/src/stores/settings.store.ts` (`init()` loads only when `loadsOn(path, store)`)
- Test: `app/tests/lib/client/alpine/store-routes.test.ts`; update `app/tests/stores/settings.store.test.ts` and `profile.store.test.ts` ("loads on init…" cases)

**Interfaces:**
- Produces: `loadsOn(pathname: string, store: "profile" | "settings"): boolean`

- [ ] **Step 1: Write the failing tests.**

```ts
it.each([
  ["/games/501/setup", "settings", true], ["/profile", "settings", true],
  ["/", "settings", false], ["/statistics", "settings", false], ["/training", "settings", false],
  ["/training/routines/play", "profile", true], ["/games", "profile", true], ["/", "profile", false],
])("%s loads %s: %s", (path, store, expected) => {
  expect(loadsOn(path, store as never)).toBe(expected);
});
```

The two store tests: `init()` on `/` makes no fetch; `init()` on `/games/501/setup` fetches once. Set `globalThis.location` as the existing tests do.
- [ ] **Step 2: Run** `npx vitest run tests/lib/client/alpine/store-routes.test.ts tests/stores/settings.store.test.ts tests/stores/profile.store.test.ts`. Expected: new cases FAIL.
- [ ] **Step 3: Implement** prefix matching on the normalised path. Use `normalizePath` from `@utils/auth-routes`.
- [ ] **Step 4: Run the same command.** Expected: PASS.
- [ ] **Step 5:** `rg -n '\$store\.(settings|profile)' app/src` and check that every hit lives under a listed route. Record the list in the commit body. Commit `perf(stores): load profile and settings only on routes that read them`.

### Task 3: Local-midnight windows

**Files:**
- Modify: `app/src/lib/stats/merge-metrics.ts` (export `civilOf`, `utcForZonedMidnight`), `app/src/lib/stats/sections/score-trend-window.ts`
- Modify: `app/src/lib/client/stats-cache/db.ts` (`STATS_SCHEMA_VERSION = 6`, doc comment line)
- Test: `app/tests/lib/stats/sections/score-trend-window.test.ts` (extend)

**Interfaces:**
- Produces: `trendWindow(key, now, tz)` (unchanged), plus `heatmapWindow(key, now, tz)` and `personalBestWindow(now, tz)`, which gain a `tz: string` parameter. Every `from`, `boundary` and `to` is a local midnight in `tz`; `to` is the start of tomorrow. Update every caller (`rg -n "heatmapWindow\(|personalBestWindow\(|precedingWindow\(" app/src`) to pass `localTz()`.

- [ ] **Step 1: Write the failing tests.**
  - `trendWindow("30d", new Date("2026-12-17T18:31:00Z"), "Europe/Amsterdam")` → `{ from: "2026-10-18T22:00:00.000Z", boundary: "2026-11-17T23:00:00.000Z", to: "2026-12-17T23:00:00.000Z", bucket: "day" }`. `to` is tomorrow's local midnight (18 Dec 00:00 CET); `from` and `boundary` are 60 and 30 civil days before it, across the DST change on 2026-10-25.
  - Two `now` values on the same local day return identical windows.
  - `personalBestWindow(now, tz).from` is the first local midnight of the month 119 months back.
- [ ] **Step 2: Run** `npx vitest run tests/lib/stats/sections/score-trend-window.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Count days back in civil days, not `DAY_MS`.
- [ ] **Step 4: Run the same command, then** `npx vitest run tests/lib/stats`. Expected: PASS. Re-point snapshot or fixture expectations that pinned millisecond windows to the same guarantee (the requested window), never to a looser input.
- [ ] **Step 5: Commit** `perf(stats): align rolling windows to local midnight so cache keys hold for a day`.

### Task 4: Range-first server sections

**Files:**
- Modify: `app/src/lib/client/stats-cache/cache.ts` (`readServerSection`, `fetchChunk`)
- Test: `app/tests/lib/client/stats-cache/cache.test.ts`

**Interfaces:**
- Produces, internal to `cache.ts`: `missingRuns(windows: ChunkWindow[], cached: (CachedSeries | undefined)[]): { from: string; to: string; windows: ChunkWindow[] }[]`, which groups consecutive uncached windows.
- The behaviour per run:
  - If the section is `bucketable` and the run spans more than one window, send one request with `bucket = requestBucket === "none" ? "month" : requestBucket`. Split the response into one `CachedSeries` per window by bucket `start`, store the closed ones, and merge exactly as today.
  - On a cap failure, refetch that run window by window, with at most 4 in flight.
  - Non-bucketable sections (`checkout-path`) keep per-window requests, also at most 4 in flight.

- [ ] **Step 1: Write the failing tests** (a counting fetcher as in the existing "server" block).
  - "fetches an all-time unbucketed read in one request when within the cap": 119 windows, 0 cached → `fetcher` called **1** time with `bucket: "month"`.
  - "a later read fetches only the open month": second call → 1 request, for the current month's window.
  - "splits a run over the cap into month requests": the fetcher rejects the range request with the cap error → 1 + N calls, where N is the run's window count. The result still merges all months.
  - "a single month over the cap still fails the card": run of 1 window rejects → `readSection` rejects with `VALIDATION_FAILED`. This replaces the guarantee of the existing "propagates a fetcher rejection" test; re-point that test, don't delete it.
  - "one request per missing run": cached pattern [hit, miss, miss, hit, miss] → 2 requests.
- [ ] **Step 2: Run** `npx vitest run tests/lib/client/stats-cache/cache.test.ts`. Expected: new cases FAIL. "fetches every month chunk, then only the still-open one" now fails on its count. Re-point it to assert one range request, then one open-month request (same guarantee: closed months are cached).
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the same command, then `npx vitest run tests/lib/stats`. Expected: PASS.
- [ ] **Step 5: Measure.** Re-run the counting harness from the spec (Baseline section). Expected: 501 first visit, overview plus best leg, is ≤ 10 requests (was 133). Paste the output into the commit body. Commit `perf(stats): read server sections range-first, chunking only over the fold cap`.

### Task 5: Bucket floor in TypeScript

**Files:**
- Modify: `app/src/services/statistics.service.ts` (`resolveSectionRange` calls `bucketFloor`), `app/src/repositories/statistics.repository.ts` (delete `findBucketFloor` once unused)
- Create: `app/src/lib/stats/bucket-floor.ts`
- Test: `app/tests/lib/stats/bucket-floor.test.ts`. The `findBucketFloor` cases in `tests/repositories/statistics.repository.test.ts` move here, re-pointed at the same guarantee (the floor value); `tests/services/statistics.service.test.ts` stops mocking it.

**Interfaces:**
- Produces: `bucketFloor(from: string, unit: "day" | "week" | "month" | "year", tz: string): string` (UTC ISO text, `.000Z`)

- [ ] **Step 1: Write the failing tests.** Postgres `date_trunc` semantics: weeks start Monday.
  - `bucketFloor("2026-12-17T18:31:00.000Z","week","Europe/Amsterdam")` → `"2026-12-13T23:00:00.000Z"`
  - `("2026-10-25T12:00:00.000Z","day","Europe/Amsterdam")` → `"2026-10-24T22:00:00.000Z"`
  - `("2026-03-29T12:00:00.000Z","month","Europe/Amsterdam")` → `"2026-02-28T23:00:00.000Z"`
  - `("2026-12-17T18:31:00.000Z","year","UTC")` → `"2026-01-01T00:00:00.000Z"`
- [ ] **Step 2: Run** `npx vitest run tests/lib/stats/bucket-floor.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** with the civil-date helpers exported in Task 3.
- [ ] **Step 4: Run** `npx vitest run tests/lib/stats/bucket-floor.test.ts tests/services/statistics.service.test.ts tests/repositories/statistics.repository.test.ts`. Expected: PASS. Before deleting `findBucketFloor`, compare it with `bucketFloor` once on the dev branch, over 50 generated instants in UTC, Europe/Amsterdam and America/New_York. Paste the zero-diff result into the commit body.
- [ ] **Step 5: Commit** `perf(api): compute bucket floors in TypeScript instead of a SQL round trip`.

### Task 6: Cached player lookup

**Files:**
- Create: `app/src/lib/server/player-id-cache.ts`
- Modify: `app/src/middleware.ts`
- Test: `app/tests/lib/server/player-id-cache.test.ts`, `app/tests/middleware.test.ts`

**Interfaces:**
- Produces: `getCachedPlayerId(authUserId: string): string | undefined`, `rememberPlayerId(authUserId: string, playerId: string): void`, `clearPlayerIdCache(): void` (tests). A `Map` capped at 100 entries; evict the oldest.

- [ ] **Step 1: Write the failing tests.**
  - Middleware: two `/api/sessions/active` requests for `u1` → `getDb().select` called once.
  - A `PLAYER_NOT_PROVISIONED` result is not remembered, so the next request queries again.
  - The cap evicts the first entry at entry 101.
- [ ] **Step 2: Run** `npx vitest run tests/lib/server/player-id-cache.test.ts tests/middleware.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the same command.** Expected: PASS.
- [ ] **Step 5: Commit** `perf(api): cache the auth-to-player lookup per isolate`.

### Task 7: Docs and decision

- [ ] `10-Statistics/00-Overview.md` §7: replace the "fetches the missing ones sequentially" sentence with range-first reads and the cap fallback. Add the version line.
- [ ] `07-Frontend/01-Rendering-Strategy.md`, `/statistics` row: drop "via `stats.store.ts`"; the overview endpoint is read by Home only.
- [ ] Add a decision record: `decisions/frontend/alpine/pending-range-first-server-sections.md` (supersedes D369's sequential-chunk clause only).
- [ ] Run `context-maintenance`, `run-all-gates`, `scripts/check-context-map.sh`. Commit `docs(stats): range-first section reads`.
