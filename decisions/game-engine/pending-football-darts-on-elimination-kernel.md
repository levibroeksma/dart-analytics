---
id: pending
status: accepted
date: 2026-12-12
origin: contemporaneous
original-date:
tags: [game-engine, engine, elimination, visit]
scope: repository
decision-makers: [agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# Football Darts rides the Elimination kernel, with possession held in the seat's ext for one visit

## Context and Problem Statement
Football Darts (`docs/game-rules/rulesets/football-darts.md`) is a 1v1 race to 10 goals. A bull gains possession, every double after it in the same visit scores one goal, and possession ends with the visit. The rules doc named the VISIT_POINTS kernel and a `LEG` stage. A goal depends on the order of darts inside a visit, not on its total, which VISIT_POINTS folds.

## Decision Drivers
* A goal needs per-dart state (possession) that resets when the visit closes.
* The tenth goal ends the game on that dart.
* The dart engine shell opens one stage per game.

## Considered Options
* VISIT_POINTS with a `visitPoints(darts)` that walks the visit's darts.
* The Elimination kernel as a race: fixed lives, goals and possession in seat `ext`, `onVisitClose` dropping possession, `decidedWinner` on 10 goals.

## Decision Outcome
Chosen option: "the Elimination kernel as a race", as Castle and Hare and Hounds, because `onDart` already sees each dart with the thrower's running state and `decidedWinner` ends the game mid-visit. `footballDart(possession, dart)` is the one rule (either bull wins the ball, a double with the ball is a goal) and is shared with the play page's visit preview. `countVisitOnClose` drops possession and counts the visit; the stage is the shell's `SHARED` `EXERCISE_BLOCK`. Darts store no intention.

### Consequences
* Good, because no new kernel hook or engine code beyond the rule.
* Neutral, because the rules doc's kernel header moves from VISIT_POINTS to ELIMINATION.

### Confidence
High: engine tests cover the ball, goals before and after it, possession lost at visit close, the tenth goal mid-visit and the fold from facts.

### Revisit When
Fixed-Round Format (a draw) or teams are built.

### Confirmation
`app/tests/modules/game/football-darts.engine.module.test.ts`.

## Pros and Cons of the Options
### VISIT_POINTS with visitPoints
* Good, because it matches the doc's first guess.
* Bad, because the win on the tenth goal mid-visit needs a per-dart walk the kernel does not do.

### Elimination race
* Good, because the per-dart hook and the decided winner already exist.
* Bad, because "elimination" names a kernel no seat is eliminated in.

## Evidence / More Information
Decided: 2026-12-12

* Rules: `docs/game-rules/rulesets/football-darts.md` (Possession, Goal, Ends when, Capture).
