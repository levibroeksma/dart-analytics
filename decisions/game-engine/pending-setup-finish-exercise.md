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

# Frustration is its own Checkout exercise, SETUP_FINISH, whose failed setup ends the visit after two darts

## Context and Problem Statement

Frustration (`docs/game-rules/training/exercises/frustration.md`) asks for 80 or more with two darts, then the third at a double, from D1 to D20 and the bullseye. The rules file left open whether the outer bull clears the last target, whether a failed setup may leave a two-dart turn, and whether this type should absorb Bullseye Checkouts, which also judges a setup and a finish dart.

## Decision Drivers
* The source names "the bullseye" as the last target.
* A turn with fewer than three darts is already stored for every checkout.
* Shipped Bullseye Checkouts sessions refold through their own ruleset, which must not change.

## Considered Options
* A new type; bullseye only; a failed setup ends the visit after two darts.
* A new type that throws and ignores dart 3 after a failed setup.
* One setup-then-finish type that also covers Bullseye Checkouts.

## Decision Outcome
Chosen option: "A new type; bullseye only; a failed setup ends the visit after two darts", because it is the rule as written and needs no change to the turn model or to a shipped exercise. It binds to the Checkout kernel with its own judge: the kernel target is an index into the doubles path, and the targets cleared so far give the next one.

### Consequences
* Good, because every stored finish dart followed a setup, so the finish rate reads straight from the darts.
* Good, because no dart is thrown without a purpose.
* Bad, because two exercise types share the shape of a setup and a finish dart.

### Confidence
High: the owner approved the screens and these readings on 2026-12-23.

### Revisit When
The owner wants the outer bull to count, a shorter target list, another threshold, or one shared setup-then-finish type.

### Confirmation
`app/tests/modules/training/exercises/setup-finish.engine.module.test.ts` (threshold, two-dart visits, finish dart, outer bull, intents, undo, refold), `scripts/check-engine-kernels.sh`.

## Pros and Cons of the Options
### New type, two-dart failed setup
* Good, because it follows the rules file.
* Bad, because visits differ in length.

### Throw and ignore dart 3
* Good, because every visit has three darts.
* Bad, because the ignored dart would need an intent or would blur the finish rate.

### One shared type
* Good, because the setup rule would live once.
* Bad, because an exact leave and a threshold, a fixed and a moving target, would all become configuration, and shipped sessions would need a second ruleset.

## Evidence / More Information
Decided: 2026-12-23 (agent, on the owner's standing instruction to build the unbuilt exercises and ask only when unclear); the owner approved the screens and readings the same day. Rules: `docs/game-rules/training/exercises/frustration.md`. Engine: `app/src/modules/training/exercises/setup-finish.engine.module.ts`. Seed: `database/seeds/0098_setup_finish_exercise_type.sql`.
