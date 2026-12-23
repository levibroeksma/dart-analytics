---
id: pending
status: accepted
date: 2026-12-24
origin: contemporaneous
original-date:
tags: [game-engine, doubles-training, ruleset, statistics]
scope: repository
decision-makers: [agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# DOUBLES_TRAINING_V2 holds Hard and Challenge only, and its 1v1 is a race

## Context and Problem Statement

The Doubles Training rules file defers Hard mode (stay on a double until it is hit) and Challenge mode (a blank visit steps back; a blank visit on D1 is game over). The live V1 config admits only `EASY`, and a live ruleset version is never edited. The rules do not say what "D1" means in the other target orders, or how 1v1 ends.

## Decision Drivers
* A stored V1 session must refold to the same result.
* The default setup must start the same session as before.
* One mode under two ruleset keys would split its statistics.
* Every Hard finisher has 21 hits, so a hit count cannot decide 1v1.

## Considered Options
* V2 accepts Hard and Challenge; Easy stays on V1.
* V2 accepts all three modes, and every new session starts on V2.
* Widen the V1 `mode` enum.

## Decision Outcome
Chosen option: "V2 accepts Hard and Challenge; Easy stays on V1", because it leaves V1 untouched and keeps each mode under one key. The setup picks the key from the mode, as Bob's 27 does (D485).

* "D1" is the first target of the chosen order.
* In 1v1 the first seat to hit the last target wins. A seat that is game over loses at once. There is no equal-turn rule.
* Hard has no visit limit.
* DartBot plays both modes.
* The `training-result` headline counts different targets hit, and V2 sessions group by `mode`. V1 values and group keys do not change.

### Consequences
* Good, because V1 sessions, snapshots and cached statistics stay as they are.
* Good, because Hard and Challenge never share a personal best.
* Bad, because a reader of all Doubles Training sessions has to accept two ruleset keys.
* Bad, because a Hard run has no upper bound on darts; a level 1 DartBot can need more than 500.

### Confidence
Medium: the owner delegated these readings and has not reviewed them yet.

### Revisit When
The owner wants a visit limit in Hard, an equal number of turns in 1v1, or another meaning of "D1".

### Confirmation
`app/tests/modules/game/doubles-training.engine.module.test.ts`, `app/tests/modules/game/doubles-training.golden.test.ts`, `app/tests/modules/stats/sections/training-result.module.test.ts`, `database/verification/0007_capability_seed_checks.sql`.

## Pros and Cons of the Options
### V2 accepts Hard and Challenge; Easy stays on V1
* Good, because the default request does not change.
* Bad, because the setup has to map a mode to a ruleset key.

### V2 accepts all three modes
* Good, because every new session has one key.
* Bad, because Easy history splits over two keys.

### Widen the V1 enum
* Good, because it is the smallest diff.
* Bad, because it changes the schema of a live version.

## Evidence / More Information
Spec: `docs/superpowers/specs/2026-12-24-doubles-training-v2-design.md`.
