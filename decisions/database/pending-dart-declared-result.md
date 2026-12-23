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

# A dart may store a result another seat declares for it, through a seeded lookup

## Context and Problem Statement

In Battleship Darts the defender keeps the fleet on paper and calls each dart a miss, a hit or a hit and sunk, naming the ship. The board cannot tell the result, so nothing in `darts` can store it: the intended and hit columns describe the board, not a hidden fleet. Without the call no sink, hit or winner can be derived.

## Decision Drivers

- Store what happened; derive what it means.
- Lookups are SMALLINT and seeded; no free text or EAV for gameplay.
- Applied migrations are closed to edits.

## Considered Options

- A new nullable `darts.declared_result_id` referencing a seeded `dart_declarations` lookup.
- A per-turn JSON payload for game-specific facts.
- A Battleship-only side table keyed by dart.

## Decision Outcome

Chosen option: "A new nullable `darts.declared_result_id` referencing a seeded `dart_declarations` lookup", the owner's choice on 2026-12-23.

- Migration `0057` adds the lookup, the column and `fk_darts_declared_result`, and widens `v_game_replay` with `declared_result_key`.
- `seeds/0090_dart_declarations.sql` seeds `MISS` and `HIT_`/`SUNK_` per ship type.
- The batch API takes an optional `declaredResultKey` on each dart, resolved to its id; an unknown key fails validation. Every other game sends none and stores NULL.

### Consequences

- Good, because the call is a typed fact and a replay refolds it.
- Good, because another game with a declared result adds lookup rows, not columns.
- Bad, because `darts` gains a column most rows leave NULL.

### Confidence

High. The service, repository, replay and API schema tests cover the key round trip and the refusal of an unknown key.

### Revisit When

A declared result needs more than a closed set of keys.

### Confirmation

`database/verification/0057_dart_declared_results_checks.sql`, `app/tests/services/session.service.test.ts`, `app/tests/modules/stats/replay.module.test.ts`.

## Pros and Cons of the Options

### Lookup column on darts

- Good, because it is relational and typed.
- Bad, because the column is sparse.

### JSON payload per turn

- Good, because any game fits.
- Bad, because it is a generic store the database rules forbid for gameplay.

### Side table

- Good, because `darts` is untouched.
- Bad, because every replay read needs one more join for one game.

## Evidence / More Information

Decided: 2026-12-23

- Rules: `docs/game-rules/rulesets/battleship-darts.md` (Capture).
- Code: `database/migrations/0057_dart_declared_results.sql`, `database/seeds/0090_dart_declarations.sql`, `app/src/services/session.service.ts`.
