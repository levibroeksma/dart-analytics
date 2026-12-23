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

# A1 Routine marks each hit of a two-hit visit, rotates every round, and is a hand-written MARKS_TO_CLOSE exercise

## Context and Problem Statement

A1 Routine (`docs/game-rules/training/exercises/a1-routine.md`) closes 20 down to 13 and the bull with five marks each, counting a visit only when two or more darts hit. Its two sources disagree: dolfdarts.com marks each hit and rotates the targets every round; GoDartsPro marks a 2+ hit visit once and finishes each number before the next. The rules file also left open whether marks past five count, and the engine needs a target rule no kernel has.

## Decision Drivers
* The rules file is written to dolfdarts.com, and its objective is the fewest rounds.
* Any bed counts, so a dart has no single intended ring to store.
* Keep the step headline comparable across runs.

## Considered Options
* dolfdarts.com: each hit a mark, rotate every round; marks capped at five; hand-written fold on the dart-exercise shell.
* GoDartsPro: one mark per 2+ hit visit, each number finished in turn.
* Bind it to the Track or Marks kernel.

## Decision Outcome
Chosen option: "dolfdarts.com, capped at five, hand-written", because it is the rules file's own reading (the coordinator passed on the recommended option after a card was raised), the rounds count only means something when targets rotate, and neither kernel walks a rotating set that skips closed targets. Each dart stores the current target's number (25 for the bull) as intent with no zone, as Snooker Darts does since migration 0056, so the visit preview can judge it; the engine still derives the target from the dart order.

### Consequences
* Good, because the fold stays small and pure, and refolds from facts alone.
* Good, because capping at five gives a fixed 45-mark full set for the readout.
* Bad, because it is one more engine outside the kernels (`scripts/engine-kernels.txt` row `HAND_WRITTEN`).
* Neutral, because a time-cut run has no `finishRounds`; the headline counts finished runs only.

### Confidence
Medium — the owner did not pick a source in person; the coordinator relayed the recommended option.

### Revisit When
The owner prefers the GoDartsPro rule, or the Beginner (three marks) or Custom targets variants need configuration.

### Confirmation
`app/tests/modules/training/exercises/marks-to-close.engine.module.test.ts` (threshold, any bed and either bull, cap, skip, finish, number-only intent, refold), `scripts/check-engine-kernels.sh`.

## Pros and Cons of the Options
### dolfdarts.com
* Good, because it matches the rules file and its rounds objective.
* Bad, because it differs from the GoDartsPro original.

### GoDartsPro
* Good, because it may be the original routine.
* Bad, because the rules file, its glossary and its objective would all change.

### A kernel
* Good, because it would be kernel-bound.
* Bad, because no kernel skips closed targets in a rotation with a per-visit threshold.

## Evidence / More Information
Decided: 2026-12-23 (agent; the coordinator relayed "go ahead with your recommendation" on the source question). Rules: `docs/game-rules/training/exercises/a1-routine.md`. Engine: `app/src/modules/training/exercises/marks-to-close.engine.module.ts`. Seed: `database/seeds/0095_marks_to_close_exercise_type.sql`.
