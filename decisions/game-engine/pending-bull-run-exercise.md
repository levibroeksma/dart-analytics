---
id: pending
status: accepted
date: 2026-12-23
origin: contemporaneous
original-date:
tags: [game-engine, training, exercise]
scope: repository
decision-makers: [agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# Bullseye 500 is its own Track exercise, BULL_RUN, and a total past 500 finishes it

## Context and Problem Statement

Bullseye 500 (`docs/game-rules/training/exercises/bullseye-500.md`) builds 500 on the bull in one unbroken run, 25 for the outer bull and 50 for the bullseye, and any miss sends the total back to 0. The rules file left open whether 475 plus a bullseye counts, and whether the exercise should be a Target Scoring configuration. It also named the Visit points kernel, which judges closed visits, while here a miss acts on a single dart.

## Decision Drivers
* The source says to score 500 points without missing and asks for no exact finish.
* The reset and the finish both happen on a dart, not at the end of a visit.
* The step headline must mean something for the many runs that never reach 500.

## Considered Options
* Its own type `BULL_RUN` on the Track kernel; reaching or passing 500 finishes.
* The same, but only exactly 500 finishes.
* A Target Scoring configuration with board scores and a goal.
* The Visit points kernel.

## Decision Outcome
Chosen option: "Its own type `BULL_RUN` on the Track kernel; reaching or passing 500 finishes", because a bullseye at 475 is a hit, and the source penalises misses only. The Track kernel judges every dart: one bull target, `anyRingEitherBull`, `boardScorePoints`, and a per-dart policy that builds or clears the seat's score. The headline is `bestTotal`, which every run has.

### Consequences
* Good, because no kernel change is needed; `trackExerciseSpec` only learns to close the visit on the dart that ends a run.
* Neutral, because a finished run's best total is 500 or 525, depending on the last dart.
* Bad, because Target Scoring on the bull and this exercise sit close together in the catalog.

### Confidence
Medium: the owner had not answered the overshoot question when this was built; it is stated on the design approval card.

### Revisit When
The owner wants an exact finish, a configurable goal, or the head-to-head variant.

### Confirmation
`app/tests/modules/training/exercises/bull-run.engine.module.test.ts` (scores, reset, finish on 500 and on 525, visit closed mid-way, undo, refold), `scripts/check-engine-kernels.sh`.

## Pros and Cons of the Options
### Own type, reach or pass
* Good, because every bull counts.
* Bad, because two finishing totals exist.

### Exactly 500
* Good, because the finish is one number.
* Bad, because it adds a rule the source does not have.

### Target Scoring configuration
* Good, because there is no new type.
* Bad, because Target Scoring counts exercise points (1 and 3) and has no goal.

### Visit points kernel
* Good, because the rules file named it.
* Bad, because it scores closed visits and cannot reset or finish on a dart.

## Evidence / More Information
Decided: 2026-12-23 (agent, on the owner's standing instruction to build the unbuilt exercises and ask only when unclear). Rules: `docs/game-rules/training/exercises/bullseye-500.md`. Engine: `app/src/modules/training/exercises/bull-run.engine.module.ts`. Seed: `database/seeds/0096_bull_run_exercise_type.sql`.
