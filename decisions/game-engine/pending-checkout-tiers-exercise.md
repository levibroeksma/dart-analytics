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

# Hubbe pays 3 points for any dart thrown at a one-dart finish, and stays its own exercise type

## Context and Problem Statement

Hubbe (`docs/game-rules/training/exercises/hubbe.md`) gives one visit to each outshot from 101 to 130 and pays 5, 3, 1 or 0 points by how far the finish got. The source pays 3 for a "correct setup" whose finishing double was missed, without defining it, and darts are thrown at free aim, so no intent is stored. The rules file also left open whether Hubbe should merge with Catch 40.

## Decision Drivers
* The tier must follow from the stored darts alone.
* Every finish that was in reach for a dart should count the same, the bullseye included.
* No dart should be thrown that cannot change the outcome of a visit below 2 left.

## Considered Options
* 3 points when any dart was thrown with a one-dart finish left; a separate type.
* 3 points only when the remaining after dart 2 is a one-dart finish.
* One checkout-sequence type for Catch 40 and Hubbe with configurable scoring.

## Decision Outcome
Chosen option: "3 points when any dart was thrown with a one-dart finish left; a separate type", because it treats a bullseye missed from 50 on dart 2 like any other missed finish. A one-dart finish is an even score up to 40, or 50. One point goes to a visit whose last dart leaves such a finish. An overshoot ends the visit, which then scores its tier. The type is `CHECKOUT_TIERS`, bound to the Checkout kernel with the shared double-out judge; the points are derived per closed visit from its darts.

### Consequences
* Good, because replay, stats and undo derive the same points from the stored darts.
* Good, because the player never has to declare a target.
* Bad, because a dart thrown to change the double (from 40 to 32) counts as a missed finish.

### Confidence
Medium: the tier reading is the agent's; the owner sees it with the screens.

### Revisit When
The owner wants another reading of "correct setup", a wider range, or a merge with Catch 40.

### Confirmation
`app/tests/modules/training/exercises/checkout-tiers.engine.module.test.ts` (every tier, overshoot, intents, undo, refold), `scripts/check-engine-kernels.sh`.

## Pros and Cons of the Options
### Any dart at a one-dart finish, own type
* Good, because it needs one rule for doubles and the bullseye.
* Bad, because a deliberate lay-up from a finish is not told apart from a miss.

### Only the remaining after dart 2
* Good, because it is the rules file's first proposal.
* Bad, because a bullseye missed from 50 on dart 2 can score 0.

### One type with Catch 40
* Good, because there is one ascending checkout type.
* Bad, because darts per outshot, scoring and overshoot rule would all become configuration for two exercises.

## Evidence / More Information
Decided: 2026-12-23 (agent, on the owner's standing instruction to build the unbuilt exercises and ask only when unclear). Rules: `docs/game-rules/training/exercises/hubbe.md`. Engine: `app/src/modules/training/exercises/checkout-tiers.engine.module.ts`. Seed: `database/seeds/0100_checkout_tiers_exercise_type.sql`.
