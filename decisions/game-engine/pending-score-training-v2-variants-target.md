---
id: pending
status: accepted
date: 2026-12-24
origin: contemporaneous
original-date:
tags: [game-engine, engine, ruleset, scoring, statistics]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Score Training V2 adds one variant key and a solo target score

## Context and Problem Statement
`SCORE_TRAINING_V1` has one way to score and no goal. Five variants (Big Bull, Multiple Count-Up, Eagle's Eye, Streak, Up Down Count-Up) and a target score were wanted. Stored V1 sessions must keep their meaning, and stored scores must stay board scores.

## Decision Drivers
* An unchanged setup must play as V1 does.
* Game points are derived, never stored.
* Variant sessions must not distort the existing scoring statistics.

## Considered Options
* One `SCORE_TRAINING_V2` with a `variant` key, on the existing engine spec.
* One ruleset version per variant.
* Separate boolean options that combine.

## Decision Outcome
Chosen option: "One `SCORE_TRAINING_V2` with a `variant` key, on the existing engine spec", because all variants share the same visits, seats and rows, and no source describes a combination.

* The config is V1's four keys plus `variant` and `target_score` (`null` or 1–36,000). Both are required.
* Big Bull, Multiple Count-Up and Eagle's Eye need dart rows, so they play on the visual board only. The engine and the server refuse a visit without darts.
* Eagle's Eye, Streak and Up Down are played in rounds. Streak is fixed at 20 visits. Up Down needs an even number of visits and 2 seats.
* The target score is for solo sessions. It is reached at or above the target, and it does not end the session.
* A tie stays a tie. A DartBot aims at the bull in Big Bull and Eagle's Eye, and at the single 1 on a Minus visit.
* Scoring and dart statistics leave out Big Bull, Multiple Count-Up, Eagle's Eye and Up Down sessions. The filter reads `configuration` from the existing views, so there is no migration.
* Setup starts every new session on V2. The routine step stays on V1.

### Consequences
* Good, because V1 keeps its schema and its results.
* Bad, because the seat check does not see the config: the server accepts a solo Up Down session or a target with 2 seats, and only the setup form prevents them.
* Bad, because the darts of the four left-out variants never reach the heatmap or the treble rate.
* Neutral, because each new variant must be placed in or out of `SCORING_STATISTICS_VARIANTS`.

### Confidence
High — the schema, engine, server and statistics filter are covered by tests.

### Revisit When
* Players want statistics for a variant.
* The seat cap rises above 2.

### Confirmation
`app/tests/modules/game/score-training-v2.engine.module.test.ts` folds one log under V1 and a default V2 and compares the states. `app/tests/repositories/statistics.repository.test.ts` checks the filter.

## Pros and Cons of the Options
### One `SCORE_TRAINING_V2` with a `variant` key
* Good, because one key, one seed and one validator serve every variant.
* Bad, because the input modes depend on the config, so the version's capability rows alone do not express them.

### One ruleset version per variant
* Good, because each version gets its own capability rows.
* Bad, because every registry row is repeated for one game.

### Separate boolean options that combine
* Good, because Big Bull with Streak becomes possible.
* Bad, because most pairs have no rule, and each needs its own maximum, bot aim and tests.

## Evidence / More Information
* `docs/superpowers/specs/2026-12-24-score-training-v2-design.md`
* `docs/game-rules/rulesets/score-training.md`
