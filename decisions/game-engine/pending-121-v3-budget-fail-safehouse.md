---
id: pending
status: accepted
date: 2026-12-24
origin: contemporaneous
original-date:
tags: [game-engine, engine, ruleset, scoring]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# 121 V3 adds a dart budget, a fail rule and a safehouse as a new ruleset version

## Context and Problem Statement
`121_V1` and `121_V2` fix the dart budget at 9 and keep the target after a failed attempt. Players want a smaller budget, a target that drops, and a floor under that drop. Stored sessions must keep their meaning, so the live schemas cannot change.

## Decision Drivers
* An unchanged setup must play as it did before.
* V1 and V2 sessions must replay and resume unchanged.
* Quick score stores no dart count, so every rule must be derivable from visits.

## Considered Options
* One `121_V3` with every option, on the existing engine class.
* A V3 for solo and a separate version for 1v1.
* A new engine class for V3.

## Decision Outcome
Chosen option: "One `121_V3` with every option, on the existing engine class", because one key serves solo and 1v1 and the Checkout kernel already takes the visit budget and the ladder as parameters.

* The config is `{ duration_type, duration_value?, dart_budget, fail_rule, safehouse }`.
* A safehouse is set by a checkout in the attempt's first visit. The floor is the target that was checked out, and it only rises.
* Hard fail lowers the target by 1, never below the floor. Extreme fail returns to the floor, which is 121 without a safehouse.
* V3 seats 1 or 2 players and admits a DartBot. Setup starts every new session on V3.
* The 121 routine step stays on `121_V2`.

### Consequences
* Good, because V1 and V2 keep their schema and their results.
* Bad, because the server accepts a 2-seat Rounds or Timed request: the seat check does not see the config, so only the setup form prevents it.
* Neutral, because `OneTwentyOneSeatState` gains `floorTarget` and `highestTarget`, both folded and never stored.

### Confidence
High — the kernel needed no new setting.

### Revisit When
* 1v1 needs a Rounds or Timed mode.
* A stored dart count makes "3 darts" stricter than "the first visit".

### Confirmation
`app/tests/modules/game/one-twenty-one.engine.module.test.ts` folds 1 log under V2 and a default V3 and compares the states.

## Pros and Cons of the Options
### One `121_V3` with every option
* Good, because one key serves solo and 1v1.
* Bad, because the seat check cannot limit a 2-seat session to Target.

### A V3 for solo and a separate version for 1v1
* Good, because the seat check can limit each version.
* Bad, because every registry row doubles and the same rules get 2 keys.

### A new engine class for V3
* Good, because the V1 and V2 code stays untouched.
* Bad, because it copies the fold that V1, V2 and V3 share.

## Evidence / More Information
* `docs/superpowers/specs/2026-12-24-121-v3-design.md`
* `docs/game-rules/rulesets/121.md`
