# Open games shown as "on another device" — findings and target design

Date: 2026-12-17 · Owner: Levi · Procedure: `auditing-the-codebase` · Companion: `2026-12-17-data-loading-design.md`

The owner plays and tests on one device only, yet resume cards regularly say a game is "in progress on another device" and can't be continued. This spec finds the cause, checks whether it collides with the data-loading design, and defines the fix. Nothing here changes code.

## Intent

- Every open game started on this device can be continued on this device.
- "On another device" appears only when that is true.
- Fewer empty open games pile up on the server.

Non-goals: resuming a game on a different device, which needs incremental fact upload (#815, see "Later"); changing game rules or engines.

Anti-goals:
- a session is abandoned without the player choosing it, except an empty one under owner decision 2;
- turns already thrown are lost;
- a finished game's turns are dropped before the server confirms its upload.

## How it works today

| Part | Behaviour | Where |
| --- | --- | --- |
| Server | One open session per player **per game type** (partial unique index) | `uq_sessions_single_active` on `exercise_sessions (player_id, coalesce(game_type_id, exercise_type_id)) where completed_at is null` |
| Device | **One** persisted slot (`game.*` in localStorage) for whichever game was started last | `app/src/stores/game.store.ts:57-102` |
| Start from setup | Server session created, then the slot is overwritten with `startSession` | `app/src/lib/game/setup-controller.ts:150-171` |
| Routine game step | Slot reset, then overwritten | `app/src/lib/training/routines/adapters/game.adapter.ts:83-84` |
| Fact upload | One batch at completion or abandon; mid-game turns live only in the slot | `app/src/lib/game/play-lifecycle.ts:845-852` |
| Resume card | `local` only if the slot holds that exact session id and ruleset; otherwise "Progress is on another device" | `lib/game/resume-deck.data.ts:124-133`, `ResumeSessionDeck.astro:100`, `ResumeSessionCompact.astro:42` |
| Setup | Reconciles only the server session of its own game type; returns `"elsewhere"` for any mismatch | `lib/game/session-recovery.ts:37-49`, D0460 |

D0460's own context already names the trigger, "the single-slot `game` store was reused for another game", but treats it as "elsewhere".

## Baseline (production, measured 2026-12-17 with Neon MCP `run_sql`)

All-time game sessions (`game_type_id is not null`), since 2026-07-25:

| Measure | Sessions |
| --- | --- |
| Not completed (abandoned or open) | 319 |
| …a session of another game type started while it was open | 45 |
| …of those, open for more than 1 hour | 41 |
| Not completed with 0 turns | 216 |

Trace from 16–17 Dec (times UTC):

| Time | Event | Device slot |
| --- | --- | --- |
| 16 Dec 19:37 | TUOD started, 0 turns | TUOD |
| 16 Dec 20:09 | 121 started | 121. TUOD now "elsewhere"; still ACTIVE on 17 Dec |
| 16 Dec 20:57–21:09 | Singles Training, Shanghai | overwritten twice; 121 now "elsewhere" |
| 16 Dec 21:36:23 | 121 abandoned; new 121 at 21:36:27 | "Start new" on a game the device had lost |
| 17 Dec 19:08 | that 121 (0 turns, open 22 h) abandoned, new 121 started | same again |

Not measurable today, because sessions carry no device identity: separate storage for Safari and the iOS Home Screen app, cleared site data, and `STORE_VERSION` bumps all empty the slot too.

## Findings

| # | Where | What | Severity |
| --- | --- | --- | --- |
| S-F1 | `game.store.ts` vs `uq_sessions_single_active` | The device keeps one game; the server keeps one per game type. Starting another game orphans the first on this device | high |
| S-F2 | `setup-controller.ts` | The server session is created at Start, before any dart; 216 of 319 unfinished sessions have 0 turns | medium |
| S-F3 | resume deck, setup modal | No device identity, so "lost on this device" is shown as "on another device" | medium |
| S-F4 | `session-recovery.ts` | Starting game B never mentions that game A is open | low |

## Collision with the data-loading design

There is no blocking collision. This is a device-state and write-path issue; the companion spec is about reads. The two touch in two places, and both rules go into the companion spec:

- The Home view model returns `activeSessions`. They are **never** rendered from a persisted copy, so a stale list can't offer a closed game.
- The resume deck merges server sessions with device progress. After this fix it reads the per-session device store (below), not the single slot.

## Approaches

**A. One device record per open session (recommended).** The device can then hold everything the server allows. This is the smallest change that removes S-F1, and it has no server change.

**B. One open game per player.** Narrow the server to the device's model: starting a game while another is open asks to finish or abandon it first. This is simpler to reason about, but it changes how the owner plays (switching games mid-session), needs a migration that replaces the unique index, and affects routines.

**C. Server-side checkpoints.** Upload each visit, so any device can resume. This removes the problem entirely but is the largest change (#815: write path, idempotency, conflicts). Kept for later.

## Target design (approach A)

### Device store

- `game` becomes a façade over a persisted map `sessions: Record<sessionId, LocalGame>`, plus `currentSessionId`. `LocalGame` holds today's fields: game and ruleset keys, snapshot, mode pair, stages, turns, timer fields, idempotency key.
- Existing readers keep `$store.game.turns` and the rest. Getters resolve them against `currentSessionId`, so engines and play pages don't change.
- `startSession` adds a record and makes it current. It never touches other records.
- The resume card, the setup "Continue" action and the routine adapter set `currentSessionId` before navigating.
- `reset()` removes only the current record. Completion and abandon call it as today.
- **Sync:** whenever the active-sessions list loads successfully, records whose session is not in the list are dropped. A finished game whose upload failed is still ACTIVE on the server, so it stays listed and its record survives. A failed list load drops nothing.
- **Migration:** on the first load after release, a non-empty legacy slot becomes the first map entry. `STORE_VERSION` 3 → 4 is a migration, not a discard, so no turns are lost.
- **Size guard:** at most one record per game type, matching the server index.

### Device identity

- On first load, `deviceId` (UUIDv7) is generated and persisted in localStorage.
- Sent on session create (`POST /api/sessions`, `training-sessions`). Stored as `exercise_sessions.device_id uuid null`: a new migration, a runtime fact, not a statistic.
- Returned in `GET /api/sessions/active`.
- Card states:

| State | Condition | Shown |
| --- | --- | --- |
| Resumable | the device holds a record for the session | progress + Continue (today's card) |
| On another device | `device_id` set and ≠ this device | "Progress is on another device" + Start over (today's text) |
| Lost on this device | `device_id` = this device (or null, for older sessions) and no record | new text and its actions, e.g. "Progress wasn't saved on this device" + Start over |

- The third state is a visible change. It is drawn in the Design System artifact and approved before the plan (D0599). The deck keeps its no-skeleton behaviour.

### Empty sessions (owner decision 2: auto-clean)

- **Auto-clean (chosen):** a session counts as empty only when **this device** holds its record and that record has 0 turns. The server can't tell: turns are uploaded only at completion, so every game in progress has 0 turns on the server. An empty session is abandoned without asking (a) when setup starts a new game of the same type, and (b) when the active-sessions list loads and the empty record is older than 12 hours. A session this device holds no record of is never auto-cleaned; it gets the S2 card state instead. A new decision record narrows D0460 to sessions with turns.
- **Late start (alternative):** create the server session when the first visit is recorded. No empty sessions ever exist, but every game's play flow changes, as do setup's "already active" checks.

### Later: checkpoints

Per-visit upload (#815) would make "on another device" resumable and remove the third card state. It is out of scope here and would be designed with the write path.

## Phases (one PR each)

- **S0. Device id.** Migration adding `device_id`, the create payloads, the active-sessions response, and logging of reconcile outcomes. No visible change.
- **S1. Per-session device store.** Map, façade, migration, routine adapter, sync. Runs alongside data-loading Phase 1.
- **S2. Card states.** Design System frames first, then the third state on the deck, the compact card and the setup modal.
- **S3. Empty sessions.** Auto-clean, with its decision record. Needs S1, but not S0.

## Owner decisions (answered 2026-12-17)

1. **Multiple open games:** A — one device record per open game. No server change to the single-active index.
2. **Empty sessions:** auto-clean. Sessions with 0 turns are abandoned without asking, when replaced or after 12 hours, and D0460 is narrowed to sessions with turns (new decision record in S3).
3. **Order:** recommended default. S1 runs alongside data-loading Phase 1, then S3. S0 and S2 follow once the Design System frames for the new card state are approved.

## Left to the builder

The façade's internals, record key names, where `deviceId` is generated, the exact 12-hour threshold constant, and test placement.
