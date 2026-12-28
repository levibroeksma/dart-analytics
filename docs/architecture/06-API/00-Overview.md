<!--
status: canonical
scope: api/contract-baseline
read-when: any API work (frozen v1 baseline)
updated: 2026-10-04
-->

# API Overview

> **Version:** 1.16.1 (frozen `GET /api/sessions/:sessionId/replay` dropped unbuilt — the statistics replay serves it; D403, 2026-10-04; prior 1.16.0 statistics phase 6 shipped: the five `GET /api/statistics/routines*` routes routed against `v_stats_routine_run_facts` + `v_stats_routine_step_facts`; the replay route also serves non-game training step sessions, D372, 2026-09-29; prior 1.15.0 statistics phase 5 shipped: `GET /api/statistics/sessions/:sessionId/replay` routed against `v_stats_session_facts` + `v_game_replay`, D371, 2026-09-28; prior 1.14.0 statistics phase 1 shipped: `GET /api/statistics/games/:gameTypeKey/sessions` and `/sections/:sectionId` routed against `v_stats_session_facts`, D367, 2026-09-26; prior 1.13.0 `GET /api/training-sessions/completed` added, D353, 2026-09-22; prior 1.12.0 session participants frozen bullet restated as shipped: 1-4 seats via an optional `participants[]` input, exactly one `PLAYER` seat required, `GUEST`/`DARTBOT` seats implemented and capped per ruleset by `SEAT_CAPS` — D350, supersedes D61, 2026-09-21; prior 1.11.0 weekly training schedules shipped: `/api/schedules` route surface — list, get, active, create, replace, activate, deactivate, delete — added against `v_training_schedules`/`v_training_schedule_days`; D342/D343, 2026-09-20; prior 1.10.0 custom-routine-builder shipped: the routine reads, `GET /api/exercise-templates`, and the routine writes all drop their "planned"/"not implemented" tags, 2026-09-19; prior 1.9.0 activity grouping restated as shipped — D301, 2026-09-17; prior 1.8.0 — `GET /api/statistics/overview` routed, 2026-09-06)
>
> Canonical API baseline for Cloudflare Workers deployment in `app/`.

---

## Scope

This document defines:

- API runtime and ownership boundaries
- route surface (v1 baseline)
- authentication and identity flow
- write/read contracts
- error envelope and retry semantics

Implementation guidance (middleware, folder structure, REST vs Actions, Cloudflare + Neon) is in `01-Implementation-Strategy.md` and `02-Middleware-And-Layering.md`.

This is the source of truth for API contract behavior. Deeper per-domain endpoint docs may be added under `06-API/` in future.

---

## Runtime And Ownership

- Runtime: Astro server endpoints on Cloudflare Workers (`app/`).
- Database access: `@neondatabase/serverless`.
- Authentication provider: Neon Auth.
- Identity verification and domain authorization: Worker middleware + service layer.

Layer ownership:

| Layer      | Owns                                                                            |
| ---------- | ------------------------------------------------------------------------------- |
| Frontend   | UX, game engine, temporary state                                                |
| Worker API | Identity verification, validation, orchestration, transactions, UUID generation |
| PostgreSQL | Storage, constraints, historical truth, views                                   |

---

## Route Surface (v1 Baseline)

Resource-first REST by domain.

### Sessions

- `POST /api/sessions`
- `GET /api/sessions/active`
- `GET /api/sessions?limit=&cursor=`
- `GET /api/sessions/:sessionId`
- `PATCH /api/sessions/:sessionId`
- `POST /api/sessions/:sessionId/events/batch`
- `GET /api/sessions/:sessionId/darts`

`POST /api/sessions` requires `captureModeKey` and `inputModeKey` and creates a single `PLAYER` participant; full request/response shape in `04-Endpoint-Contracts.md`. <!-- 2026-07-12 -->

`GET /api/sessions/:sessionId/replay` was listed here until 2026-10-04; it was never built, and `GET /api/statistics/sessions/:sessionId/replay` (D371) serves the same view, paginated and owner-gated, so it was dropped unbuilt (D403). <!-- 2026-10-04 -->

### Routines

- `GET /api/routines`
- `GET /api/routines/:routineId`
- `GET /api/exercise-templates`
- `POST /api/routines`, `PUT /api/routines/:routineId`, `DELETE /api/routines/:routineId`

All six shipped 2026-09-19 (D306, refined by D321) against `v_routine_execution`/`v_exercise_template_catalog`, backed by migration `0038` (D336; applied 2026-09-19). `GET /api/routines/:routineId/execution` was listed here until 2026-09-18; it duplicated the detail route's shape and was dropped unbuilt (D321). <!-- 2026-09-19 -->

### Training Schedules

- `GET /api/schedules`
- `GET /api/schedules/active`
- `GET /api/schedules/:scheduleId`
- `POST /api/schedules`, `PUT /api/schedules/:scheduleId`, `DELETE /api/schedules/:scheduleId`
- `POST /api/schedules/:scheduleId/activate`
- `POST /api/schedules/:scheduleId/deactivate`

Shipped 2026-09-20 (D342, refined by D343) against `v_training_schedules`/`v_training_schedule_days`, backed by migration `0041`. There is no `/today` route: "today" is resolved client-side (D343) — `players` carries no timezone column and the API sets no cookie a server could read one from. `GET /api/schedules/active` is a convenience read returning the active `Schedule | null` in one call, so the `/training` Today card does not need the list. Full contract in `04-Endpoint-Contracts.md`. <!-- 2026-09-20 -->

### Training Sessions

- `POST /api/training-sessions`
- `POST /api/training-sessions/:activityId/resume`
- `POST /api/training-sessions/:activityId/steps/:sequenceNumber`
- `PATCH /api/training-sessions/:activityId/complete`
- `PATCH /api/training-sessions/:activityId/abandon`

Routine-run writes (D301). `POST /api/training-sessions` starts a routine's activity and snapshots its resolved steps; each step's session is then started under that activity, and the activity is closed as `COMPLETED` or `ABANDONED`. Full contract in `04-Endpoint-Contracts.md`. <!-- 2026-09-30 -->

### Training Completions

- `GET /api/training-sessions/completed?since=<ISO instant>`

The caller's completed trainings since a client-supplied instant, backed by `v_training_completions` (migration `0042`, D353). Backs the homepage "done today" check; the client passes its local midnight. Full contract in `04-Endpoint-Contracts.md`. <!-- 2026-09-22 -->

### Configuration Templates

- `GET /api/configuration-templates?gameType=<implementation_key>`

Lists configuration presets (system + the caller's own) for a game type; backed by `v_configuration_presets`. `templateRef` in `POST /api/sessions` is the preset UUID from this endpoint. Full contract in `04-Endpoint-Contracts.md`. <!-- 2026-07-13 -->

### Statistics

- `GET /api/statistics/overview` <!-- 2026-09-06 -->
- `GET /api/statistics/home` <!-- 2026-10-25, D493 -->
- `GET /api/statistics/games/:gameTypeKey/sessions` <!-- 2026-09-26, D367 -->
- `GET /api/statistics/games/:gameTypeKey/sections/:sectionId` <!-- 2026-09-26, D367 -->
- `GET /api/statistics/sessions/:sessionId/replay` <!-- 2026-09-28, D371 -->
- `GET /api/statistics/routines` <!-- 2026-09-29, D372 -->
- `GET /api/statistics/routines/:routineKey` <!-- 2026-09-29, D372 -->
- `GET /api/statistics/routines/:routineKey/sections/:sectionId` <!-- 2026-09-29, D372 -->
- `GET /api/statistics/routines/:routineKey/steps/:stepKey/sections/:sectionId` <!-- 2026-09-29, D372 -->
- `GET /api/statistics/routines/:routineKey/steps/:stepKey/sessions` <!-- 2026-09-29, D372 -->

The two `games/:gameTypeKey` routes above shipped phase 1 (D367): the route
segment is `:gameTypeKey`, not `:rulesetKey` — a game page spans ruleset
versions. They replace the previously reserved `trends`/`checkouts` routes:
trends are bucketed sections, checkouts the checkout-family sections. Both
share one query contract (required `from`/`to`, `tz`, `bucket`, `status`,
`context`). <!-- 2026-09-26 --> The replay route is scoped by its session id
instead: it accepts only `cursor`/`limit` and rejects every other parameter
(`10-Statistics/02-Replay.md`, D371). <!-- 2026-09-28 --> The five
`routines` routes shipped phase 6 (D372): `:routineKey` is the routine
snapshot's identity and `:stepKey` a step's index plus fingerprint, never a
template id. They fix `context = routine` server-side, so they take no
`context` or `inputMode`: the section routes accept `from`/`to`/`tz`/`bucket`/`status`,
the step session list `from`/`to`/`status`/`limit`/`cursor`, the list and the
header nothing (`10-Statistics/00-Overview.md` §6/§8). <!-- 2026-09-29 -->

`GET /api/statistics/overview` reads through `v_session_overview`, `v_player_visit_facts`, `v_player_leg_facts`, and `v_x01_checkout_darts`; aggregation happens in the service layer (`services/statistics/overview.ts`), not a single dedicated `v_statistics_overview` view — see `decisions/api/`. `trends`/`checkouts` remain deferred and, per the original scope note, must each be view-backed when built. <!-- 2026-09-06 --> The detailed-statistics routes above are view-backed too, through `v_stats_session_facts` (`0043`), and the replay also through `v_game_replay` (`0044`). <!-- 2026-09-26; replay 2026-09-28 --> The routine routes read `v_stats_routine_run_facts`/`v_stats_routine_step_facts` (`0045`); a GAME step's sections also read the game views, and `step-result` reads `v_game_replay`. The replay gate falls back to `v_stats_routine_step_facts` for a non-game step. <!-- 2026-09-29, D372 -->

### Players

- `POST /api/players/provision` <!-- 2026-07-10 -->
- `GET /api/players/me/settings` <!-- 2026-08-08 -->
- `PATCH /api/players/me/settings` <!-- 2026-08-08 -->
- `GET /api/players/me` <!-- 2026-08-15 -->
- `PATCH /api/players/me` <!-- 2026-08-15 -->

Provision is idempotent; it creates the `players` row for a JWT-valid user. The settings pair reads through `v_player_settings` and writes `player_settings`, carrying the caller's default capture/input mode; `PATCH` refuses a mode pair no ruleset version declares (`VALIDATION_FAILED`). `GET`/`PATCH /api/players/me` reads through `v_player_profile` and writes `players`, carrying display name and darts equipment; `PATCH` replaces all three fields, no partial update. Full contracts in `04-Endpoint-Contracts.md`.

### Checkout answers

- `POST /api/checkout-answers` <!-- 2026-12-28 -->
- `GET /api/checkout-answers/review` <!-- 2026-12-28 -->

Checkout Trivia's answers: `POST` appends a batch to `checkout_answers`, `GET` derives where every asked checkout stands from `v_checkout_answers`. Full contracts in `04-Endpoint-Contracts.md`.

### Auth Proxy

- `ALL /api/auth/*` <!-- 2026-07-29 -->

Same-origin transport for Neon Auth (Better Auth) traffic — forwards verbatim to `NEON_AUTH_BASE_URL` and rewrites `Set-Cookie` so the session cookie is first-party (D172). Intentionally **outside** this document's `ok/data/requestId` envelope contract: it is transport, not a domain endpoint, and its response shape is Better Auth's own. Not JWT-verified — this route is how a JWT is obtained in the first place.

---

## Authentication And Identity Flow

- Protected routes require `Authorization: Bearer <JWT>`.
- Middleware verifies token once per request and sets `locals.auth`.
- Required JWT claims for protected routes:
  - `sub`
  - `exp`
- `locals.auth` must include:
  - `authUserId`
  - `playerId`
  - selected token claims (minimal set needed by handlers)
- `authUserId` is derived from JWT `sub` and mapped to `players.auth_user_id`.
- Handlers never parse JWT directly.
- Token issuance/refresh is external to this API (Neon Auth).
- Neon Auth traffic itself (login, session check, sign-out, password change and reset) is proxied same-origin through `/api/auth/*` so the underlying Better Auth session cookie is first-party, not cross-site (D172, see Auth Proxy above) — this is what feeds `getJWTToken()`, not a change to the Bearer-JWT contract above.

---

## Write Contract

Batch write endpoint:

- `POST /api/sessions/:sessionId/events/batch`

Rules:

- Payload contains gameplay ordering and dart fact data, not persistence UUIDs.
- Worker generates UUIDv7 for created runtime rows.
- Writes are persisted in a single transaction.
- Completed sessions reject writes (`409`).
- Ruleset-owned limits are validated in service layer.
- Route amended from the earlier `events:batch` custom-method spelling; `/events/batch` is the public contract. <!-- 2026-07-13 -->

### Idempotency

- Require `Idempotency-Key` on batch write requests.
- Server stores (`session_id`, `idempotency_key`, normalized payload hash, result).
- Backing schema artifact: `database/migrations/0012_session_write_idempotency.sql`.
- Same key + same hash -> return stored result.
- Same key + different hash -> `409 IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_PAYLOAD`.

---

## Read Contract

Reads are view-backed and player-scoped.

| Endpoint                                 | Source                |
| ---------------------------------------- | --------------------- |
| `GET /api/sessions/active`               | `v_active_sessions`   |
| `GET /api/sessions?limit=&cursor=`       | `v_session_overview`  |
| `GET /api/sessions/:sessionId`           | `v_session_overview`  |
| `GET /api/sessions/:sessionId/darts`     | `v_dart_analytics`    |
| `GET /api/routines`                      | `v_routine_execution` |
| `GET /api/routines/:routineId`           | `v_routine_execution` |
| `GET /api/exercise-templates`            | `v_exercise_template_catalog` |
| `POST /api/training-sessions`            | `v_routine_execution` (resolves the routine's steps) |
| `GET /api/schedules`                     | `v_training_schedules` |
| `GET /api/schedules/active`              | `v_training_schedules`, `v_training_schedule_days` |
| `GET /api/schedules/:scheduleId`         | `v_training_schedules`, `v_training_schedule_days` |
| `GET /api/training-sessions/completed`   | `v_training_completions` |
| `GET /api/configuration-templates`       | `v_configuration_presets` |
| `GET /api/players/me/settings`           | `v_player_settings` |
| `GET /api/players/me`                    | `v_player_profile`    |
| `GET /api/checkout-answers/review`       | `v_checkout_answers`  |
| `GET /api/statistics/overview`           | `v_session_overview`, `v_player_visit_facts`, `v_player_leg_facts`, `v_x01_checkout_darts` |
| `GET /api/statistics/games/:gameTypeKey/sessions` | `v_stats_session_facts` |
| `GET /api/statistics/games/:gameTypeKey/sections/:sectionId` | `v_stats_session_facts` |
| `GET /api/statistics/sessions/:sessionId/replay` | `v_stats_session_facts`, `v_stats_routine_step_facts`, `v_game_replay` |
| `GET /api/statistics/routines` | `v_stats_routine_run_facts` |
| `GET /api/statistics/routines/:routineKey` | `v_stats_routine_run_facts`, `v_stats_routine_step_facts` |
| `GET /api/statistics/routines/:routineKey/sections/:sectionId` | `v_stats_routine_run_facts` |
| `GET /api/statistics/routines/:routineKey/steps/:stepKey/sections/:sectionId` | `v_stats_routine_run_facts`, `v_stats_routine_step_facts`, `v_game_replay` (`step-result`); a GAME step also `v_stats_session_facts`, `v_stats_dart_facts`, `v_x01_checkout_darts` |
| `GET /api/statistics/routines/:routineKey/steps/:stepKey/sessions` | `v_stats_routine_run_facts`, `v_stats_routine_step_facts` |

Policy:

- replay/analytics endpoints stay close to 1:1 view contracts
- list/overview endpoints may wrap view output for stable API response shape and pagination
- `GET /api/sessions/:sessionId/darts` is analytics-only: `v_dart_analytics` includes only darts with complete intention data, so it returns an empty array for recreational sessions <!-- 2026-07-12 -->
- `GET /api/routines` projects `v_routine_execution` to one summary row per routine; the routine detail endpoints return the full ordered step set <!-- 2026-07-12 -->
- the `/api/routines*` and `/api/exercise-templates` rows shipped 2026-09-19 (D306, refined by D321), backed by migration `0038` (D336; applied 2026-09-19) and `app/src/services/routine.service.ts`. `v_routine_execution`'s other consumer is `POST /api/training-sessions`, which resolves a system routine's — or, since D321, the caller's own — ordered steps through it; until migration `0036` gave the view the columns a step resolves from, that read went around it against the template tables, leaving the designated read model with no consumer at all (D298/D299, issue #344) <!-- 2026-09-17; corrected 2026-09-19, D321 -->
- the `/api/schedules*` rows shipped 2026-09-20 (D342, refined by D343), backed by migration `0041` and `app/src/services/schedule.service.ts`. `GET /api/schedules` reads only `v_training_schedules` (list rows already carry `dayCount`); `GET /api/schedules/active` and `GET /api/schedules/:scheduleId` additionally read `v_training_schedule_days` to populate `days[]`, sorted by `dayOfWeek` in the service <!-- 2026-09-20 -->
- `GET /api/statistics/overview` is view-backed end to end: `v_x01_checkout_darts` (`0039`) replaced `v_double_out_checkout_darts` and its `SUM(d.score)` running total — wrong after a bust, which zeroes `turns.total_score` but keeps the darts' real board scores — with facts only; it projects the session's whole `configuration` snapshot rather than a single `starting_score` column, and the read layer decodes that snapshot and folds it through the same checkout-visit builders the live result modals use (D298 lineage, issue #342) <!-- 2026-09-19 -->
- `v_x01_checkout_darts` LEFT JOINs `exercise_configurations`, so a session can legitimately carry a NULL `configuration`; the read layer skips such a session (it contributes no checkout visits) rather than substituting a default or reconstructing a snapshot, and every other session in the same batch still folds normally — there is no starting score or ladder configuration to replay it from, so skipping is the only honest option <!-- 2026-09-19 -->

> **v1 implementation status (2026-07-22):** the Score Training first-deploy implements `POST /api/sessions`, `GET /api/sessions/active`, `PATCH /api/sessions/:id`, `POST /api/sessions/:id/events/batch`, `GET /api/configuration-templates`, and `POST /api/players/provision`; `GET`/`PATCH /api/players/me/settings` were added 2026-08-08; `GET`/`PATCH /api/players/me` were added 2026-08-15. The remaining frozen read endpoints (`GET /api/sessions` list, `GET /api/sessions/:id`, `/darts`) are contract-defined but implemented after the first engine — not a contract change. (S1)

---

## Error Contract

### Success envelope

```json
{ "ok": true, "data": {}, "requestId": "uuid" }
```

### Error envelope

```json
{
  "ok": false,
  "requestId": "uuid",
  "error": {
    "code": "DOMAIN_ERROR_CODE",
    "message": "human-readable summary",
    "retryable": false,
    "details": {}
  }
}
```

### Initial domain codes

- `UNAUTHORIZED`
- `PLAYER_NOT_PROVISIONED`
- `SESSION_ALREADY_COMPLETED`
- `SESSION_ALREADY_ACTIVE`
- `SESSION_OWNERSHIP_MISMATCH`
- `IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_PAYLOAD`
- `BATCH_INCONSISTENT_ORDERING`
- `BATCH_REFERENCE_MISSING`
- `INTERNAL_ERROR`
- `NOT_FOUND`
- `VALIDATION_FAILED`
- `INVALID_STATUS_TRANSITION`
- `SERVICE_UNAVAILABLE`
- `RATE_LIMITED` <!-- 2026-12-25 -->

### Authorization mapping

- `401 UNAUTHORIZED`: missing token, malformed token, invalid signature, expired token, or missing required claims (`sub`, `exp`).
- `403 PLAYER_NOT_PROVISIONED`: token is valid but no matching player can be resolved from `players.auth_user_id`.
- `403 SESSION_OWNERSHIP_MISMATCH`: token is valid but session/domain ownership authorization fails.

### Retry semantics

- Retryable: `503 SERVICE_UNAVAILABLE` (transient failures) with `retryable: true`; batch writes retry only with the same idempotency key. <!-- 2026-07-13 -->
- Not retryable: validation/auth `4xx` and idempotency mismatch `409`.

---

## Frozen Decisions

- Worker-to-database security model (v1): trusted Worker service-role only.
- PostgreSQL RLS is deferred from v1 and may be introduced later as defense-in-depth.
- JWT middleware verification contract (v1): required claims are `sub` and `exp`.
- Statistics scope: `overview` shipped 2026-09-06, composing 4 views in the service layer (no dedicated aggregate view); `trends` and `checkouts` are replaced by the planned section route (D365) and must be view-backed when built. <!-- 2026-07-12; overview shipped 2026-09-06; replaced 2026-09-26 -->
- Session participants (v1): a session admits 1-4 seats via an optional ordered `participants[]` input (array order is seat order); exactly one `PLAYER` seat is required, server-derived. `GUEST` and `DARTBOT` seats are implemented, capped per ruleset by `SEAT_CAPS`; guest/DartBot play is no longer deferred (D350, supersedes D61). <!-- 2026-07-12; restated as shipped 2026-09-21 -->
- Activity grouping (v1): activities are server-managed. A standalone game session gets one activity; a training routine's activity spans every step session started under it. Multi-session activities and routine-run writes shipped with Balanced Training and are no longer deferred (D301, supersedes D64). <!-- 2026-07-12; restated as shipped 2026-09-17 -->
- Response contracts (v1): every endpoint's response DTO is defined in `04-Endpoint-Contracts.md`; `03-Shared-Conventions.md` and `04` carry doc-version bumps under the freeze-semantics rule above. `GET /sessions/active` and `/sessions/:id/darts` return arrays. <!-- 2026-07-12; `/replay` dropped 2026-10-04, D403 -->
- Freeze semantics: the route surface and behavioral semantics are frozen; documents may take doc-only version bumps without violating the freeze. <!-- 2026-07-13 -->
- Session lifecycle (v1): every terminal transition (`COMPLETED`, `ABANDONED`) sets `completed_at` (server default `now()`); `ACTIVE` ⇔ `completed_at IS NULL` is a service-enforced invariant. <!-- 2026-07-13 -->
- Recovery model (v1): in-progress gameplay state is client-local (persisted Alpine stores); the server holds no mid-session gameplay. `GET /api/sessions/active` exists to resume-from-local or abandon. <!-- 2026-07-13 -->

---

## Related Documents

Implementation guidance that extends this contract without changing it:

| Document                        | Purpose                                                                              |
| ------------------------------- | ------------------------------------------------------------------------------------ |
| `01-Implementation-Strategy.md` | REST vs Astro Actions, proxy terminology, Cloudflare + Neon constraints (2026-07-13) |
| `02-Middleware-And-Layering.md` | Middleware responsibilities, layer ownership, `app/` folder structure (2026-07-13)   |
| `../07-Frontend/00-Overview.md` | Frontend API client integration and state ownership (2026-07-09)                     |
| `03-Shared-Conventions.md`      | Envelope builders, header contract, pagination, type system, error registry (2026-07-10) |
| `04-Endpoint-Contracts.md`      | Per-domain request/response contracts for the v1 surface (2026-07-10)                     |
