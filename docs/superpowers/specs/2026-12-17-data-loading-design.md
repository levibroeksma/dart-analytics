# Data loading — findings and target design

Date: 2026-12-17 · Owner: Levi · Procedure: `auditing-the-codebase` (findings → owner decisions → plans) · Companion: `2026-12-17-open-session-device-store-design.md`

The owner reported that several parts of the app are slow, even with extra Neon compute. The original intent was that data is fetched per screen through views and kept in stores. This spec measures how the Home screen and the statistics pages load data today, names the root causes, and defines the target design. Nothing here changes code. Plans follow once the owner decisions below are answered.

## Intent

- Make every screen open quickly and cheaply. Repeat visits should be close to instant.
- Restore the owner's model: **one read per screen, one store per screen; components render from the store.**
- Keep what D0385 wanted: a failure stays in its own card, and hidden cards are not fetched.

Non-goals: new statistics, visual redesigns, and changing what any section computes.

Anti-goals, which make this a failure even if it works:
- a screen shows numbers that are wrong for longer than one refresh;
- a skeleton changes height when data arrives (standing rule, `ui` skeleton rule in `07-Frontend/03-Alpine-Patterns.md`);
- a persisted statistics table appears (Hard Invariant: statistics stay in views).

## Baseline (measured 2026-12-17)

| Measure | Value | How |
| --- | --- | --- |
| Database size | 18 MB; 1 player, 769 sessions, 15,945 darts | `select pg_database_size(...)`, row counts (Neon MCP `run_sql`) |
| Career visit read (`v_player_visit_facts` ⟕ `exercise_configurations`) | 38.7 ms, 5,792 rows, each with its session's configuration JSON | `EXPLAIN ANALYZE` (Neon MCP) |
| Production compute `ep-hidden-star-ashhn57h` | min 4 CU, max 12 CU, suspends after 300 s idle | Neon MCP `list_branch_computes` |
| Compute state at 18:31 UTC | suspended; started on the first query (`pg_postmaster_start_time` 18:31:26, last active 18:22) | `run_sql` |
| Project compute on 2026-12-16 | 65,180 CU-seconds | Neon MCP `get_project_consumption` (all branches) |
| Project egress on 2026-12-16 | 382 MB | same |
| 501 overview fetches, first visit on a device | 13 requests, plus 120 for best leg | counting harness, below |
| Same, repeat visit (same or next day) | 7 + 1 requests | counting harness |
| First switch to 90 days / 1 year / All | 19 / 61 / 289 requests (overview cards only) | counting harness |

**Counting harness.** A throwaway Vitest file (not committed) mocked `@client/api/client`'s `apiRequest` to count calls and echo an empty series, imported `fake-indexeddb/auto`, and called `fetchOverviewSections` and `fetchBestLeg` from `app/src/lib/stats/x01/overview-fetch.ts` with fixed `now` values. The cache code (`lib/client/stats-cache/cache.ts`) ran unmodified. To reproduce, put the file under `app/tests/`, then run `npx vitest run <file> --silent=false`.

`pg_stat_statements` had just been reset by the cold start, so production query ranking is a Phase 0 item.

## How data loads today

### Every page: global stores

`registerStores` (`app/src/lib/client/alpine/register-stores.ts:17-35`) registers every store on every page, and Alpine runs each store's `init()` at registration.

| Store | `init()` fetch | Read by |
| --- | --- | --- |
| `auth` | auth session | every page |
| `settings` (`stores/settings.store.ts:24`) | `GET /api/players/me/settings` | settings, Singles Training setup |
| `profile` (`stores/profile.store.ts:61`) | `GET /api/players/me` | profile, settings, setup user row |
| `stats` (`stores/stats.store.ts:39`) | `GET /api/statistics/overview` | **nothing** — no `$store.stats` reference remains |

`GET /api/statistics/overview` (`services/statistics.service.ts:229`) reads every visit, leg and checkout dart of the career (five parallel reads) and folds them in the Worker. That is an unbounded `server` computation, which the compute-site rule forbids (`10-Statistics/00-Overview.md` §4).

### Home

`index.astro` mounts one `homeSnapshot()` scope (`lib/home/home-snapshot.data.ts:135`) for the hero, career tiles, daily bars and landing heatmap. That scope reads `/api/statistics/overview` and `/api/statistics/home` in parallel. The resume deck (`activeSessions` store) and the training card (`trainingWeek()`, `lib/training/schedules/training-week.data.ts:94`) fetch on their own.

| # | Request | Needed on Home |
| --- | --- | --- |
| 1 | auth session | yes |
| 2 | `/api/players/me/settings` | no |
| 3 | `/api/players/me` | no |
| 4 | `/api/statistics/overview` (dead `stats` store) | no |
| 5 | `/api/statistics/overview` (`homeSnapshot`) | 3 numbers only |
| 6 | `/api/statistics/home` | yes |
| 7 | `/api/sessions/active` | yes |
| 8 | `/api/schedules/active` | yes |
| 9 | `/api/training-sessions/completed` | yes |

### Statistics pages

By D0385, each section is its own Alpine factory and fetches in `init()` through `loadGameSection` → `readSection` (IndexedDB cache). Three mechanisms multiply the request count:

1. **Sequential monthly chunks.** A `server` section is split into calendar-month chunks, and each missing chunk is fetched one after another (`cache.ts:561-575`, D369).
2. **Ten-year all-time window.** `personalBestWindow` (`lib/stats/sections/score-trend-window.ts:130`, `ALL_TIME_MONTHS = 119`) feeds best leg (`overview-fetch.ts:133`), personal-best finish and the score-trend personal best. On an empty cache that means 120 sequential requests for one number.
3. **Unstable window keys.** `daysBack`/`upTo` produce millisecond timestamps, so the first, clipped chunk gets a new cache key on every visit. The current month is always open. Every server section is refetched for both the current and the previous period on every visit.

Duplicate reads: `leg-stats` (overview and best leg) and `aim-drift` (aim card and heatmap aim options).

### Per request, on the Worker

Each `/api/*` request runs these Neon HTTP round trips (`db/client.ts:11`, one HTTPS call per query):

1. `players` lookup by auth id (`middleware.ts:37-42`): every request;
2. `findBucketFloor` (`statistics.service.ts:1186`), SQL used only for date arithmetic;
3. `findScopeDartCount` for the fold cap (`:1093`), sometimes repeated in `landingBoundReason` (`:1106`);
4. `dataVersion` and the section rows, in parallel (`:1267`).

## Findings

| # | Where | What | Severity |
| --- | --- | --- | --- |
| F1 | `cache.ts` + `score-trend-window.ts` | All-time reads walk 119 monthly chunks one by one, although every game scope is under the 5,000-dart fold cap; up to 289 requests when a period is first opened | high |
| F2 | `register-stores.ts`, `stats.store.ts` | An unused store runs a career-wide fold on every page load | high |
| F3 | `score-trend-window.ts` (`daysBack`, `upTo`) | Rolling windows are keyed to the millisecond; the cache can't serve a repeat visit | high |
| F4 | `middleware.ts`, `statistics.service.ts` | 3–5 sequential DB round trips per request; bucket floor done in SQL | medium |
| F5 | Neon endpoint settings | 4 CU floor raises cost without speed; scale-to-zero after 5 min causes cold starts | medium |
| F6 | `home-snapshot.data.ts`, `statistics.service.ts:229` | Home reads the full career fold for three tiles; the fold ships ~6k rows with configuration JSON per call | medium |
| F7 | `profile`, `settings` stores | Loaded on every page, shown on few | low |
| F8 | overview + best leg, aim card + heatmap | Same section read twice per page | low |

## Approaches

**A. One read per screen (recommended).** Add a view-model endpoint per screen and a persisted store per screen. Sections render from the store. Card-level interactions keep the section route. This removes the fan-out at its source and matches the owner's model. It supersedes D0385's fetch model but keeps per-card failure.

**B. Keep per-section fetching, fix the multipliers.** Do F1–F4 and F7–F8 only. Repeat visits drop to about 8–10 requests per stats page. This is smaller work, but the request count grows with every new section, and the career fold stays.

**C. Edge cache in front of the API.** Cache `GET` responses at Cloudflare per user and per `dataVersion`. This cuts Neon work but not the request count, and per-user edge caching of authenticated JSON adds a correctness risk. Rejected as the main approach; it could be layered on A later.

## Target design (approach A)

### Server

| Endpoint | Returns |
| --- | --- |
| `GET /api/home?tz=` | `{ dataVersion, hero, daily, landing, careerTiles, activeSessions, week: { schedule, completions } }` |
| `GET /api/statistics/games/:gameTypeKey/page?period=&variation=&tz=` | `{ dataVersion, sections: { [sectionId]: { status: "ok", data } \| { status: "error", code } }, sessions: firstPage, variations? }` for that game's layout (`*_LAYOUTS`, `lib/stats/constants.ts`) |
| existing section, session-list and replay routes | kept for in-card interactions: heatmap target, aim tab, paging, replay |

Rules:

- **Resolve once per request:** auth, player, scope, the fold-cap dart count and `dataVersion`. Then run every section loader in parallel against that shared scope.
- **Bucket floors in TypeScript.** `findBucketFloor` goes away.
- **Player id without a DB hop:** an isolate-level `Map<authUserId, playerId>`. A JWT claim is the alternative if Neon Auth supports custom claims; that's the builder's call.
- **Conditional reads:** the response carries `ETag: <dataVersion>:<params>`. A request with a matching `If-None-Match` gets `304` after one `dataVersion` query.
- **Personal bests** (best leg, best finish, best average) and all-time ranges fold the whole range in one pass whenever the scope is within `MAX_FOLD_DARTS`. Measured 2026-12-17, the largest game scope is 2,136 darts (Cricket), and 501 is 2,060 (`select game_type_key, sum(dart_count) from v_stats_session_facts group by 1`). Only a scope over the cap is split, and only into month runs that fit. Game rules stay out of SQL.
- **Career tiles** use SQL where the value is plain arithmetic (total darts, best game average). Highest checkout uses the bounded checkout fold. The full career fold is not called on Home.
- A section that throws returns `{ status: "error" }`. The page response is still `200`.
- **Fold cap:** a page request whose server sections would exceed `MAX_FOLD_DARTS` for the selected period folds month by month **inside one Worker invocation**, in parallel. The cap applies per fold, not per request. The 50 ms budget is per fold, as measured in D369.

### Client

- **One store per screen:** `home`, and `gameStats` keyed by game. Section components read `$store.gameStats.section(id)` and own no fetch. Each section's loading and error state comes from its entry.
- **Persistence:** the last response per (screen, params) is kept in IndexedDB in a new `viewModels` object store, which bumps `STATS_SCHEMA_VERSION`. Sign-out still wipes it.
- **Stale-while-revalidate:** render from the persisted copy at once, then send the request with `If-None-Match`. On `200`, replace the copy and re-render. On `304`, keep it.
- **Active sessions are never shown from cache.** The resume deck waits for the fresh response, as today, with no skeleton (owner choice 2026-12-11). See the companion spec for how the deck merges server sessions with device progress.
- **Windows are aligned to local midnight in `tz`:** `from` is the start of a day, and `to` is the start of tomorrow. The period key is stable for the whole day.
- **Invalidation:** completing or abandoning a session marks `home` and that game's `gameStats` stale, so the next open revalidates without waiting for `dataVersion`.
- **Global stores:** delete `stats`. `profile` and `settings` get `ensureLoaded()`, called by the scopes that read them, and no fetch in `init()`.

### Loading skeletons

- No persisted copy: every dynamic part shows its skeleton at loaded height (unchanged rule).
- Persisted copy present: no skeleton; the cached values show until fresh ones replace them. No "refreshing" hint (owner decision 2).

### Neon

- Production endpoint: min 0.25 CU, max 2 CU.
- Suspend timeout: unchanged until Phase 0 shows how often a cold start lands on a page open (owner decision 3).

## Expected effect (estimates; Phase 0 confirms)

| Screen | Today (requests per open) | Target |
| --- | --- | --- |
| Home | 9, including 2 career folds | 2 (auth, home), or 1 `304` |
| 501 statistics, repeat visit | ~18–20 | 1–3 |
| 501 statistics, first visit on a device | ~150 | 1–3 |
| Any other page | 3 wasted, including a career fold | 0 wasted |

## Phases (one PR each)

0. **Measure.** Add a `Server-Timing` header with DB round trips and milliseconds per request, and a dev-only client counter of requests per page. Record a baseline for Home and the 501 statistics page, cold and warm, plus `pg_stat_statements` after one day.
1. **Quick wins.** Delete the `stats` store, which also removes Home's duplicate overview call; load `profile`/`settings` only on the routes that read them; read server sections range-first (one request per run of missing months, split only when over the fold cap); align windows to midnight; compute the bucket floor in TypeScript; cache the player lookup. Target: Home 9 → 6 requests, 501 first visit 133 → about 10.
2. **Home view model.** `GET /api/home` and the persisted `home` store.
3. **Statistics view model.** The page endpoint and the `gameStats` store; 501 first, then the rest in the stats-rollout order. One PR per game family.
4. **Clean-up.** Retire chunked client reads and the overview endpoint where nothing uses them. Apply the Neon settings. Re-measure against Phase 0.

Each phase records its decision (`decisions/frontend/alpine/pending-*.md`, and `api/` for the endpoints). Phase 3 supersedes D0385.

## Owner decisions (answered 2026-12-17)

1. **Loading model for statistics:** A — one read per screen. Phase 3 supersedes D0385's fetch model.
2. **Repeat visits:** cached numbers show at once and are replaced silently, with no "refreshing" hint. Skeletons appear only when no cached copy exists. No Design System change is needed.
3. **Neon compute:** recommended default, not asked separately. Lower to 0.25–2 CU in Phase 4, and decide on scale-to-zero after Phase 0. The owner may override.
4. **Order:** recommended default. Companion S1 runs alongside Phase 1 here.

## Left to the builder

Helper and file names, the exact `ETag` format, the IndexedDB key layout, whether the isolate cache or a JWT claim carries the player id, and test placement.
