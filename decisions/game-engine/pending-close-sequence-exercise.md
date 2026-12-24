---
id: pending
status: accepted
date: 2026-12-24
origin: contemporaneous
original-date:
tags: [game-engine, training, exercise, track]
scope: repository
decision-makers: [owner, agent]
consulted: []
informed: []
supersedes:
superseded-by:
---

# A Mikko's Megatrain visit is three darts at one target

## Context and Problem Statement

Mikko's Megatrain (`docs/game-rules/training/exercises/mikkos-megatrain.md`) closes twenty targets with two hits in a visit each. The published rules do not say where the dart left over after a close goes, nor what a run cut by a routine step's timer is worth.

## Decision Drivers
* The rules should match a published figure that can be checked.
* The number of darts used is the result, so it must equal the darts thrown.
* Runs of different length must not share one record.

## Considered Options
* Every visit is three darts at one target, also after it closed.
* A dart left over goes at the next target.
* Closing a target ends the visit.

## Decision Outcome
Chosen option: "Every visit is three darts at one target, also after it closed", because the source calls 60 darts a perfect run and twenty targets give 60 only at three darts each; the other two options allow 40. The same holds after a burn dart closes a target on the visit's first dart. A run cut by the timer keeps its darts and closed targets, but only a finished run supplies the headline, the fewest darts. The exercise type is `CLOSE_SEQUENCE`, named for the rule.

### Consequences
* Good, because a turn has one target, so stats, replay and the visit strip need no per-dart target.
* Good, because the fewest-darts headline compares complete runs only.
* Bad, because the darts after a burn-dart close count without being able to help.

### Confidence
High: the 60-dart figure supports it, and the owner approved the reading with the screens on 2026-12-24.

### Revisit When
The owner prefers the leftover dart at the next target, or wants the short train or an untimed run.

### Confirmation
`app/tests/modules/training/exercises/close-sequence.engine.module.test.ts` (closing, burn dart, perfect run of 60, expiry, undo, refold), `scripts/check-engine-kernels.sh`.

## Pros and Cons of the Options
### Three darts at one target
* Good, because it is the only reading that gives the published 60.
* Bad, because a leftover dart is practice only.

### Leftover dart at the next target
* Good, because no dart is wasted.
* Bad, because a visit then has two targets and a perfect run is 40 darts.

### Closing ends the visit
* Good, because every dart counts.
* Bad, because a perfect run is 40 darts and visits differ in length.

## Evidence / More Information
Decided: 2026-12-24 (agent, on the owner's standing instruction to build the unbuilt exercises and ask only when unclear; approved by the owner the same day). Rules: `docs/game-rules/training/exercises/mikkos-megatrain.md`. Sources: https://dolfdarts.com/games/mikkos-megatrain, https://dartsworld.com/2022/07/mikkos-megatrain/. Engine: `app/src/modules/training/exercises/close-sequence.engine.module.ts`. Seed: `database/seeds/0102_close_sequence_exercise_type.sql`.
