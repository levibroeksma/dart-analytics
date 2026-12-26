---
id: pending
status: accepted
date: 2026-12-26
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

# Switching statistics are split by what is aimed at

## Context and Problem Statement
Switching is the second skill section on the Routines tab (D0668). Its exercises do not share one kind of hit: the scoring exercises aim at the whole segment, Double Pattern at exact doubles, Random Targets at any bed. The stored zone does not tell them apart, because Switching stores `TREBLE` for a dart where any ring counts.

## Decision Drivers
* The owner wants target hits kept apart from doubles and trebles.
* A segment hit rate is near 50% and a double hit rate near 10%, so an average says nothing.
* In a segment every height counts, so high or low is not a miss.

## Considered Options
* One toggle for segment, double and treble, split by exercise type, each with its own measure
* One switching hit rate over every exercise
* One section per exercise

## Decision Outcome
Chosen option: "One toggle for segment, double and treble, split by exercise type, each with its own measure", because it keeps unlike hit rates apart and still joins the exercises that train the same thing.

A segment is judged on the sideways distance to its middle line, a double or treble on the distance to its centre. The groups of 300 darts and the 3.5 mm threshold are those of D0668. Double Pattern counts in both Doubles and Switching. Random Targets' singles, bull and full visits have their own card, because its visits mix aims.

### Consequences
* Good, because existing views hold everything; no migration is needed.
* Good, because the comparison, hero and section frame are shared with Doubles.
* Bad, because a new switching exercise must be added to a list in the module before it counts.
* Bad, because each aim needs its own 600 darts before a verdict.

### Confidence
Medium. The numbers match the owner's data; the 3.5 mm threshold was chosen for doubles and is untested for segments.

### Revisit When
An exercise lets the player choose the aim, or segment verdicts disagree with what the owner sees in training.

### Confirmation
`app/tests/modules/stats/switching-progress.module.test.ts`, `app/tests/lib/stats/skills/switching-view.test.ts`.

## Pros and Cons of the Options
### Toggle per aim
* Good, because each rate means one thing.
* Bad, because the player sees one aim at a time.
### One hit rate
* Good, because it is one number.
* Bad, because it moves with the mix of exercises, not with skill.
### Per exercise
* Good, because the target rules are plain.
* Bad, because the same skill is split over many short lists.

## Evidence / More Information
Plan: `docs/superpowers/plans/2026-12-26-routine-switching-section.md`. Definitions: `docs/architecture/10-Statistics/01-Section-Catalog.md` §4.2. Decided: 2026-12-26.
