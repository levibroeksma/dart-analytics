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

# Singles Training V4 adds Professional, a numbers-only target set and 180 scoring as independent settings

## Context and Problem Statement
Three wanted features do not fit `SINGLES_V3`: a level where all 3 darts must hit, PAW (the numbers 1-20 without the bull) and 180 Around the Clock (single 1, double 1, treble 3 on the numbers). V3 admits 3 difficulties, 2 scoring values and exactly 21 targets. Stored sessions must keep their meaning, so the live schemas cannot change. The rules left open how the new options combine.

## Decision Drivers
* An unchanged setup must play as V3 does.
* V1, V2 and V3 sessions must replay and resume unchanged.
* "A perfect run totals 180" must hold for every 180 Around the Clock run.

## Considered Options
* One `SINGLES_V4` with a target set and one more scoring value, on the existing engine class.
* A `variant` setting that names the drill.
* A ruleset version or game type per variant.

## Decision Outcome
Chosen option: "One `SINGLES_V4` with a target set and one more scoring value, on the existing engine class", because every combination then comes from independent settings, and the engine already reads its path from `target_order`.

* `PROFESSIONAL` needs 3 hits of 3 darts, any ring. The check stays at the third dart and a failure ends the run as Hard and Extreme do.
* `target_set` is `NUMBERS_AND_BULL` or `NUMBERS_ONLY`, and `target_order` must hold exactly that set. PAW is `NUMBERS_ONLY`. It combines with every difficulty, every order and Accuracy.
* `ONE_EIGHTY` is a scoring value, because it and Accuracy both redefine the points. The schema refuses it with the bull. It combines with every difficulty and order. Equal totals tie.
* Both new options work under both capture modes. Accuracy still needs board capture.
* V4 seats 1 or 2 players and admits a DartBot. Setup starts every new session on V4.
* `training-result` also groups `SINGLES_V4` runs by `target_set`. Group keys of older versions do not change, so its section version stays 1.

The owner delegated these choices to the recommended option. The setup form was not drawn in the Design System artifact first (D0599), because the artifact could not be reached. The owner checks the form in the PR.

### Consequences
* Good, because V1, V2 and V3 keep their schema and their results.
* Good, because Professional, PAW and 180 combine without a rule per pair.
* Bad, because `target_set` repeats what `target_order` implies; the schema checks that they agree.
* Neutral, because a default V4 run and a V3 run play the same but land in separate statistics groups, as earlier versions do.

### Confidence
High — the Track kernel needed no new setting.

### Revisit When
* The 180 Around the Clock tiebreak round gets a rule for who picks the number.
* The bull is wanted as a 21st visit of 180 Around the Clock.

### Confirmation
`app/tests/modules/game/singles-training.engine.module.test.ts` covers each option, the combinations and one log folded under V3 and a default V4. `app/tests/lib/game/rulesets/types.test.ts` covers the refusals.

## Pros and Cons of the Options
### One `SINGLES_V4` with a target set and one more scoring value
* Good, because the settings stay independent.
* Bad, because 180 Around the Clock needs a schema rule that ties it to the numbers.

### A `variant` setting that names the drill
* Good, because one control picks a known drill.
* Bad, because PAW with Accuracy has no place in it, and it repeats `scoring_mode`.

### A ruleset version or game type per variant
* Good, because each drill is isolated.
* Bad, because every registry row is copied for the same visit rules.

## Evidence / More Information
* Decided: 2026-12-24
* `docs/superpowers/specs/2026-12-24-singles-training-v4-design.md`
* `docs/game-rules/rulesets/singles-training.md`
