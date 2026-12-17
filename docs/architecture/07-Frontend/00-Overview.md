<!--
status: canonical
scope: frontend/integration
read-when: frontend API integration and state ownership
updated: 2026-12-17
-->

# Frontend Overview

> **Version:** 0.3.7 (routine builder paragraph restated present tense — move-up/move-down reorder shipped, `@alpinejs/sort` declined for now, D337, 2026-09-19); prior 0.3.6 (Visual Board Input section corrected: all 9 rulesets support it, marker clearing described as the reveal-then-clear timer, 2026-08-26); prior 0.3.5 (treble ring width corrected 10mm→8mm to match the regulation fix in `board-geometry.module.ts`, 2026-08-11); 0.3.4 (Score Training recovery/hard-gate alignment, 2026-07-17)
>
> This document defines how the Astro frontend in `app/` integrates with the Worker API layer.
>
> It covers state ownership, API client patterns, and hydration behaviour.
>
> API contract details remain in `../06-API/00-Overview.md`.

---

# Purpose

The frontend exists to provide user interaction, rendering, and temporary gameplay state.

It must not become the primary source of business logic or the owner of persistent domain data.

This document defines how the presentation layer communicates with the API boundary defined in `06-API/`.

Structural patterns (folders, Alpine, modules) live in the handbook chapters below.

A player-authored routine builder ships as Phase 1 of
`docs/superpowers/specs/2026-09-17-configurable-training-routines-roadmap-design.md`
(migration `0038`, D336), against the `/api/routines` write contract in
`06-API/04-Endpoint-Contracts.md`. `RoutineBuilder.astro`/`RoutineStepRow.astro`
reorder a step list by drag (`@alpinejs/sort`, D351) or by keyboard on the
focusable grip button (ArrowUp/ArrowDown, with an `aria-live` announcement,
D380). <!-- 2026-10-01 -->

---

# Handbook Index

| Doc | Answers |
| --- | ------- |
| `01-Rendering-Strategy.md` | Prerender-default, middleware, route classes |
| `02-Folder-Structure.md` | `app/src/` tree, aliases, suffixes |
| `03-Alpine-Patterns.md` | `app.factory`, stores, forms, `$persist` |
| `04-Modules-And-OOP.md` | Modules, portable UI kit, validation boundary |
| `05-Astro-Components.md` | `.astro` authoring: frontmatter, props, class composition, slots |
| `07-Style-Guide.md` | Sky/glass/surface tokens, primitives, typography, motion, a11y (2026-07-22) |
| `10-Frontend-Agent-Guide.md` | Condensed agent rules |

**Authority:** API integration and data flows — this file. Rendering, folders, Alpine, modules, components — `01`–`05`.

---

# Layer Ownership

| Responsibility | Owner |
| -------------- | ----- |
| User interaction and UX | Frontend |
| Game engine and scoring logic (in-session) | Frontend |
| Temporary gameplay state during active session | Frontend |
| Persistent domain data | PostgreSQL (via API) |
| Identity verification | Worker middleware |
| Domain authorization and transactions | Worker service layer |
| Authentication (login, token refresh) | Neon Auth (external) |

The frontend never communicates directly with PostgreSQL.

---

# State Model

## Temporary state (frontend-owned)

During an active session, the frontend owns:

- current score and turn progression
- UI interaction state
- in-progress dart entry before batch upload
- Alpine.js component state

Temporary state is held in the `game` store using the `$persist` plugin (localStorage): one record per open session this device holds, keyed by `sessionId`, at most one per game type, so it survives page refreshes and switching games on the same device (D0609). Recovery is client-local via shared `session-recovery.ts` (D118): when the device holds a record for the server's `ACTIVE` session of the page's game type (`"match"`), that record is selected and the client resumes — setup shows a Continue/Abandon modal; play resumes silently. Otherwise nothing is abandoned automatically (D460); setup offers to abandon it. The one exception is an empty session (a record here with no turns): setup of the same game replaces it without asking, and the active-sessions load abandons it once it is older than 12 hours ([pending:auto-clean-empty-sessions]). A successful `GET /api/sessions/active` drops the records of sessions the server no longer lists. The server holds no mid-session gameplay; losing the device (or clearing storage) loses the in-progress session. <!-- 2026-12-17 -->

## Persistent state (API-owned)

After session completion, persistent state is written via the API:

- activities, exercise sessions, stages, turns, darts
- configuration snapshots
- session status transitions

The frontend sends gameplay-derived payloads. It does not send persistence UUIDs. The Worker generates UUIDv7 for runtime entities.

**Default (D90):** a completed session whose batch upload fails is held in a persisted `outbox` store and retried (same `Idempotency-Key`) until the server confirms it — the finished batch is never dropped between completion and acknowledgement. Mechanism: `03-Alpine-Patterns.md` (Completed-Batch Outbox).

**Score Training (D119):** play completion uses a synchronous hard-gate — Back / Play again stay disabled until batch POST and `PATCH COMPLETED` both succeed. Results render as a play-page modal from a component-local snapshot; there is no dedicated `/results` page for this flow (supersedes D112 for Score Training). <!-- 2026-07-17 -->

---

# Visual Board Input

An ANALYTICS + `VISUAL_BOARD` session captures **one dart at a time** by pointer on a drawn board, instead of a typed visit total. Every ruleset declares it as a capability pair (`lib/game/rulesets/capabilities.ts`). The mode pair is chosen in **Settings → App mode** (`AppModeForm.astro`), not on the game's setup screen; setup forwards the settings store through `resolveSessionModePair` (`lib/game/session-mode-resolution.ts`), which narrows the choice to what the ruleset's capability declaration actually supports. Once a session exists, the session's own stored pair — not the settings store — is the authority for how it is played and validated.

**The gesture is press-drag-release, never a bare tap.** On `pointerdown` a magnifier opens beside the fingertip showing the board under the crosshair plus the live resolved read (`TREBLE 20 · 60`). Dragging moves the point; nothing is committed until `pointerup`. `pointercancel` discards. A press that never moves still commits at its own position, so a confident throw costs one gesture.

Nothing commits on press because the treble ring is ~8 mm tall against a ~45 px fingertip: the player must be able to see what is under the crosshair and correct before letting go. A misread tap is not a cosmetic error — it writes a wrong `hitZoneKey` and coordinate pair into the fact log, and completed gameplay is immutable (D199).

**"Bounce out"** commits a `MISS` with `locationX`/`locationY` null — the pair is written together or not at all (`chk_dart_location_pair`). This is the honest record of a dart whose landing point the player never observed; it is not a zero-score dart that landed somewhere.

**Landed darts are drawn as markers on the board.** They show the most recent turn's located darts — still open, or just closed by its last dart. A closed visit's grouping stays on the board for 1500ms (the reveal-then-clear timer, `04-Architecture-patterns.md` Pattern 19), then clears — the same timer every board-input game uses, whether or not it also renders a 3-dart preview strip. An unseen dart has no coordinate and is not drawn.

**The board replaces the keypad while a visual session is being played** (D201, superseding D199's keypad clause): `ScoreInput.astro` is hidden and `BoardInputPanel.astro` carries its own icon-only undo button (`aria-label="Undo dart"`). The server still accepts a dartless keypad visit inside a visual session, so the persistence path never assumes darts — only the UI is exclusive. Both engines dispatch `record()`, `wouldComplete()` and `undo()` on the *shape* of the input (visit total vs `DartObservation`), never on the session's stored mode, so the two input paths remain able to coexist within one session and `undo()` stays an exact inverse of whichever one wrote the turn (D198).

**Views bind at `board`, never at `input`.** The controller keeps its state in closure variables behind getters, which Alpine's reactivity cannot observe; `boardInputData()` re-copies its readings onto a plain reactive `board` field after every call, and that mirror is what the magnifier and markers read (D202).

Pieces: `components/ui/DartBoard.astro` (presentational SVG, mm viewBox, marker slot), `components/ui/BoardMagnifier.astro` (overlay), `components/layout/games/BoardInputPanel.astro` (the block both play pages mount), `modules/game/board-input.module.ts` (pure transform, placement and state machine), `lib/game/board-input.data.ts` (the Alpine/DOM bridge and the reactive mirror). <!-- 2026-08-09 -->

---

# Data Flow

## Write flow

```
User interaction
    │
    ▼
Game engine (frontend)
    │
    ▼
Temporary client state
    │
    ▼
Session complete
    │
    ▼
POST /api/sessions/:sessionId/events/batch
    │  Authorization: Bearer <JWT>
    │  Idempotency-Key: <uuid>
    ▼
Worker service layer → PostgreSQL
```

Rules:

- batch upload at session boundary — not per-dart API calls
- include `Idempotency-Key` on every batch write for safe retries
- frontend payload contains gameplay ordering and dart facts, not persistence UUIDs

## Read flow

```
Page load (skeleton)
    │
    ▼
Client-side fetch to /api/*
    │  Authorization: Bearer <JWT>
    ▼
Worker → v_* views → JSON envelope
    │
    ▼
Hydrate UI (Alpine / DOM update)
```

---

# API Client Pattern

## Transport

All protected API calls use:

```
Authorization: Bearer <JWT>
```

Token acquisition and refresh are handled by Neon Auth — not by custom API endpoints.

## Response handling

All API responses use the standard envelope from `06-API/00-Overview.md`.

Success:

```json
{ "ok": true, "data": {}, "requestId": "uuid" }
```

Error:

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

Frontend client code must:

1. check `ok` before reading `data`
2. handle domain error codes for user-facing messages
3. retry only when `error.retryable === true` and an idempotency key is available (batch writes)

## Skeleton-first hydration

For data-heavy pages (session history, statistics, active sessions):

1. render page shell and skeleton UI immediately
2. fetch from `/api/*` on client
3. hydrate content when the response resolves
4. show error state on failure (do not silently fail)

This pattern keeps first paint fast while respecting the API as the only data gateway.

---

# Client Structure

Browser code uses `@client/` (API client, auth, Alpine factory), top-level `stores/`, `forms/`, `modules/`. Shared API contract types live at `@client/api/types` (re-raised from the Worker's `@routes/types`). Full tree, aliases, and suffix rules: `02-Folder-Structure.md`.

> **v1 note:** statistics API endpoints are deferred post-v1 (see `../06-API/00-Overview.md`). The `/statistics` route is a placeholder shell only — no stats API calls until view-backed endpoints ship. <!-- 2026-07-14 -->

Server-side response helpers live in `lib/server/` — `@client/api/` is browser code only (see `../06-API/02-Middleware-And-Layering.md`). <!-- 2026-07-13 -->

## Client wrapper responsibilities

| Concern | `@client/api/client.ts` | Page / form |
| ------- | ----------------------- | ----------- |
| Attach Bearer token | Yes | Never |
| Parse ok/error envelope | Yes | — |
| Map domain codes to UI messages | `lib/client/errors.ts` (`getErrorMessage`) — mandatory, single mechanism | Calls it, never re-implements |
| Retry logic | Yes (retryable only) | — |
| Business logic | Never | Never |

---

# Example Calls

## Read active sessions

```typescript
const response = await apiClient.get('/api/sessions/active');
// response.data contains view-backed session list
```

## Batch write at session complete

```typescript
await apiClient.post(`/api/sessions/${sessionId}/events/batch`, {
  headers: { 'Idempotency-Key': idempotencyKey },
  body: gameplayPayload,
});
```

The payload shape is `EventsBatchRequest` in `../06-API/04-Endpoint-Contracts.md`. Payloads contain gameplay facts, not persistence UUIDs.

---

# Astro Actions — Frontend Guidance

Astro Actions are not the primary API integration mechanism for this application.

For v1:

- use `fetch` (via `@client/api/client.ts`) for all domain API calls
- do not replace REST endpoints with Actions for sessions, routines, or statistics
- Actions may be introduced post-v1 for internal UI-only forms that delegate to the same service layer

Rationale: the frozen API contract is REST under `/api/*` with Bearer JWT and custom headers. See `06-API/01-Implementation-Strategy.md`.

---

# Frontend Must Not

| Anti-pattern | Reason |
| ------------ | ------ |
| Direct database access | violates layer boundaries |
| Generate persistence UUIDs | Worker owns UUIDv7 for runtime entities |
| Compute statistics for display from raw tables | statistics come from API / views |
| Store completed gameplay as source of truth locally | PostgreSQL is authoritative |
| Parse or verify JWT in page scripts | middleware owns identity verification |
| Per-dart API calls during active play | batch write at session boundary |
| Rely on the server for mid-session recovery | in-progress state is client-local (persisted Alpine store) |
| Silent abandon on session **mismatch** | only the player abandons a session; setup asks first (D460, supersedes D88) |
| Use `x-init` | deprecated — use factory `init()` via `x-data="factory()"` |

---

# Technology Stack

| Layer | Technology |
| ----- | ---------- |
| Framework | Astro.js |
| Interactivity | Alpine.js |
| Styling | Tailwind CSS |
| API transport | `fetch` with Bearer JWT |
| Auth provider | Neon Auth |
| Deployment | Cloudflare Workers (`@astrojs/cloudflare`) |

---

# Related Documents

| Document | Purpose |
| -------- | ------- |
| `01-Rendering-Strategy.md` | Prerender-default, middleware |
| `02-Folder-Structure.md` | Tree, aliases, suffixes |
| `03-Alpine-Patterns.md` | Alpine factory, stores, forms |
| `04-Modules-And-OOP.md` | Modules, portable UI kit |
| `05-Astro-Components.md` | `.astro` authoring conventions |
| `07-Style-Guide.md` | Sky/glass/surface tokens, primitives, typography, motion, a11y (2026-07-22) |
| `10-Frontend-Agent-Guide.md` | Condensed agent rules |
| `../06-API/00-Overview.md` | Frozen API contract (v1.3.0) |
| `../06-API/01-Implementation-Strategy.md` | Why REST endpoints over Actions |
| `../06-API/02-Middleware-And-Layering.md` | Middleware and service layer structure |
| `../02-System-Architecture.md` | Presentation layer responsibilities |
| `../01-Principles.md` | Frontend principles |
