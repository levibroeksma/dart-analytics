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

# Cricket V3 starts a new run after each close-out until the time is up

## Context and Problem Statement
The owner wants more games playable as a routine step. A step runs for a set number of minutes, so its game needs a timed mode. A solo Cricket game ends when all seven objectives are closed, often long before the step's time is up.

## Decision Drivers
* A step must fill its minutes.
* Untimed sessions must keep their rules and their statistics.
* Tactics shares the marks kernel and needs the same mode.

## Considered Options
* A solo `CRICKET_V3` that is always timed and restarts runs.
* An optional clock on `CRICKET_V1`.
* End the step at the first close-out.

## Decision Outcome
Chosen option: "A solo `CRICKET_V3` that is always timed and restarts runs", because the step fills its time and an untimed close-out never mixes with a timed session.

* Closing the last objective ends that visit and finishes the run. The next visit starts on a clean board.
* The clock ends the game between visits. An open visit is thrown in full first.
* The result shows the runs completed and the best run, which is the fewest darts to close out. The unfinished last run counts in darts and marks per round only.
* Untimed solo stays on V1; a guest or DartBot stays on V2. The default seat cap of 1 enforces solo.
* The mode is a clock on the marks kernel's fold, not Cricket code.

The owner chose the restart and the two summary numbers.

### Consequences
* Good, because V1 and V2 keep their schema and results.
* Good, because Tactics gets the mode from the kernel.
* Bad, because a reader of a marks seat must use `marksTotals` for session totals; the seat's own counts cover the open run.
* Neutral, because a closing visit may hold one or two darts, as the last visit of V1 already may.

### Confidence
High: the change is one fold branch, and the statistics and replay read the same fold.

### Revisit When
* A timed 1v1 is wanted.

### Confirmation
`app/tests/modules/game/marks-kernel.module.test.ts` covers restart, expiry and undo. `app/tests/modules/stats/sections/marks.module.test.ts` covers totals over runs. `app/tests/services/routines/cricket-template-seed.test.ts` starts the seeded template as a step.

## Pros and Cons of the Options
### A solo `CRICKET_V3` that is always timed and restarts runs
* Good, because one version means one set of rules.
* Bad, because setup picks between three versions.

### An optional clock on `CRICKET_V1`
* Good, because no new version is needed.
* Bad, because V1's config is an empty strict schema that shipped sessions rely on.

### End the step at the first close-out
* Good, because no restart is needed.
* Bad, because a good player's step ends minutes early.

## Evidence / More Information
* Decided: 2026-12-24
* `docs/superpowers/specs/2026-12-24-cricket-v3-timed-design.md`
* `docs/game-rules/rulesets/cricket.md`
