---
id: pending
status: accepted
date: 2026-12-24
origin: contemporaneous
original-date:
tags: [game-engine, training, exercise, checkout]
scope: repository
decision-makers: [owner, agent]
consulted: []
informed: []
supersedes:
superseded-by:
---

# A Nine Dart Century attempt ends on the dart that passes 100

## Context and Problem Statement

Nine Dart Century (`docs/game-rules/training/exercises/nine-dart-century.md`) is exactly 100 in nine darts, repeated until the time runs out. The published rules do not say whether the rest of a visit is thrown after the total passes 100, and the rules file proposed the Visit points kernel, which has no attempts of several visits.

## Decision Drivers
* A dart that cannot change the result should not be asked for.
* The other checkout exercises already end a visit on an overshoot.
* An attempt spans up to three visits and has a budget.

## Considered Options
* The attempt ends on the dart that passes 100.
* The visit is thrown out to three darts, then the attempt fails.

## Decision Outcome
Chosen option: "The attempt ends on the dart that passes 100", because the attempt has failed and Hubbe and Finishing Pyramid already end a visit on an overshoot. The next dart opens a new attempt at 0. The engine binds to the Checkout kernel, counting 100 down with its own judge, because that kernel already has a visit budget per attempt; no double is needed. The exercise type is `EXACT_TOTAL`, named for the rule. Its headline is the number of successes, and darts per success averages the darts of the successful attempts only.

### Consequences
* Good, because more of the step's time goes to live attempts.
* Good, because the kernel gains no new rule; `checkoutRunExercise` only lets the rules set the visits per attempt.
* Bad, because a run of failed attempts holds visits of one or two darts.

### Confidence
High: the source leaves the point open, and the owner approved this reading on the design approval card (2026-12-24).

### Revisit When
The owner prefers full visits, or the 50, 75, 150 or six-dart variants are built.

### Confirmation
`app/tests/modules/training/exercises/exact-total.engine.module.test.ts` (success in 2 to 9 darts, over, under, expiry, undo, refold), `scripts/check-engine-kernels.sh`.

## Pros and Cons of the Options
### End on the dart that passes 100
* Good, because it matches the other checkout exercises.
* Bad, because the player collects the darts early.

### Throw the visit out
* Good, because every visit is three darts.
* Bad, because the leftover darts have no meaning in the result.

## Evidence / More Information
Decided: 2026-12-24 (agent, on the owner's standing instruction to build the unbuilt exercises and ask only when unclear). Rules: `docs/game-rules/training/exercises/nine-dart-century.md`. Source: https://dolfdarts.com/games/nine-dart-century. Engine: `app/src/modules/training/exercises/exact-total.engine.module.ts`. Seed: `database/seeds/0103_exact_total_exercise_type.sql`.
