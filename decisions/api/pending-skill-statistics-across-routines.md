---
id: pending
status: accepted
date: 2026-12-25
origin: contemporaneous
original-date:
tags: [api, statistics, training, frontend]
scope: repository
decision-makers: [owner, agent]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Routine statistics are shown per trained skill, starting with doubles

## Context and Problem Statement
The Routines tab said its statistics were being rebuilt. The existing routes report one routine or one step at a time. The owner wants to see progress in training, and routines are about the skill that is trained, not the configuration that was played.

## Decision Drivers
* A skill is trained in many routines and games, so one routine shows only part of it.
* A verdict must not flip on luck: at a hit rate near 10%, 300 darts give a wide margin.
* Players do not train on a fixed rhythm, so calendar periods can be empty.
* Match play stays out: only darts thrown inside a routine count.

## Considered Options
* One section per skill over every routine, comparing groups of darts, judged on distance
* Statistics per routine and per step
* One section per skill, comparing calendar periods, judged on hit rate

## Decision Outcome
Chosen option: "One section per skill over every routine, comparing groups of darts, judged on distance", because it follows the skill wherever it is trained and gives a steadier answer from the same darts.

Each skill gets its own route under `statistics/skills/` and its own section on the Routines tab. Doubles is the first. The latest 300 darts are compared with the 300 before. The hit rate is the headline; better, same or worse is the median distance to the centre of the double, with 3.5 mm as the threshold. The best double shows two values, highest rate and most hits, without a minimum number of darts. The preferred double is the first double left and thrown from in a checkout attempt; an attempt the game starts on a double does not count.

### Consequences
* Good, because existing views hold everything; no migration is needed.
* Good, because a later skill adds a section without changing this one.
* Bad, because a player needs 600 routine darts at doubles before the first verdict.
* Bad, because the preferred double reads only the latest `MAX_FOLD_DARTS` checkout darts.
* Neutral, because the per-routine routes stay, though the tab no longer shows them.

### Confidence
Medium. The numbers match the owner's data; the 3.5 mm threshold is an estimate from that data and has not been tested over time.

### Revisit When
Verdicts disagree with what the owner sees in training, or a second skill needs another comparison.

### Confirmation
`app/tests/modules/stats/doubles-progress.module.test.ts`, `app/tests/modules/stats/preferred-double.module.test.ts`, `app/tests/lib/stats/doubles/routine-doubles-view.test.ts`.

## Pros and Cons of the Options
### Per skill, groups of darts, distance
* Good, because every dart adds to the measure, not only the hits.
* Bad, because distance needs board entry; keypad darts have no landing point.
### Per routine and per step
* Good, because the routes exist.
* Bad, because the same skill is split over many short lists.
### Per skill, calendar periods, hit rate
* Good, because it is the easiest to explain.
* Bad, because a quiet month gives no answer and luck moves the rate.

## Evidence / More Information
Plan: `docs/superpowers/plans/2026-12-25-routine-doubles-section.md`. Definitions: `docs/architecture/10-Statistics/01-Section-Catalog.md` §4. Decided: 2026-12-25.
