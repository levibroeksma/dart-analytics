---
id: pending
status: accepted
date: 2026-12-17
origin: contemporaneous
original-date:
tags: [frontend, alpine, persist, sessions]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Keep one device record per open session in the game store

## Context and Problem Statement
The `game` store persisted a single slot, while the server allows one `ACTIVE` session per game type (`uq_sessions_single_active`). Starting a second game overwrote the slot, so the first game stayed open on the server and its resume card read "Progress is on another device" on the only device the owner uses. The open-games audit (`docs/superpowers/specs/2026-12-17-open-session-device-store-design.md`) found 45 of 319 unfinished sessions displaced this way. D0460's outcome (recovery never abandons; setup asks) is unchanged; this record changes what "this device holds the session" means in it.

## Decision Drivers
* Every game started on this device stays resumable here.
* Engines and play pages keep reading `$store.game.turns` and friends (407 uses in 80 files).
* No server, API or schema change.

## Considered Options
* A map of records keyed by session id plus a current id, with the old field names as get/set pairs over the current record.
* A separate persisted store per game type.
* Keep the single slot and abandon the displaced session on start.

## Decision Outcome
Chosen option: "A map of records keyed by session id plus a current id", because it mirrors the server's one-open-session-per-game-type rule exactly and leaves every consumer of the old fields unchanged. Owner decision 1 of the spec, answered 2026-12-17: "One record per open game".

### Consequences
* Good, because switching games no longer orphans an open session on this device.
* Good, because reconciliation selects the record for the page's game type, so a reload of one game's play page resumes that game whichever was current.
* Bad, because a field write with no current record is silently dropped; callers must select or start a session first.
* Neutral, because a successful active-sessions load drops records the server no longer lists, judged only on records held when the fetch began.
* Neutral, because store version 4 migrates the v3 slot into the first record instead of discarding it.

### Confidence
High — the store, reconciliation, resume deck and sync are covered by unit tests and one test under real Alpine with `$persist`.

### Revisit When
The server allows more than one open session per game type, or mid-game turns are uploaded before completion.

### Confirmation
`app/tests/stores/game.store.test.ts` ("one record per open session", "D91 store version"), `app/tests/stores/game.store.alpine.test.ts`, `app/tests/lib/game/session-recovery.test.ts`, `app/tests/lib/game/resume-deck.data.test.ts`, `app/tests/lib/client/alpine/register-stores.test.ts` ("device-record sync").

## Pros and Cons of the Options
### Records map with a current id
* Good, because it matches the server's rule and keeps every field name.
* Bad, because the façade hides which record a write lands on.
### A store per game type
* Good, because each game's state is isolated.
* Bad, because every consumer would need to know its game type's store.
### Abandon the displaced session on start
* Good, because it needs no store change.
* Bad, because starting a game would silently end another the owner may want to finish (contradicts D0460).

## Evidence / More Information
Spec: `docs/superpowers/specs/2026-12-17-open-session-device-store-design.md` (Target design, Device store; Phases, S1). Plan: `docs/superpowers/plans/2026-12-17-open-session-s1-device-store.md`. Decided: 2026-12-17.
