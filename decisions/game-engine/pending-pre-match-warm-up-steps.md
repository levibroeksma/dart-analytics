---
id: pending
status: accepted
date: 2026-12-24
origin: contemporaneous
original-date:
tags: [game-engine, training, routine, exercise]
scope: repository
decision-makers: [owner, agent]
consulted: []
informed: []
supersedes:
superseded-by:
---

# The Pre-Match Warm-Up runs an unrecorded step and two new exercise types

## Context and Problem Statement

The Pre-Match Warm-Up (`docs/game-rules/training/routines/pre-match-warm-up.md`) throws at the 20, then at the cricket numbers in order, then at one outshot until it is checked out. No exercise type did the last two, the source gave the last step no duration, and it asks the player not to mind where the first darts land.

## Decision Drivers
* Warm-up darts should not lower a player's scoring statistics.
* Each step should follow the source, not the nearest existing exercise.
* A system routine needs a fixed duration per step.

## Considered Options
* An unrecorded warm-up on the 20, then two new types, Cricket Numbers and Double Down.
* A recorded Score Training step on the 20, then the same two types.
* Existing exercises only: Score Training, solo Cricket and Random Checkout.

## Decision Outcome
Chosen option: "An unrecorded warm-up on the 20, then two new types, Cricket Numbers and Double Down", because step 1 is about the throw and not the result, and neither solo Cricket (any order) nor Random Checkout (a new score after every attempt) plays steps 2 and 3. Step 1 is a `WARM_UP` template with one section. Cricket Numbers closes a number with three marks and moves on inside the visit. Double Down draws from 41 to 80, accepts any double, and keeps the outshot after a failed try. The steps last 10, 5 and 5 minutes.

### Consequences
* Good, because the warm-up never touches scoring statistics.
* Good, because both types are open to the routine builder.
* Bad, because step 1 leaves no result to look back on.

### Confidence
High: the owner approved the design and chose the unrecorded step on the design card (2026-12-24).

### Revisit When
The owner wants the twenties measured, or the step durations changed.

### Confirmation
`app/tests/modules/training/exercises/cricket-numbers.engine.module.test.ts`, `app/tests/modules/training/exercises/double-down.engine.module.test.ts`, `database/verification/20261224183849_pre_match_warm_up_checks.sql`.

## Pros and Cons of the Options
### Unrecorded step and two new types
* Good, because it follows the source.
* Bad, because it adds two exercise types.

### Recorded Score Training step
* Good, because the summary has a number for every step.
* Bad, because loose first darts lower the player's averages.

### Existing exercises only
* Good, because nothing new is built.
* Bad, because two of the three steps would not be the source's drill.

## Evidence / More Information
Decided: 2026-12-24 (owner, on the design approval card). Rules: `docs/game-rules/training/routines/pre-match-warm-up.md`, `docs/game-rules/training/exercises/cricket-numbers.md`, `docs/game-rules/training/exercises/double-down.md`. Source: https://www.shotdarts.com/blog/darts-warm-up-routine. Seeds: `database/seeds/20261224183847_cricket_numbers_exercise_type.sql`, `database/seeds/20261224183848_double_down_exercise_type.sql`, `database/seeds/20261224183849_pre_match_warm_up_routine.sql`.
