---
id: pending
status: accepted
date: 2026-12-26
origin: contemporaneous
original-date:
tags: [training, routine, seed]
scope: repository
decision-makers: [owner, agent]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Preset routines by focus open with an unrecorded 10-minute warm-up

## Context and Problem Statement

The app had four system routines, and none was built around one part of the game. The owner asked for several presets for scoring, doubles, checkouts and a mix, each of 30 to 60 minutes with at least 10 minutes of warm-up. Which steps should they use, and what counts as the warm-up?

## Decision Drivers
* The owner's bounds: 30 to 60 minutes, at least 10 of them warm-up.
* Warm-up darts should not lower a player's statistics.
* Results should be comparable between routines that share a step.

## Considered Options
* Nine routines on existing templates, each opening with a `WARM_UP` step.
* Nine routines on existing templates, opening with a light recorded drill.
* New exercise types and templates made for each routine.

## Decision Outcome
Chosen option: "Nine routines on existing templates, each opening with a `WARM_UP` step", because it meets the owner's bounds with seed rows alone and records nothing while the player loosens up. Two routines train scoring, two doubles, two checkouts, and three are mixed. No step overrides its template's configuration; only the minutes differ.

### Consequences
* Good, because a step such as Score Training gives comparable numbers in every routine that uses it.
* Good, because no engine, screen or migration changes.
* Bad, because there is no step for one favourite double or for T20 alone.
* Neutral, because the four earlier routines keep their steps, also those without a 10-minute warm-up.

### Confidence
High: the owner approved the design, step by step with minutes, on 2026-12-26.

### Revisit When
A drill on one chosen double or treble ships, or a routine gains a stored focus.

### Confirmation
`app/tests/services/routines/preset-practice-routines-seed.test.ts`, `database/verification/20261226125942_preset_practice_routines_checks.sql`.

## Pros and Cons of the Options
### `WARM_UP` step on existing templates
* Good, because the warm-up stays out of the statistics.
* Bad, because the warm-up leaves no result to look back on.

### Light recorded drill as warm-up
* Good, because every step has a number.
* Bad, because loose first darts lower the player's averages.

### New exercise types
* Good, because each step could fit its routine exactly.
* Bad, because each type needs an engine, a play screen and statistics.

## Evidence / More Information
Decided: 2026-12-26 (owner, on the design document "Preset practice routines", https://claude.ai/artifact/DY8wcjZ1iNkmYantdNQCa5). Seed: `database/seeds/20261226125941_preset_practice_routines.sql`. Rules: one file per routine in `docs/game-rules/training/routines/`.
