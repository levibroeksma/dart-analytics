---
id: pending
status: accepted
date: 2026-12-17
origin: contemporaneous
original-date:
tags: [frontend, alpine, sessions]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Abandon open sessions with no dart thrown on this device

## Context and Problem Statement
Sessions are created when the player presses Start, and turns upload only at completion. The open-games audit (`docs/superpowers/specs/2026-12-17-open-session-device-store-design.md`) found 216 of 319 unfinished sessions with no darts: games started and left before the first throw, each staying open as a resume card. D0460 lets only the player end a session; this record narrows that rule to sessions with turns. D0460's chosen option is unchanged.

## Decision Drivers
* Resume cards show only games worth resuming.
* A game with any dart thrown is never ended without the player.
* No server, API or schema change.

## Considered Options
* Auto-clean: abandon a session whose device record has no turns, at setup of the same game and on load after 12 hours.
* Late start: create the server session at the first turn upload.
* Keep D0460 unchanged and let the player abandon empty games.

## Decision Outcome
Chosen option: "Auto-clean", because it removes the empty cards with a client-only change. Owner decision 2 of the spec, answered 2026-12-17: "Auto-clean empty games".

Empty means this device holds the record and it has no turns. Setup of the same game abandons it without the modal; the active-sessions load abandons those strictly older than 12 hours from `startedAt`. Routine steps and sessions without a record here are never touched. A failed abandon leaves session and record in place.

### Consequences
* Good, because starting a game no longer asks about an empty one of the same type.
* Good, because stale empty cards disappear on the next load after 12 hours.
* Bad, because an empty game open on two devices can be abandoned by the one that holds an empty record.
* Neutral, because an abandoned empty session stays in the database as `ABANDONED`.

### Confidence
High — the rule, setup and load paths are unit tested, including the failure paths and the 12-hour edge.

### Revisit When
Turns upload mid-game, or the server creates sessions lazily at the first turn.

### Confirmation
`app/tests/lib/game/empty-sessions.test.ts`, `app/tests/lib/game/setup-session.test.ts` ("no dart thrown here"), `app/tests/stores/active-sessions.store.test.ts` ("empty-session clean-up"), `app/tests/lib/client/alpine/register-stores.test.ts`.

## Pros and Cons of the Options
### Auto-clean
* Good, because it needs no server change.
* Bad, because emptiness is only known on the device that started the game.
### Late start
* Good, because empty sessions never exist.
* Bad, because the play page would run without a session id until the first upload.
### Keep D0460 unchanged
* Good, because nothing is ever ended without the player.
* Bad, because empty cards keep piling up.

## Evidence / More Information
Spec: `docs/superpowers/specs/2026-12-17-open-session-device-store-design.md` (Empty sessions; Phases, S3). Plan: `docs/superpowers/plans/2026-12-17-open-session-s3-empty-sessions.md`. Narrows D0460 to sessions with turns. Decided: 2026-12-17.
