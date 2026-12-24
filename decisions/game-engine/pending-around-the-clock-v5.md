---
id: pending
status: accepted
date: 2026-12-24
origin: contemporaneous
original-date:
tags: [game-engine, engine, ruleset, scoring]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Around the Clock V5 adds its open variants as one ruleset version with a variant field

## Context and Problem Statement
The rules file lists 7 open rows for Around the Clock: segment locks, game over, a timed 1v1 run, other paths, Three in a Bed, Chase the Dragon and Car Rally. No live configuration schema can express them, and live schemas are closed to edits. How do they ship without a change to stored sessions?

## Decision Drivers
* An unchanged setup must play as it did before.
* Sessions stored under V1, V2 and V3 must resume and replay unchanged.
* Every option must fit the existing stage, turn and dart rows.

## Considered Options
* One `AROUND_THE_CLOCK_V5` with a `variant` field and flat settings.
* One ruleset version per variant.
* A discriminated union per variant.

## Decision Outcome
Chosen option: "One `AROUND_THE_CLOCK_V5` with a `variant` field and flat settings", because one key serves every option and the setup form can overlay the new fields on the existing presets.

* A variant other than the clock holds every clock-only field at its default. Odds first needs number order. Game over needs Intermediate, Hard or Pro and an untimed run. Lives need Easy and an untimed run.
* A doubles or trebles lock takes either ring of the bull, as the outer single lock does.
* A timed 1v1 run has 1 shared clock. The round is finished, then more targets cleared wins; equal targets is a tie.
* Three in a Bed has a wedge and a strict bed. Strict counts the inner and outer single as 1 ring. Two seats that clear 20 in the same round play 1 tiebreak visit at the bull; equal darts in the bed is a tie.
* Chase the Dragon takes only the exact bull ring. Chase the Dragon and Car Rally end on the finishing dart, with no equalising visit. Both are also playable alone, as darts to finish.
* A Car Rally course is a free list of 5 to 20 segments of 1 or 2 hits, held in the configuration snapshot.
* The other paths are clockwise and counter-clockwise round the board from 20.
* The ruleset seats 1 or 2 players. A DartBot match stays on `AROUND_THE_CLOCK_V1` and the routine step on `AROUND_THE_CLOCK_V2`.

### Consequences
* Good, because no migration, stage type or dart field is added. A race winner is the only seat with a complete path.
* Bad, because the first seat in a race has an edge.
* Neutral, because "Big Singles Only" stays deferred: it needs a third bed rule that keypad capture cannot record.

### Confidence
High — every rule folds from the darts and the snapshot in the tests.

### Revisit When
* Around the Clock seats more than 2 players or teams.
* The owner wants an equalising visit in the races.

### Confirmation
`app/tests/modules/game/around-the-clock.v5.test.ts` folds the V2 traces under a default V5 and compares the states, and rehydrates every variant from its stored facts.

## Pros and Cons of the Options
### One `AROUND_THE_CLOCK_V5` with a `variant` field
* Good, because every registry gains 1 row.
* Bad, because the schema needs cross-field rules.

### One ruleset version per variant
* Good, because each schema is small.
* Bad, because every registry gains 4 rows for 1 game.

### A discriminated union per variant
* Good, because the types exclude illegal combinations.
* Bad, because a strict union member refuses the fields that the existing presets supply, so each variant needs a new preset.

## Evidence / More Information
* `docs/superpowers/specs/2026-12-24-around-the-clock-v5-design.md`
* `docs/game-rules/rulesets/around-the-clock.md`
