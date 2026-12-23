---
id: pending
status: accepted
date: 2026-12-19
origin: contemporaneous
original-date:
tags: [game-engine, engine, play-page]
scope: repository
decision-makers: [owner, agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# Bowls Darts derives each end from the throw order on one shared stage, logs a jack dart as a one-dart turn, and caps the target score at 99

## Context and Problem Statement
Bowls Darts (`docs/game-rules/rulesets/bowls-darts.md`) is lawn bowls on the dartboard. Each end one jack dart sets the jack, then each seat throws three darts to land numerically closest to it, and the first seat to the target score wins. The ruleset settles the scoring, but leaves three questions open: how a jack dart sits in the throw log, the target score's maximum, and the reading of disregarded tied darts.

## Decision Drivers
* Every end, jack and point must be derived from stored darts, with no new column.
* One seat's darts decide the other's points, so the seats share state.
* The setup must stay a locked form with one editable setting.

## Considered Options
* A jack dart is a one-dart turn of its own; the target score is 1–99.
* The jack dart opens the jack thrower's visit.
* An uncapped target score.

## Decision Outcome
Chosen option: "A jack dart is a one-dart turn of its own; the target score is 1–99". The ruleset says V1 only needs the order of darts, and a one-dart turn keeps every scoring visit at exactly three darts.

* The engine is hand-written on the dart engine shell over one `SHARED` stage. An end is derived from the throw order: the jack dart (re-thrown on a bull or a miss, each a one-dart turn), the other seat's three-dart visit, then the jack thrower's.
* Distance is the dart's number against the jack, ring ignored; a bull or a miss is dead.
* `scoreEnd` disregards tied closest darts in pairs, then scores each remaining live dart of the closer seat that beats the other's nearest remaining one, every one when the other has none. Disregarded darts score for nobody, as the ruleset's V1 reading.
* The game ends on the dart that closes the end taking a seat to the target.
* The target score is a stepper from 1 to 99, default 21; the source gives no maximum and two digits fit the stepper.
* Capture is `RECREATIONAL` + `DETAILED_DARTS` and `ANALYTICS` + `VISUAL_BOARD`, through `createThreeDartValidator`.
* The end sits in the thrower's seat card (`BowlsSeatEnd` in the `rows` slot), so the visual board keeps its full size.

### Consequences
* Good, because ends, jacks, points and the winner are all derived on read from stored darts.
* Good, because the play page is the shared `NumberBullMissPlayScreen`.
* Bad, because a target above 99 cannot be set.

### Confidence
High. The engine tests run the ruleset's worked and tie examples, jack re-throws, scoreless ends, the target overshoot and refolding.

### Revisit When
The Fixed ends, Moving Jack or Team Play variants are built, since an end would then need more than the throw order.

### Confirmation
`app/tests/modules/game/bowls-darts.engine.module.test.ts`, `app/tests/lib/game/bowls-darts-play.data.test.ts`, `app/tests/services/rulesets/bowls-darts/bowls-darts.validator.test.ts`.

## Pros and Cons of the Options
### One-dart jack turn, target 1–99
* Good, because every scoring visit is three darts and the jack is easy to find.
* Bad, because the jack thrower has two turns in a row at the end's close and the next end's jack.

### Jack dart opens the jack thrower's visit
* Good, because there are fewer turns.
* Bad, because the jack thrower's scoring visit comes after the other seat's, so the visit would be split.

### Uncapped target
* Good, because any match length is allowed.
* Bad, because the stepper has no top and a stored config could hold any number.

## Evidence / More Information
Decided: 2026-12-19

* Rules: `docs/game-rules/rulesets/bowls-darts.md` (Open questions, V1 readings).
* Code: `app/src/modules/game/bowls-darts.engine.module.ts`, `app/src/lib/game/bowls-darts-play.data.ts`, `app/src/components/layout/games/BowlsSeatEnd.astro`.
