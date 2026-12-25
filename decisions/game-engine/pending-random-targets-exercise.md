---
id: pending
status: accepted
date: 2026-12-25
origin: contemporaneous
original-date:
tags: [game-engine, training, exercise]
scope: repository
decision-makers: [owner, agent]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Random Targets counts only the drawn bed and draws from the full board

## Context and Problem Statement

The owner asked for a switching exercise that names three random targets every visit, such as T13, D6, S3 (`docs/game-rules/training/exercises/random-targets.md`). The request left open which beds can come up, whether a number may repeat in a visit, and what a dart in the right number but the wrong bed is worth.

## Decision Drivers
* Every dart should ask for a switch.
* The result should be comparable between runs with different draws.
* A run must replay and undo to the same targets.

## Considered Options
* The full board, exact bed only.
* The full board, with part credit for the right number.
* A setting per routine step for which beds can come up.

## Decision Outcome
Chosen option: "The full board, exact bed only", because it follows the request and one hit rate is easy to read. All 62 beds can come up and the three numbers of a visit differ. A single counts in either single ring. The right number is shown apart in the summary and never scores. The targets are drawn from a `drawSeed` in the configuration, keyed by the visit alone, as Random Checkout does (D424). The Track target union gains a `SINGLE` kind, since `NUMBER` takes any bed.

### Consequences
* Good, because the exercise needs no settings.
* Good, because its darts at doubles carry a stored aim like the other doubles exercises.
* Bad, because two thirds of the beds are doubles and trebles, so beginners see a low hit rate.
* Bad, because the bed pool and its order are frozen for V1: a change is a new ruleset version.

### Confidence
High: the owner approved the design and this rule on the design card (2026-12-25).

### Revisit When
The owner wants to leave beds out, or to score the right number.

### Confirmation
`app/tests/modules/training/exercises/random-targets.engine.module.test.ts` (draw, every bed's hit rule, stored intent, undo, refold), `database/verification/0047_exercise_type_seed_checks.sql`.

## Pros and Cons of the Options
### The full board, exact bed only
* Good, because a hit means the target was hit.
* Bad, because a near miss earns nothing during play.

### Part credit for the right number
* Good, because it rewards a near miss.
* Bad, because it needs points beside the hit rate.

### A bed setting per step
* Good, because the difficulty can be set.
* Bad, because runs with different beds are not comparable.

## Evidence / More Information
Decided: 2026-12-25 (owner, on the design approval card). Rules: `docs/game-rules/training/exercises/random-targets.md`. Engine: `app/src/modules/training/exercises/random-targets.engine.module.ts`. Seed: `database/seeds/20261225231354_random_targets_exercise_type.sql`.
