---
id: pending
status: accepted
date: 2026-12-24
origin: contemporaneous
original-date:
tags: [game-engine, engine, ruleset, routine]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Singles Training V5 repeats runs until the time is up and counts the best one

## Context and Problem Statement
The owner wants more games playable as a routine step. A step runs for a set number of minutes, so its game needs a timed mode. A Singles Training run ends at its last target, or earlier on a failed Hard, Extreme or Professional visit, which can be long before the step's time is up.

## Decision Drivers
* A step must fill its minutes.
* Untimed sessions must keep their rules and their statistics.
* A timed session must give one number that is comparable between sessions.

## Considered Options
* A solo `SINGLES_V5` that is always timed and restarts runs.
* A `SINGLES_V5` with an optional clock that replaces V4 for every session.
* End the step when the first run ends.

## Decision Outcome
Chosen option: "A solo `SINGLES_V5` that is always timed and restarts runs", because the step fills its time and timed results never mix with untimed ones, which group by ruleset version.

* A run that ends, cleared or failed, starts the next one at the first target with 0 points.
* The clock ends the game between visits. An open visit is thrown in full first.
* The headline is the best run. It includes failed runs and the run in progress. Only a run that visited its last target counts as completed.
* Untimed sessions, 1v1 and DartBot stay on V4. Setup starts V5 only for a timed solo game. The default seat cap of 1 enforces solo.
* The step's minutes replace the template's, from 3 to 30, as in the other timed games.

The owner chose the restart and the two summary numbers, and approved the screens, where the best run includes unfinished and failed runs.

### Consequences
* Good, because V1 to V4 keep their schema and their results.
* Good, because the darts still tell the whole story: where a run ended is a replay, not a stored fact.
* Bad, because the visit index no longer names the target of a timed visit; readers must replay.
* Neutral, because a timed game has its own statistics groups.

### Confidence
High: the Track kernel needed one more policy, `restartOnEnd`.

### Revisit When
* A timed 1v1 is wanted.
* Per-run results are wanted in the statistics.

### Confirmation
`app/tests/modules/game/singles-training.engine.module.test.ts` covers restart, expiry and undo. `app/tests/services/routines/singles-training-template-seed.test.ts` starts each seeded template as a step.

## Pros and Cons of the Options
### A solo `SINGLES_V5` that is always timed and restarts runs
* Good, because one version means one set of rules.
* Bad, because setup picks between two versions.

### A `SINGLES_V5` with an optional clock
* Good, because setup always starts one version.
* Bad, because timed and untimed sessions share one personal best unless every section learns the duration.

### End the step when the first run ends
* Good, because no restart is needed.
* Bad, because a failed Hard visit could end a ten-minute step after three darts.

## Evidence / More Information
* Decided: 2026-12-24
* `docs/superpowers/specs/2026-12-24-singles-training-v5-timed-design.md`
* `docs/game-rules/rulesets/singles-training.md`
