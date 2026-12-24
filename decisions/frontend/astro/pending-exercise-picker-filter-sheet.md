---
id: pending
status: accepted
date: 2026-12-24
origin: contemporaneous
original-date:
tags: [frontend, training, routine-builder, filter, catalog]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Exercise picker: the Games page filter sheet with a session-role facet

## Context and Problem Statement
The exercise picker in the routine builder lists 35 exercise types in one alphabetical scroll. The owner asked for filters there as well, after the Games page got its filter sheet (D0624), and approved the drawn design.

## Decision Drivers
* One filter pattern across the app.
* Someone composing a routine looks for a warm-up, a finisher or a benchmark first.
* A facet must narrow the list to be worth its space.

## Considered Options
* A. The shared filter sheet with Good for, Difficulty, Skill and Order
* B. The same sheet without Good for
* C. No filter

## Decision Outcome
Chosen option: "A. The shared filter sheet with Good for, Difficulty, Skill and Order", the owner's pick. Good for reads the `SESSION_ROLE` tags Warm-up, Finisher and Benchmark; Core is not offered because 33 of the 35 types carry it, and Recreational because none does. Difficulty tests each template row, so a card keeps only its matching rows. Players and Opponent are not offered, since a routine step is solo. The sheet's components are shared with the Games page in `components/ui/`; each page keeps its own filter shape and matching.

### Consequences
* Good, because both pages filter the same way and share one sheet.
* Bad, because the filter sheet stacks on the builder's own sheet, so the builder must ignore Escape while it is open.
* Neutral, because closing the builder clears the filter along with the draft.

### Confidence
Medium: the facets follow today's catalog tags, untested with real use.

### Revisit When
The catalog's session roles spread differently, or the owner asks for the filter to persist between visits.

### Confirmation
`tests/lib/training/routines/exercise-filter.test.ts`, `tests/lib/training/routines/routine-builder.data.test.ts`, `tests/components/ui/catalog-primitives.test.ts`.

## Pros and Cons of the Options
### B. Without Good for
* Good, because the sheet is shorter.
* Bad, because the role of a step in a session is the one facet specific to routines.

### C. No filter
* Good, because nothing to build.
* Bad, because the list keeps growing with every exercise.

## Evidence / More Information
Decided: 2026-12-24 (owner, project thread "Add filters to new routine picker"). Design: Screens artifact, Game Screens.html § "New routine: exercise filters".
