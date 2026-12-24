---
id: pending
status: accepted
date: 2026-12-24
origin: contemporaneous
original-date:
tags: [game-engine, training, exercise, track]
scope: repository
decision-makers: [agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# The JDC Challenge is one Track run of nineteen three-dart visits

## Context and Problem Statement

The JDC Challenge (`docs/game-rules/training/exercises/jdc-challenge.md`) mixes two rhythms: three darts at one number in its Shanghai parts, one dart per target in its doubles part. The rules file proposed one `turns` row per doubles throw and left the source conflict (three or five darts per number), the time bound and the execution model open.

## Decision Drivers
* A visit should be what the player throws: three darts, then collect.
* One engine should fold the whole run without a phase switch in the shell.
* The rules should match a published figure that can be checked.

## Considered Options
* Every visit is three darts; a path step is a visit that names three targets.
* One-dart visits in the doubles part.
* Three stages, one per part.

## Decision Outcome
Chosen option: "Every visit is three darts; a path step is a visit that names three targets", because 21 doubles throws are exactly seven visits and the exercise shell already closes visits at three darts. The Shanghai check runs on every visit; three doubles can never satisfy it. Three darts per number, one doubles round, +100 per Shanghai and 100 for the bullseye give the published maximum of 3380. A run cut by the routine step's timer keeps its partial total and is not finished. `JDC_CHALLENGE` is an exercise type, not a game.

### Consequences
* Good, because stats, replay and undo see the same visit shape as every other exercise.
* Good, because the visit strip can name each dart's own target.
* Bad, because a visit in the doubles part has three intents, so a reader must look at the dart, not the turn.

### Confidence
High for the rules, which two sources state and the maximum confirms. Medium for the visit shape, which is the agent's reading; the owner sees it with the screens.

### Revisit When
The owner wants the colour grades, an untimed run, or a standalone page.

### Confirmation
`app/tests/modules/training/exercises/jdc-challenge.engine.module.test.ts` (perfect run of 3380, Shanghai bonus, doubles, intents, expiry, undo, refold), `scripts/check-engine-kernels.sh`.

## Pros and Cons of the Options
### Three-dart visits throughout
* Good, because it needs no change to the shell or the kernel.
* Bad, because it departs from the rules file's first proposal.

### One-dart visits for the doubles
* Good, because one turn is one target.
* Bad, because the shell would need a visit length per state, and 21 one-dart visits distort visit counts.

### Three stages
* Good, because part totals follow from the stage.
* Bad, because every exercise so far is one `EXERCISE_BLOCK` stage.

## Evidence / More Information
Decided: 2026-12-24 (agent, on the owner's standing instruction to build the unbuilt exercises and ask only when unclear). Rules: `docs/game-rules/training/exercises/jdc-challenge.md`. Sources: https://dolfdarts.com/games/jdc-challenge, https://www.godartspro.com/?p=6175. Engine: `app/src/modules/training/exercises/jdc-challenge.engine.module.ts`. Seed: `database/seeds/0101_jdc_challenge_exercise_type.sql`.
