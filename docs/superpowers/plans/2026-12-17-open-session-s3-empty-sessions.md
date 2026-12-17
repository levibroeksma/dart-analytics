# Open Games S3 — Auto-Clean Empty Sessions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Open games in which no dart was thrown on this device are abandoned automatically, so they stop piling up as resume cards.

**Architecture:** A session is empty only when this device holds its record (S1) and that record has 0 turns. The server can't tell, because turns upload at completion. Empty sessions are abandoned in two places: setup, when the player starts a new game of the same type, and the active-sessions load, when the empty record is older than 12 hours. A session without a device record is never touched.

**Tech Stack:** Alpine stores, `completeSession(sessionId, "ABANDONED")` from `@client/api/sessions`, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-17-open-session-device-store-design.md` (Empty sessions; Phases, S3; owner decision 2)

**Depends on:** S1 (`2026-12-17-open-session-s1-device-store.md`) merged.

## Global Constraints

- Empty means `records[id] !== undefined && records[id].turns.length === 0`. Nothing else counts.
- Age threshold, exact: `EMPTY_SESSION_MAX_AGE_MS = 12 * 60 * 60 * 1000`, measured from the server's `startedAt`.
- Routine steps (`isRoutineStep: true`) are never auto-cleaned; routines own their sessions (D285).
- A failed abandon leaves the session and its record in place and shows no error. The next load tries again.

## Review Focus

- **Setup of the same game type, local record with 0 turns:** no "active session" modal; the old session is abandoned first, then the new one is created. A modal here would be the old behaviour.
- **Setup of the same game type, local record with 1+ turns:** the modal still shows (D0460 for sessions with turns).
- **Exactly 12 hours old:** not cleaned (strictly older than the threshold).
- **Clock skew:** `startedAt` in the future relative to the device. Treat the age as 0; don't clean.
- **Abandon request fails offline:** the card remains and nothing throws to the console as an unhandled rejection.

---

### Task 1: Empty-session rule

**Files:**
- Create: `app/src/lib/game/empty-sessions.ts`
- Test: `app/tests/lib/game/empty-sessions.test.ts`

**Interfaces:**
- Produces:
  - `EMPTY_SESSION_MAX_AGE_MS: number`
  - `isEmptyHere(session: SessionActiveData, records: Record<string, LocalGame>): boolean`
  - `staleEmptySessions(sessions: SessionActiveData[], records: Record<string, LocalGame>, now: Date): SessionActiveData[]`

- [ ] **Step 1: Write the failing tests.**
  - `isEmptyHere`: a record with `turns: []` → true; with 1 turn → false; no record → false; `isRoutineStep: true` → false.
  - `staleEmptySessions` with `now = 2026-12-17T20:00:00Z`: an empty one started `2026-12-17T07:59:59Z` → included; started `08:00:00Z` → excluded (exactly 12 h); started `2026-12-18T00:00:00Z` → excluded.
- [ ] **Step 2: Run** `cd app && npx vitest run tests/lib/game/empty-sessions.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the same command.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(game): rule for empty open sessions`.

### Task 2: Setup replaces an empty session without asking

**Files:**
- Modify: `app/src/lib/game/setup-session.ts` (`reconcile`: on `"match"` where `isEmptyHere`, call `completeSession(id, "ABANDONED")`, then `$store.game.drop(id)`, and set `showActiveSessionModal = false`)
- Test: `app/tests/lib/game/setup-session.test.ts`

- [ ] **Step 1: Write the failing tests.**
  - Empty local record → `completeSession` called with `(id, "ABANDONED")`, record dropped, modal hidden.
  - Record with turns → modal shown, no `completeSession` (unchanged).
  - `completeSession` rejects → modal shown as today (the player decides), record kept.
- [ ] **Step 2: Run** `npx vitest run tests/lib/game/setup-session.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the same command.** Expected: PASS.
- [ ] **Step 5: Commit** `fix(game): starting a game replaces an empty one of the same type without asking`.

### Task 3: Clean stale empty sessions on load

**Files:**
- Modify: `app/src/stores/active-sessions.store.ts`. After a successful load: for each `staleEmptySessions(...)` item, `completeSession(id, "ABANDONED")`, all at once, each failure ignored. On success, drop the record and remove the session from `sessions`.
- Modify: `app/src/lib/client/alpine/register-stores.ts` (the store gets `records` access through the S1 callback wiring; extend it to `{ records(): Record<string, LocalGame>; drop(id: string): void }`)
- Test: `app/tests/stores/active-sessions.store.test.ts`

**Interfaces:**
- Consumes: `staleEmptySessions` (Task 1); S1's `activeSessionsStore(onLoaded)` hook, changed to `activeSessionsStore(local?: { records(): Record<string, LocalGame>; drop(id: string): void; dropExcept(ids: readonly string[]): void })`

- [ ] **Step 1: Write the failing tests.**
  - One stale empty session and one live session → `completeSession` called once; `sessions` holds only the live one after `load()` settles.
  - The abandon rejects → the session stays in `sessions` and its record stays; `load()` resolves.
  - The deck still renders once: `loaded` becomes true only after the clean-up settles, so cards don't jump.
- [ ] **Step 2: Run** `npx vitest run tests/stores/active-sessions.store.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the same command, then `npx vitest run`. Expected: PASS.
- [ ] **Step 5: Commit** `fix(game): abandon empty open games older than 12 hours`.

### Task 4: Decision, docs, gates

- [ ] Add a decision record: `decisions/frontend/alpine/pending-auto-clean-empty-sessions.md`. Chosen: owner decision 2 (2026-12-17). It narrows D0460's "only the player ends a session" to sessions with turns. D0460's chosen option is not edited.
- [ ] `07-Frontend/00-Overview.md` temporary-state paragraph: add the empty-session rule and its 12-hour threshold.
- [ ] `context-maintenance`, `run-all-gates`. Commit `docs(game): auto-clean empty sessions`.
