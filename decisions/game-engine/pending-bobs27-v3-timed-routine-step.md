---
id: pending
status: accepted
date: 2026-12-24
origin: contemporaneous
original-date:
tags: [game-engine, engine, ruleset, training]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# A Bob's 27 routine step is one Easy run against the clock, and a 501 step is Speed 501

## Context and Problem Statement
The Thirty-Minute Session has a 10-minute Bob's 27 step and a 5-minute 501 step. A routine step ends on its game's own clock (`docs/architecture/09-Training/01-Routines.md` §11). Bob's 27 had no clock, and a 501 leg ends on a checkout. How does each step fill and end its minutes?

## Decision Drivers
* A step must end when its minutes are up.
* A step must not end in the first minute because the player drops to 0.
* Stored Bob's 27 sessions must resume and replay unchanged.

## Considered Options
* Easy, one run: no knock-out; the step ends after the bull or at the time limit.
* Easy, repeated runs until the time limit.
* Traditional: the step ends when the player is knocked out.

## Decision Outcome
Chosen option: "Easy, one run", because one score per session is easy to compare with the last one, and no player loses the step early.

* `BOBS27_V3` is `BOBS27_V2` plus `duration_type: MINUTES` and `duration_value` (3 to 30). It seats 1 player and has no DartBot. The setup screen does not offer it.
* A visit open at the limit is played out. With no dart thrown at the limit, the first visit is still played.
* The 501 step uses the existing `501_V3` with a time limit (Speed 501), straight in and double out. It needs no new ruleset version.

### Consequences
* Good, because no migration, stage type or dart field is added.
* Bad, because a fast player ends the Bob's 27 step before its 10 minutes.
* Neutral, because `BOBS27_V3` accepts the Traditional mode in its schema; only the seeded template sets Easy.

### Confidence
High — the engine tests cover expiry between visits, in a visit and before the first dart.

### Revisit When
* Players finish the 63 darts well before the limit and ask for a second run.
* Bob's 27 gets a timed option on its setup screen.

### Confirmation
`app/tests/modules/game/bobs27.engine.module.test.ts` and `database/verification/20261224182555_thirty_minute_session_checks.sql`.

## Pros and Cons of the Options
### Easy, one run
* Good, because the result is one score.
* Bad, because the step can end early.

### Easy, repeated runs
* Good, because the minutes are always filled.
* Bad, because the last run is cut off and the result needs a second number.

### Traditional
* Good, because it is the best-known form of the game.
* Bad, because a weak start ends the step after a few visits.

## Evidence / More Information
Decided: 2026-12-24, by the owner on a decision card.

* `docs/superpowers/specs/2026-12-24-thirty-minute-session-design.md`
* `docs/game-rules/rulesets/bobs-27.md`
