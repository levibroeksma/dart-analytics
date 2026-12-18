# Open Games S1 — Per-Session Device Store Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every open game started on this device stays resumable here, so switching games no longer produces "on another device" cards.

**Architecture:** The persisted `game` store keeps a map of records keyed by session id, plus a `currentSessionId`. Today's field names (`sessionId`, `turns`, `configSnapshot`, …, 407 uses in 80 files) become getters and setters over the current record, so engines and play pages don't change. Reconciliation selects the record for its game type instead of comparing one id. The active-sessions store drops records the server no longer lists.

**Tech Stack:** Alpine stores with `@alpinejs/persist` (localStorage, keys prefixed `_x_`), Vitest.

**Spec:** `docs/superpowers/specs/2026-12-17-open-session-device-store-design.md` (Target design, Device store; Phases, S1)

## Global Constraints

- No server, API or schema change.
- At most one record per game type (mirrors `uq_sessions_single_active`). `startSession` for a game type that already has a record replaces that record only.
- `STORE_VERSION` 3 → 4 **migrates**: a legacy single slot with a non-null `sessionId` becomes the first record, keeping all its turns.
- Session recovery never abandons (D0460 unchanged in S1).
- Persisted keys, exact: `game._v`, `game.records`, `game.currentSessionId`. Legacy `game.*` field keys are removed after migration.

## Review Focus

- **Two tabs or a reload mid-game:** reload `/games/501/play` with a 121 record also present. Play must resume 501 (select by game type), not whichever record was current last.
- **A setter with no current record** (e.g. `idempotencyKey = …` after `reset()`): a no-op that doesn't throw and creates no record.
- **Failed active-sessions load:** no record is dropped.
- **Routine game step** while a single game of the same type is open: the server refuses the second ACTIVE session of that type today (`SESSION_ALREADY_ACTIVE`). The routine's existing handling stays; the single game's record is untouched.
- **Migration with corrupt legacy JSON:** start empty, don't throw (same as today's version discard).

---

### Task 1: Records map and façade in `game.store.ts`

**Files:**
- Modify: `app/src/stores/game.store.ts`, `app/src/stores/types.ts` (or wherever the store's type lives; `rg -n "gameStore>" app/src`)
- Modify: `app/src/lib/game/types.ts` (`LocalGame` gains `gameTypeKey`, `captureModeKey`, `inputModeKey`, `templateRef`, the timer fields and `idempotencyKey`, and is exported as the record type)
- Test: `app/tests/stores/game.store.test.ts`

**Interfaces:**
- Produces on the store:
  - `records: Record<string, LocalGame>`
  - `currentSessionId: string | null`
  - `recordFor(gameTypeKey: string): LocalGame | null`
  - `select(sessionId: string): boolean` (false when no such record)
  - `holds(sessionId: string): boolean`
  - `drop(sessionId: string): void`
  - `dropExcept(sessionIds: readonly string[]): void`
  - unchanged: `startSession(input)`, `reset()` (drops the current record only), `recordFacts`, `setSessionModes`, `contextRow`, and every field name as a get/set pair over `records[currentSessionId]`

- [ ] **Step 1: Write the failing tests.**
  - "starting a second game keeps the first": `startSession(501 S1)`, `recordFacts` with 2 turns, `startSession(121 S2)` → `holds("S1") && holds("S2")`, and `records.S1.turns.length === 2`.
  - "fields read the current record": after `select("S1")`, `turns.length === 2`; after `select("S2")`, `turns.length === 0`.
  - "same game type replaces only its own record": `startSession(501 S3)` → `holds("S1") === false`, `holds("S2") === true`.
  - "reset drops only the current record".
  - "setters with no current record are no-ops": after `reset()`, `idempotencyKey = "k"` leaves `Object.keys(records)` unchanged.
  - "migrates a v3 slot": seed `localStorage` with `_x_game._v = 3`, `_x_game.sessionId = "S9"`, `_x_game.turns = [t]` and the rest → after `init()`, `records.S9.turns` equals `[t]`, `currentSessionId === "S9"`, `_v === 4`, and the legacy keys are gone.
  - "drops unknown versions": `_v = 2` → empty records (today's discard rule).
- [ ] **Step 2: Run** `cd app && npx vitest run tests/stores/game.store.test.ts`. Expected: the new cases FAIL.
- [ ] **Step 3: Implement.** Keep `records` and `currentSessionId` as the only `$persist` fields, each with its own `persist()` call (D120). Assign to a field by replacing the record object (`records[id] = { ...rec, turns }`), so `$persist` sees the change.
- [ ] **Step 4: Run** the same command, then the whole suite with `npx vitest run`. Expected: PASS. Every existing store consumer test passes unchanged; if one fails, the façade is wrong — fix the façade, never the test.
- [ ] **Step 5: Commit** `feat(game): keep one device record per open session`.

### Task 2: Reconcile by game type

**Files:**
- Modify: `app/src/lib/game/session-recovery.ts`, `app/src/lib/game/setup-session.ts:47`, `app/src/lib/game/play-lifecycle.ts:132`
- Test: `app/tests/lib/game/session-recovery.test.ts`, `setup-session.test.ts`, `play-lifecycle.test.ts`

**Interfaces:**
- Produces: `reconcileActiveSession(gameTypeKey: string, serverSessions: SessionActiveData[], store: { recordFor(k: string): LocalGame | null; select(id: string): boolean; drop(id: string): void }): Promise<{ action: "match" | "elsewhere" | "no_active"; activeSession: SessionActiveData | null }>`. The `localSessionId` parameter is removed.
- Rules:
  - `"match"` when the server's ACTIVE session for the game type has a record; that record is selected.
  - `"elsewhere"` when the server has one and there is no record for it.
  - `"no_active"` drops this game type's record when the server has none.

- [ ] **Step 1: Write the failing tests.**
  - The store holds 121 (current) and 501. A 501 reconcile with server [501 S1] → `"match"`, and `currentSessionId === "S1"`.
  - The store holds only 121. A 501 reconcile with server [501 S1] → `"elsewhere"`; records unchanged.
  - The store holds 501 S1. A 501 reconcile with server [] → `"no_active"`; S1 dropped, 121 kept.
- [ ] **Step 2: Run** `npx vitest run tests/lib/game/session-recovery.test.ts tests/lib/game/setup-session.test.ts tests/lib/game/play-lifecycle.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** and update both callers.
- [ ] **Step 4: Run the same command.** Expected: PASS.
- [ ] **Step 5: Commit** `fix(game): resume the open game of this type, not only the last one started`.

### Task 3: Resume cards read records

**Files:**
- Modify: `app/src/lib/game/resume-deck.data.ts` (`holdsSession`, `localProgress`, `toResumeCards` take the store's `records`); the card's Continue action calls `$store.game.select(sessionId)` before navigating
- Modify: `app/src/components/layout/sessions/ResumeSessionCompact.astro` / `ResumeSessionDeck.astro`, only where they pass `$store.game`
- Test: `app/tests/lib/game/resume-deck.data.test.ts`

**Interfaces:**
- Produces: `toResumeCards(sessions: SessionActiveData[], records: Record<string, LocalGame>, now: Date, cards?: readonly GameCardDescriptor[]): ResumeCard[]`

- [ ] **Step 1: Write the failing test.** Records for 501 S1 and TUOD S2, server [S1, S2] → both cards have `local: true`, each with its own progress `detail`.
- [ ] **Step 2: Run** `npx vitest run tests/lib/game/resume-deck.data.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the same command.** Expected: PASS.
- [ ] **Step 5: Commit** `fix(home): resume deck finds every open game this device holds`.

### Task 4: Sync drops closed records

**Files:**
- Modify: `app/src/stores/active-sessions.store.ts` (`load()` on success calls `game.dropExcept(sessions.map(s => s.sessionId))` through an injected callback, keeping the store free of a direct `Alpine.store` read)
- Modify: `app/src/lib/client/alpine/register-stores.ts` (wire the callback)
- Test: `app/tests/stores/active-sessions.store.test.ts`

**Interfaces:**
- Produces: `activeSessionsStore(onLoaded?: (sessionIds: string[]) => void)`

- [ ] **Step 1: Write the failing tests.** A successful load calls `onLoaded` once with the ids. A failed load never calls it.
- [ ] **Step 2: Run** `npx vitest run tests/stores/active-sessions.store.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the same command.** Expected: PASS.
- [ ] **Step 5: Commit** `fix(game): drop device records of sessions the server closed`.

### Task 5: Routine game step uses its own record

**Files:**
- Modify: `app/src/lib/training/routines/adapters/game.adapter.ts:83-84`, replacing `reset()` + `startSession` with `startSession` alone (Task 1 replaces only the same game type's record)
- Test: the adapter's existing test (`rg -ln "game.adapter" app/tests`)

- [ ] **Step 1: Write the failing test.** The store holds a 501 record. Opening a `GAME:CRICKET_V1` step leaves the 501 record in place and makes the Cricket record current.
- [ ] **Step 2–4:** Run it (FAIL), implement, run again (PASS).
- [ ] **Step 5: Commit** `fix(training): routine game steps no longer erase an open single game`.

### Task 6: Docs, decision, gates

- [ ] `07-Frontend/00-Overview.md` (temporary-state paragraph, D118) and `03-Alpine-Patterns.md`: one record per open session, selected by game type.
- [ ] Add a decision record: `decisions/frontend/alpine/pending-one-device-record-per-open-session.md`, citing owner decision 1 (2026-12-17). It refines D0460's context; D0460's outcome is unchanged.
- [ ] Manual check on the dev server: start 501, throw 2 visits, go Home, start Cricket, go Home. Both cards must show progress and Continue; continuing 501 shows the 2 visits.
- [ ] `context-maintenance`, `run-all-gates`. Commit `docs(game): per-session device store`.
