---
id: pending
status: accepted
date: 2026-12-28
origin: contemporaneous
original-date:
tags: [game-engine, training, exercise]
scope: repository
decision-makers: [owner, agent]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Random Targets draws trebles from T7 up, as configuration of V1

## Context and Problem Statement

Random Targets draws from all 62 beds (D0669). The owner asked to leave out T1 to T6: they score 18 or less, and a single that is easier to hit scores the same, so practising them has no use. D0669 froze the pool of `RANDOM_TARGETS_V1`, because a stored draw seed must replay to the same targets.

## Decision Drivers
* Stored runs must replay to the targets they were played with.
* Existing routines should pick the rule up without an edit.
* The smallest change that keeps both.

## Considered Options
* An optional `lowestTreble` in the V1 configuration, set to 7 on the system template.
* A `RANDOM_TARGETS_V2` ruleset with a fixed pool of 56 beds.
* Changing the V1 pool in place.

## Decision Outcome
Chosen option: "An optional `lowestTreble` in the V1 configuration, set to 7 on the system template", because the run's configuration snapshot then says which beds were in play. A run without the key draws from the frozen 62-bed pool as before. Doubles Lock's variants are configuration of its V1 in the same way. The rest of D0669 stands: exact bed only, three different numbers per visit.

### Consequences
* Good, because every routine step on the template follows the new rule, and old runs replay unchanged.
* Good, because the adapter, the captions and the statistics need no version switch.
* Bad, because the hit rate of runs before and after this change is not strictly comparable, and the step's trend restarts, since its fingerprint covers the configuration.
* Neutral, because D0669's note that a pool change needs a new ruleset version now holds only for a change that the configuration does not record.

### Confidence
High: the owner stated the rule (2026-12-28), and the replay of V1 seeds is pinned by a test.

### Revisit When
The owner wants to leave out other beds, or to choose the lowest treble per step.

### Confirmation
`app/tests/modules/training/exercises/random-targets.engine.module.test.ts` (the 62-bed snapshot, and no T1 to T6 at `lowestTreble` 7), `database/verification/0047_exercise_type_seed_checks.sql` (the template's configuration).

## Pros and Cons of the Options
### Optional `lowestTreble` in V1
* Good, because the snapshot records the rule.
* Bad, because one ruleset version now covers two pools.

### `RANDOM_TARGETS_V2`
* Good, because the version alone names the pool.
* Bad, because the adapter opens one ruleset per exercise type and the visit captions see only the configuration, so both would need a version switch.

### Changing the V1 pool in place
* Good, because it is one line.
* Bad, because stored runs would replay to other targets.

## Evidence / More Information
Decided: 2026-12-28 (owner, in the request). Rules: `docs/game-rules/training/exercises/random-targets.md`. Engine: `app/src/modules/training/exercises/random-targets.engine.module.ts`.
