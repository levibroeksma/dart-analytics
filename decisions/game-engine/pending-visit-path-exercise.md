---
id: pending
status: accepted
date: 2026-12-23
origin: contemporaneous
original-date:
tags: [game-engine, training, exercise]
scope: repository
decision-makers: [owner, agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# 170 Practice is a hand-written VISIT_PATH exercise that runs until the step's time runs out

## Context and Problem Statement

170 Practice (`docs/game-rules/training/exercises/170-practice.md`) drills the maximum checkout: dart 1 at T20, dart 2 at T20, dart 3 at the bullseye, judged as one visit. No shipped exercise type gives each dart slot its own fixed target, and the rules file left open whether a routine step stops after a block of 10 attempts or keeps going.

## Decision Drivers
* Store what happened: each dart's intended target must be the slot's target, so later stats can derive per-slot rates.
* The 167 and 164 paths are wanted later as configurations of the same type, not as new engines.
* A routine step is time-bound; other exercises close on their timer unless the rules finish them.

## Considered Options
* A hand-written `VISIT_PATH` exercise on the dart-exercise shell, running until the step's time runs out.
* The same engine, stopping after 10 attempts through `ends`.
* Bind it to the Track kernel through `trackExerciseSpec`.

## Decision Outcome
Chosen option: "A hand-written `VISIT_PATH` exercise on the dart-exercise shell, running until the step's time runs out", because the Track kernel advances one target per hit, not one target per dart slot, and the owner chose that attempts continue until the routine step's time runs out.

### Consequences
* Good, because every dart stores its slot's intent (`VISIT_PATH`), so checkouts, 2-of-3, T20 and bullseye rates are derived from facts alone.
* Good, because the 167 path can later be a configuration of the same type.
* Bad, because the engine is one more hand-written fold outside the kernels (`scripts/engine-kernels.txt` row `HAND_WRITTEN`).
* Neutral, because the rules file's block of 10 attempts is not a stop in V1; the readouts still show attempts.

### Confidence
High — the owner decided the time bound; the fold is small and covered by refold tests.

### Revisit When
A second exercise needs per-slot targets inside one visit (then lift the fold into a kernel), or the owner wants the block of 10 as its own stop.

### Confirmation
`app/tests/modules/training/exercises/visit-path.engine.module.test.ts` (path, checkout, all three darts, expiry, refold), `scripts/check-engine-kernels.sh`.

## Pros and Cons of the Options
### Hand-written, time-bound
* Good, because it matches the rules and the owner's answer.
* Bad, because it is not kernel-bound.

### Stop after 10 attempts
* Good, because it matches the source's block.
* Bad, because the owner chose to keep going until time runs out.

### Track kernel
* Good, because it is kernel-bound.
* Bad, because the Track kernel cannot give dart 3 a different target after a missed dart 2.

## Evidence / More Information
Decided: 2026-12-23 (owner, in the project thread: keep starting attempts until the step's time runs out). Rules: `docs/game-rules/training/exercises/170-practice.md`. Engine: `app/src/modules/training/exercises/visit-path.engine.module.ts`. Seed: `database/seeds/0093_visit_path_exercise_type.sql`.
