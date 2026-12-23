---
id: pending
status: accepted
date: 2026-12-23
origin: contemporaneous
original-date:
tags: [game-engine, training, exercise]
scope: repository
decision-makers: [agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# 420 is its own Track exercise, DOUBLES_COUNTDOWN, not a Bob's 27 variant

## Context and Problem Statement

420 (`docs/game-rules/training/exercises/420.md`) walks D1 to D20 then the bullseye, three darts a round, and subtracts each hit's board score from 420. Bob's 27 walks the same path, and the rules file left open whether 420 should be a Bob's 27 game variant instead. The owner asked for the unbuilt exercises to be built, asking only when something is unclear.

## Decision Drivers
* The rules file already names 420 a routine-step exercise with its own type constant.
* Bob's 27 adds to 27, penalises blank visits and can end early; 420 does none of these.
* Reuse the Track kernel and the shipped Track exercise shape (Doubles Snakes and Ladders).

## Considered Options
* Its own exercise type `DOUBLES_COUNTDOWN`, bound to the Track kernel through `trackExerciseSpec`.
* A Bob's 27 game variant.

## Decision Outcome
Chosen option: "Its own exercise type `DOUBLES_COUNTDOWN`, bound to the Track kernel", because the rules file defines it as a routine exercise, and the Track kernel's policies express it as is: `pathTarget` over `doublesPath()`, `isHitOn`, a negated `boardScorePoints` from a start score of 420, `closeAfter(3)` and `advanceToEnd`. The run ends after round 21 through `ends`, or earlier when the step's time runs out.

### Consequences
* Good, because no new kernel policy or engine code beyond the spec is needed.
* Good, because every dart stores its round's intent, so per-double hits are derived from facts.
* Bad, because a game-page 420 would later need its own game type or a Bob's 27 variant; the exercise does not provide one.
* Neutral, because a time-cut run has no final remaining: the step headline `finalRemaining` counts finished runs only, like Snakes and Ladders' `finishRounds`.

### Confidence
Medium — the owner did not answer the variant question; this is the reading the rules file's own Exercise type section gives.

### Revisit When
The owner wants 420 on the games page, or a Treble 420 / Range-Focused 420 variant needs a configurable path.

### Confirmation
`app/tests/modules/training/exercises/doubles-countdown.engine.module.test.ts` (start, subtraction, bull-only round 21, finish at -50 and -990, refold), `scripts/check-engine-kernels.sh`.

## Pros and Cons of the Options
### Own exercise type
* Good, because it matches the rules file and the routine-step entry point.
* Bad, because it is not playable as a game.

### Bob's 27 variant
* Good, because it would be playable as a game.
* Bad, because Bob's 27's penalties and early end do not apply, so the variant would replace most of its rules.

## Evidence / More Information
Decided: 2026-12-23 (agent, on the owner's standing instruction to build the unbuilt exercises and ask only when unclear). Rules: `docs/game-rules/training/exercises/420.md`. Engine: `app/src/modules/training/exercises/doubles-countdown.engine.module.ts`. Seed: `database/seeds/0094_doubles_countdown_exercise_type.sql`.
