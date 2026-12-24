---
id: pending
status: accepted
date: 2026-12-24
origin: contemporaneous
original-date:
tags: [game-engine, doubles-training, ruleset, training]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# DOUBLES_TRAINING_V3 is the timed version, and a finished run starts again

## Context and Problem Statement

Alex Roy's Finishing Routine opens with ten minutes of doubles. A game can be a routine step only when its ruleset version has a clock. `DOUBLES_TRAINING_V1` and `V2` have none, and a live ruleset version is never edited.

## Decision Drivers
* A step must last as long as the routine says.
* Stored V1 and V2 sessions must refold to the same result.
* A 10-minute and a 30-minute session are not comparable by hits.

## Considered Options
* V3 is timed only; untimed play stays on V1 and V2.
* V3 has an optional duration and replaces V1 and V2 for new sessions.
* The routine step ends when the first run is complete.

## Decision Outcome
Chosen option: "V3 is timed only; untimed play stays on V1 and V2", because untimed setups keep sending the request they send today.

* Easy and Hard only. A game over in Challenge would end the run before the clock.
* One player, enforced by the seat cap. A second player makes the session untimed.
* 3 to 30 minutes, as the other timed games.
* A complete run starts the next one at the first target of the same order. The result shows the runs completed and the best run: the fewest darts in Hard, the most hits in Easy.
* When the time is up, an open visit is played out.
* The `training-result` headline counts every hit, and V3 sessions group by `mode` and `duration_value`.

### Consequences
* Good, because V1 and V2 sessions and cached statistics stay as they are.
* Good, because the step always fills its minutes.
* Bad, because one game now has three live ruleset keys that readers must accept.
* Bad, because there is no timed 1v1.

### Confidence
High: the owner approved the drawn screens and the restart rule.

### Revisit When
The owner wants a timed Challenge or a timed 1v1.

### Confirmation
`app/tests/modules/game/doubles-training-timed.engine.module.test.ts`, `app/tests/services/routines/alex-roy-routine-seed.test.ts`, `app/tests/modules/stats/sections/training-result.module.test.ts`.

## Pros and Cons of the Options
### V3 is timed only
* Good, because the default request does not change.
* Bad, because the setup maps mode and duration to a key.

### V3 has an optional duration
* Good, because new sessions share one key.
* Bad, because the history of Easy and Hard splits over two keys.

### The step ends at the first complete run
* Good, because the engine needs no restart.
* Bad, because a strong player leaves the routine short.

## Evidence / More Information
Spec: `docs/superpowers/specs/2026-12-24-alex-roy-finishing-routine-design.md`.
