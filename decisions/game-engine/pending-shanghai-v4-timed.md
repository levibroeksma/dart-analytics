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

# Shanghai V4 adds a timed solo mode that restarts its range until the minutes are up

## Context and Problem Statement
The owner wants more games as routine steps. A GAME step's minutes are the game's own clock, so a game without a timed mode is not eligible (D360). Shanghai has none: a run is a fixed number of rounds, and 10 rounds last a few minutes. What happens when a run ends before the step's time is up?

## Decision Drivers
* The step must fill the minutes the routine gives it.
* A result must compare from one step to the next.
* V1, V2 and V3 sessions must replay and resume unchanged.

## Considered Options
* Restart the range until the time is up; the result is the best finished run.
* End the step when the range is played out.
* Restart the range and let one total grow over all runs.

## Decision Outcome
Chosen option: "Restart the range until the time is up; the result is the best finished run", because it fills the minutes and one run always has the same length. The owner chose this for every game that becomes a routine step.

* `SHANGHAI_V4` is V3's config plus `duration_type` and `duration_value` (3 to 30 minutes). Untimed V4 plays as V3.
* A timed game is score-only; the schema refuses it with instant win. A Shanghai would otherwise end a run after three darts, and best runs would not compare.
* A timed game seats one player, as Speed 501 does (D0648). A second seat in setup plays untimed.
* The visit in hand when time runs out is played to its third dart. The run it belongs to is reported but never counts as the best run.
* Runs are derived from the darts. A visit still persists its own points, so turn totals sum to all runs together.
* Two exercise templates pin V4: numbers 1 to 10 and 11 to 20, Normal, 10 minutes.

### Consequences
* Good, because Shanghai fills any step length, and the summary shows the runs and the best of them.
* Good, because the restart policy, the clock and the setup fields are the ones timed Singles Training already uses.
* Bad, because a `SHANGHAI_V4` session's stored points can cover several runs, so a points total only compares within one kind of game. The statistics pages show rates and averages, which stay comparable.
* Neutral, because untimed V4 and V3 sessions play the same but land in separate statistics groups, as earlier versions do.

### Confidence
High — the Track kernel needed no new policy and no new setting.

### Revisit When
* A timed game for two seats is wanted.
* The statistics pages show a session's best points for Shanghai.

### Confirmation
`app/tests/modules/game/shanghai.engine.module.test.ts` covers the restart, the best run, the clock and undo over a restart. `app/tests/services/rulesets/shanghai/shanghai-engine-seam.test.ts` puts three timed runs through the upload validator.

## Pros and Cons of the Options
### Restart the range until the time is up; the result is the best finished run
* Good, because the step always lasts its minutes.
* Bad, because the last run is usually cut short and does not count.

### End the step when the range is played out
* Good, because every run is complete.
* Bad, because the step's minutes would mean nothing for a fast player.

### Restart the range and let one total grow over all runs
* Good, because every dart counts.
* Bad, because the total rewards throwing fast more than throwing well.

## Evidence / More Information
* Decided: 2026-12-24
* `docs/superpowers/specs/2026-12-24-shanghai-v4-timed-design.md`
* `docs/game-rules/rulesets/shanghai.md`
