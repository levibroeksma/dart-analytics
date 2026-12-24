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

# Bull 500 V2 adds an optional clock, and a timed session restarts the run after each 500

## Context and Problem Statement
A game can be a routine step only when its ruleset has a native timed mode. Bull 500 V1 ends at 500 points and has no clock, and its strict configuration schema is live, so it is closed to edits. What does a step do when a player reaches 500 before its minutes are up, and how is that shown?

## Decision Drivers
* A routine step lasts the minutes the routine gives it.
* Sessions stored under V1 must resume and replay unchanged.
* Runs must fold from the stored darts, without a new stage, turn or dart field.

## Considered Options
* A new run starts after each 500 until time is up.
* The step ends at 500 or at time up, whichever comes first.
* The total keeps climbing past 500 until time is up.

## Decision Outcome
Chosen option: "A new run starts after each 500 until time is up", because the step then fills its minutes and keeps the game's own goal. The owner chose this rule for every game that becomes a routine step this way.

* `BULL_500_V2` adds `duration_type` (`UNTIMED`, `MINUTES`) and `duration_value` (3 to 30). Untimed plays as V1. The setup starts V2 for every new session.
* The visit after the one that reaches 500 opens the next run at 0. Until its first dart the finished total stays on the board.
* A visit that is open when time runs out is played out and counts. A timed session has no winner.
* The result shows the runs completed and the best run: the fewest visits to 500, or the highest total when no run was completed.

### Consequences
* Good, because no migration is needed and one engine serves both versions.
* Good, because the same timed mode is also a setup option for a standalone game.
* Bad, because the last run is usually cut short, so it only counts for the best run when none was completed.

### Confidence
High — the engine tests fold several runs, an expiry between and inside visits, and undo across a run boundary.

### Revisit When
* Bull 500 seats more than one player.
* The owner wants a statistics page that compares timed sessions.

### Confirmation
`app/tests/modules/game/bull-500.engine.module.test.ts` and `app/tests/lib/game/bull-500-play.data.test.ts`.

## Pros and Cons of the Options
### A new run starts after each 500 until time is up
* Good, because the player throws at the 500 goal for the whole step.
* Bad, because the summary needs two figures instead of one total.

### The step ends at 500 or at time up, whichever comes first
* Good, because it is one run and one result.
* Bad, because a strong run ends the step early and shortens the routine.

### The total keeps climbing past 500 until time is up
* Good, because it needs no run boundary.
* Bad, because it drops the first-to-500 goal that defines the game.

## Evidence / More Information
* Decided: 2026-12-24
* `docs/superpowers/specs/2026-12-24-bull-500-v2-timed-design.md`
* `docs/game-rules/rulesets/bull-500.md`
