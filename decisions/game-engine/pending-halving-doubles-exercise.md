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

# Halving Doubles charges a failed double its face value, and an odd half fails the visit at once

## Context and Problem Statement

Halving Doubles (`docs/game-rules/training/exercises/halving-doubles.md`) gives one visit to each even double from D20 to D2 and follows the split when a single halves the remaining. The rules file left open how much a failed double costs, and what happens when halving leaves an odd score, which has no double.

## Decision Drivers
* The source subtracts the double's face value and names 30 as the maximum.
* No dart should be thrown that cannot finish the visit; Random Checkout and Finishing Pyramid already fail such a visit at once.
* A step headline must not reward a run that was cut short.

## Considered Options
* Face-value penalty; an odd half fails the visit at once; doubles hit as the stats headline.
* A flat penalty of 1 point.
* An odd half leaves the remaining unchanged, so the same double is thrown again.

## Decision Outcome
Chosen option: "Face-value penalty; an odd half fails the visit at once; doubles hit as the stats headline", because it is the rule as written and matches how the other checkout exercises end a lost visit. It binds to the Checkout kernel with its own judge: the kernel target is the double's start score and the points live in the seat's `ext`. Points stay the big value in play and in the summary; the stats headline is doubles hit, since points fall with every failed double.

### Consequences
* Good, because every dart carries a real intent, the double in play.
* Good, because a finished run is never outranked by one stopped after a lucky start.
* Bad, because one failed D20 outweighs the best possible 30 points.

### Confidence
High: the owner approved the screens and the face-value penalty on 2026-12-23.

### Revisit When
The owner wants a flat penalty, a configurable list, or another rule for odd halves.

### Confirmation
`app/tests/modules/training/exercises/halving-doubles.engine.module.test.ts` (points by dart, split, odd half, penalty, intents, undo, refold), `scripts/check-engine-kernels.sh`.

## Pros and Cons of the Options
### Face value, odd half fails
* Good, because it follows the rules file and its source.
* Bad, because totals are usually negative.

### Flat penalty
* Good, because totals stay between -10 and 30.
* Bad, because it departs from the source and prices D20 like D2.

### Odd half leaves the remaining unchanged
* Good, because every visit can use three darts.
* Bad, because a second single would no longer halve the score, against the rule the exercise trains.

## Evidence / More Information
Decided: 2026-12-23 (agent, on the owner's standing instruction to build the unbuilt exercises and ask only when unclear); the owner approved the screens and the penalty the same day. Rules: `docs/game-rules/training/exercises/halving-doubles.md`. Engine: `app/src/modules/training/exercises/halving-doubles.engine.module.ts`. Seed: `database/seeds/0099_halving_doubles_exercise_type.sql`.
