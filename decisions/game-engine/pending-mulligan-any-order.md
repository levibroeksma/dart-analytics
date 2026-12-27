---
id: pending
status: accepted
date: 2026-12-27
origin: contemporaneous
original-date:
tags: [game-engine, engine, track, setup]
scope: repository
decision-makers: [owner, agent]
consulted: []
informed: [owner]
supersedes: D0616
superseded-by:
---

# Mulligan keeps marks per number in its own fold, so its numbers close as listed or in any order

## Context and Problem Statement
Mulligan V2 makes the closing order a setting: the six numbers close as listed, or in any order. V1 walked each seat along one ordered path on the Track kernel, where a seat has exactly one current target. In any order a dart may mark every open number, which that kernel cannot express.

## Decision Drivers
* One engine must replay V1 sessions unchanged and play both orders of V2.
* The Marks kernel scores points and gives every seat a free choice of objectives; Mulligan has no points and opens the bull only after all six numbers.
* The per-seat fold (`foldSeatStates`, `perSeatRaceSpec`) already serves other hand-written races.

## Considered Options
* A hand-written per-seat fold that keeps marks per number.
* The Track kernel for the listed order and a second engine for any order.
* A free-order rule on the Track kernel.

## Decision Outcome
Chosen option: "A hand-written per-seat fold that keeps marks per number", because one state shape then covers both orders and V1.

- Seat state adds `numberMarks` and `marksToClose`; `target` is the next listed number, null while any open number counts, and 25 once all six are closed.
- `isMulliganMark(target, dart, marksWith)` reads the mark setting; a dart is still judged against the numbers open when it is thrown, so darts after a close count on.
- Stage shape, capture pairs and stored facts do not change.

### Consequences
* Good, because V1, the listed order and any order share one fold.
* Bad, because Mulligan no longer gets later Track kernel features for free.

### Confidence
High. The V1 engine tests pass unchanged apart from the added state fields.

### Revisit When
Handicap Mulligan (rules per seat), number picking or match play are scheduled.

### Confirmation
`app/tests/modules/game/mulligan.engine.module.test.ts`, `app/tests/lib/game/settings-versions-play.test.ts`.

## Pros and Cons of the Options
### A hand-written per-seat fold
* Good, because marks per number are one array for every rule.
* Bad, because the visit and finish rules are repeated from the kernel.

### Two engines
* Good, because V1 stays on its kernel.
* Bad, because every readout and statistic would need both state shapes.

### A free-order rule on the Track kernel
* Good, because Mulligan would stay on a kernel.
* Bad, because a position on a path means nothing without an order, and every Track game would carry the exception.

## Evidence / More Information
Decided: 2026-12-27

* Rules: `docs/game-rules/rulesets/mulligan.md` (Settings, Capture).
* Settings and their approval: D0686.
* Code: `app/src/modules/game/mulligan.engine.module.ts`.
