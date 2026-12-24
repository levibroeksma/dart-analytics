---
id: pending
status: accepted
date: 2026-12-24
origin: contemporaneous
original-date:
tags: [game-engine, training, ruleset, checkout]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# "No bull finish" is an optional setting on Catch 40 and Frustration

## Context and Problem Statement

Alex Roy's Finishing Routine plays outshots 80 to 100 without a finish on the bullseye, and Frustration on D1 to D20 without the bullseye as last target. `CHECKOUT_SEQUENCE_V1` had a locked configuration and `SETUP_FINISH_V1` an empty one.

## Decision Drivers
* Stored sessions must keep their meaning.
* The rule of a visit is the same apart from one target.

## Considered Options
* An optional key `bullFinish: false` on the existing versions.
* A new ruleset version for each exercise.
* Use both exercises as written.

## Decision Outcome
Chosen option: "An optional key `bullFinish: false` on the existing versions", because an absent key parses and plays exactly as before, as Doubles Lock did for its path settings.

* Catch 40: reaching 0 on the bullseye is a bust. `firstOutshot` also accepts 80.
* Frustration: the path is D1 to D20, so the run ends on D20 and the summary counts out of 20.
* The key accepts only `false`; "allowed" is its absence, so there is one way to write each configuration.

### Consequences
* Good, because no stored snapshot or existing template changes.
* Good, because statistics readers of both types need no new key.
* Bad, because sessions with and without the bull share one ruleset key, so a comparison has to read the configuration.

### Confidence
High: the owner approved the rule and the drawn screens.

### Revisit When
A statistic compares runs of these exercises across templates.

### Confirmation
`app/tests/modules/training/exercises/checkout-sequence.engine.module.test.ts`, `app/tests/modules/training/exercises/setup-finish.engine.module.test.ts`, `app/tests/lib/training/exercises/rulesets/types.test.ts`.

## Pros and Cons of the Options
### An optional key
* Good, because it is the smallest change.
* Bad, because the version key alone does not tell the rule.

### A new ruleset version for each
* Good, because the key tells the rule.
* Bad, because it adds two versions for one missing target.

### Use both exercises as written
* Good, because nothing changes.
* Bad, because it is not the routine of the source.

## Evidence / More Information
Spec: `docs/superpowers/specs/2026-12-24-alex-roy-finishing-routine-design.md`. Precedent: `database/seeds/0059_doubles_lock_variants.sql`.
