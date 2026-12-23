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

# A dart may record an intended target number without an intended ring

## Context and Problem Statement
Snooker Darts must store the colour a player calls before a dart, because a missed colour's foul (4 to 7 points) depends on it. Any ring of the called number pots the colour, so the call is a number with no ring. Migration `0007`'s `chk_dart_target_consistency` admitted only both intention columns NULL or a NOT NULL zone, and the API mirrored it, so the call could not be stored. Singles Training has the same blocker.

## Decision Drivers
* Store what happened: the player called a number, not a ring.
* Ring accuracy must stay unchanged.
* No new column or table for one game's fact.

## Considered Options
* Drop `chk_dart_target_consistency` in a new migration.
* Store the call with a placeholder ring.
* Skip Snooker Darts.

## Decision Outcome
Chosen option: "Drop `chk_dart_target_consistency` in a new migration", chosen by the owner on 2026-12-23. A number-only intent is the exact fact, and the same change unblocks Singles Training.

* Migration `0056` drops the check; `chk_intended_target` still bounds the number to 1–25.
* The API's `DartFact` loses the matching refinement; `schema.ts` loses the check.
* The intended-vs-hit views already read only darts with an intended zone, so a number-only intent never enters ring accuracy.

### Consequences
* Good, because a called number is stored as called, with no invented ring.
* Good, because Singles Training could now store its target number too.
* Bad, because a zone with no number is also no longer refused; no engine emits one.

### Confidence
High. The views were read for their zone filter, and the engine contract test still runs every engine's darts through the API schema.

### Revisit When
A game needs a ring-level fact that a number-only intent cannot express.

### Confirmation
`app/tests/pages/api/sessions/constraint-mirror.test.ts`, `database/verification/0056_dart_intent_number_without_zone_checks.sql`.

## Pros and Cons of the Options
### Drop the check
* Good, because the stored aim is the real one.
* Bad, because one database guard is gone.

### Placeholder ring
* Good, because no schema change.
* Bad, because it stores a ring the player never aimed at.

### Skip Snooker Darts
* Good, because nothing changes.
* Bad, because the game stays unbuilt.

## Evidence / More Information
Decided: 2026-12-23

* Rules: `docs/game-rules/rulesets/snooker-darts.md` (Capture, Open questions).
* Code: `database/migrations/0056_dart_intent_number_without_zone.sql`, `app/src/pages/api/sessions/types.ts`.
