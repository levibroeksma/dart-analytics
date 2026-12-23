---
id: pending
status: accepted
date: 2026-12-23
origin: contemporaneous
original-date:
tags: [database, contract, game-engine]
scope: repository
decision-makers: [owner]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# A dart's chosen board numbers live in a `dart_picks` table, one row per pick

## Context and Problem Statement

In Neighbours a Double on an open number lets the player mark one neighbour, and the bulls let the player mark one or two numbers of their choice. The board cannot tell which: the intended and hit columns of `darts` describe where the dart was aimed and landed, not what the player chose afterwards. Without the choice the card cannot be refolded.

## Decision Drivers

- Store what happened; derive what it means.
- No EAV or JSON payload for gameplay.
- Applied migrations are closed to edits.

## Considered Options

- A new `dart_picks` table: one row per picked number, `pick_number` 1–2, `target_number` 1–20.
- Two nullable pick columns on `darts`.
- A per-turn JSON payload.

## Decision Outcome

Chosen option: "A new `dart_picks` table", the owner's choice on 2026-12-23.

- Migration `0058` adds `dart_picks` (FK to `darts` with cascade, unique `(dart_id, pick_number)`, checks on both numbers) and widens `v_game_replay` with `picked_numbers`, the picks in order as an array.
- The batch API takes optional `picks` (one or two numbers 1–20) on each dart; the service numbers them and gives each row a UUIDv7. Every other game sends none and writes no rows.

### Consequences

- Good, because `darts` stays dense and the picks are typed facts.
- Good, because another game that chooses board numbers reuses the table.
- Bad, because the replay view runs one more subquery per dart.

### Confidence

High. The service, repository, replay and API schema tests cover the round trip; the verification checks cover the constraints and the view column.

### Revisit When

A game needs more than two picks per dart, or a pick that is not a board number.

### Confirmation

`database/verification/0058_dart_picks_checks.sql`, `app/tests/repositories/session.repository.batch.test.ts`, `app/tests/modules/stats/replay.module.test.ts`.

## Pros and Cons of the Options

### Picks table

- Good, because it is relational and dense.
- Bad, because a write may touch one more table.

### Columns on darts

- Good, because no join.
- Bad, because two sparse columns that only one game fills.

### JSON payload

- Good, because any game fits.
- Bad, because it is a generic store the database rules forbid for gameplay.

## Evidence / More Information

Decided: 2026-12-23

- Rules: `docs/game-rules/rulesets/neighbours.md` (Capture).
- Code: `database/migrations/0058_dart_picks.sql`, `app/src/services/session.service.ts`, `app/src/repositories/session.repository.ts`.
