---
id: pending
status: accepted
date: 2026-12-23
origin: contemporaneous
original-date:
tags: [game-engine, training, exercise, checkout]
scope: repository
decision-makers: [agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# Finishing Pyramid is a Checkout exercise, CHECKOUT_PYRAMID, that keeps the level on a fail and starts every run at 60

## Context and Problem Statement

Finishing Pyramid (`docs/game-rules/training/exercises/finishing-pyramid.md`) checks out 60, 70, 80 up to 170, one visit per attempt. The rules file left open whether a streak of fails drops the player a level and whether a later run resumes where the last one stopped. It also did not say what happens when the remainder can no longer be finished mid-visit.

## Decision Drivers
* The source says to retry the same level after a fail and names no step back.
* An exercise run is folded from its own facts; it does not read earlier sessions.
* Random Checkout, the other one-visit checkout exercise, fails an attempt once its finish is unreachable, at the owner's request (D0484).

## Considered Options
* Stay on the level, start at 60, fail an unreachable attempt at once.
* The same, but play all three darts of an unreachable attempt.
* Step back a level after a streak of fails.
* Resume a later run at the last level reached.

## Decision Outcome
Chosen option: "Stay on the level, start at 60, fail an unreachable attempt at once", because it is the source's rule, keeps a run readable from its own darts, and matches Random Checkout. The Checkout kernel needs no change: `unreachableFails` judges the visit and the checkouts so far index the next level.

### Consequences
* Good, because the highest level of two runs compares directly.
* Good, because no dart is thrown at a finish that is gone.
* Bad, because a strong player repeats the low levels every run.

### Confidence
High: the owner approved the design and these readings on the approval card on 2026-12-23.

### Revisit When
The owner wants a step back, a resumed run, a different first level, or finish points.

### Confirmation
`app/tests/modules/training/exercises/checkout-pyramid.engine.module.test.ts` (levels, every way to fail, summit, undo, refold), `scripts/check-engine-kernels.sh`.

## Pros and Cons of the Options
### Stay, start at 60, fail at once
* Good, because it follows the source and D0484.
* Bad, because the level never drops for a player who is stuck.

### Play all three darts
* Good, because every visit has three darts unless it busts.
* Bad, because the last darts have nothing to aim for.

### Step back after a streak
* Good, because a stuck player gets easier finishes.
* Bad, because the source has no such rule and the streak length would be invented.

### Resume at the last level
* Good, because practice continues where it stopped.
* Bad, because the start level would depend on another session.

## Evidence / More Information
Decided: 2026-12-23 (agent, on the owner's standing instruction to build the unbuilt exercises and ask only when unclear). Rules: `docs/game-rules/training/exercises/finishing-pyramid.md`. Engine: `app/src/modules/training/exercises/checkout-pyramid.engine.module.ts`. Seed: `database/seeds/0097_checkout_pyramid_exercise_type.sql`.
