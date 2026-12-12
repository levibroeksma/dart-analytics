---
id: pending
status: accepted
date: 2026-12-12
origin: contemporaneous
original-date:
tags: [game-engine, engine, visit-points, config]
scope: repository
decision-makers: [agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# Gold Hunt scores each visit's gold through the Visit points kernel from the running score the earlier visits left

## Context and Problem Statement
Gold Hunt (`docs/game-rules/rulesets/gold-hunt.md`) keeps a running score per seat that carries across visits. Each dart is judged against the score at that moment: exactly 181 earns 3 gold and resets to 0, and past 181 the score wraps to the total minus 181. Most gold after a set number of rounds (5–20) wins, and equal most gold is a draw. The Visit points kernel scores a visit from its darts and its round index, not from a score carried from earlier visits.

## Decision Drivers
* The doc names the VISIT_POINTS kernel.
* The running score depends on every earlier visit, and a reset can happen mid-visit.
* The game ends on a round count, not a target, and needs a draw.

## Considered Options
* Fold the running score and gold entirely in the game module, with no kernel.
* Step each turn through `applyVisitPointsTurn` with rules built per visit, as Indy 500 does.
* `foldVisitPoints` with `visitPoints(darts, visitIndex)`: the game walks the seat's darts before that visit to find the running score at its start, then walks the visit's darts from there; the gold earned is the visit's points.

## Decision Outcome
Chosen option: "`visitPoints` from the running score". `walkGoldHuntDarts` walks the darts. The kernel's points are the seat's banked gold, and its `scoringVisits` count the visits that earned gold. Gold, the running score and the wraps shown live are one walk over all the seat's darts, so the open visit counts. The game ends when every seat has thrown `rounds` visits. `roundsOutcome` and `roundsVisitSpec` in the kernel module, shared with Ace, decide it (`HIGHEST`, `TIE` for equal most gold). Stages are `PER_SEAT`.

The round count is stored in the config as `rounds` and chosen with a stepper at setup. Target 181 and 3 gold a hit are locked literals. Play Again resends `rounds`.

V1 seats two players. The engine takes up to four, but setup seats one guest and the play screen draws two seats, as Indy 500.

### Consequences
* Good, because the kernel's own `visitPoints` hook carries the rule, and Ace's round-count ending is shared rather than copied.
* Neutral, because the running score lives outside the kernel seat, and each visit re-walks the darts before it (at most 60 darts a seat).
* Bad, because three- and four-seat play waits on the setup and play-screen work that Indy 500 and Ace also wait on.

### Confidence
High. Engine tests cover:
* the walk: add, gold with a reset mid-visit, and wrap
* a reset judged dart by dart, not as a visit total
* live gold in an open visit
* the end after the last round, a win and a `TIE`
* `wouldComplete` on the final dart
* the fold from facts

### Revisit When
Setup can seat more than one guest, or the extra-round tiebreak is scheduled.

### Confirmation
`app/tests/modules/game/gold-hunt.engine.module.test.ts`.

## Pros and Cons of the Options
### Hand-written fold
* Good, because it is the shortest code.
* Bad, because it leaves the doc's kernel unused and repeats the visit bookkeeping the kernel owns.

### Per-visit rules over `applyVisitPointsTurn`
* Good, because it walks each dart once.
* Bad, because it repeats Indy 500's step loop, which the duplication ratchet flags.

### `visitPoints` from the running score
* Good, because visit counts, darts in the open visit and scoring visits come from the kernel's own fold.
* Bad, because a visit's points depend on the visits before it, which the hook reaches by index.

## Evidence / More Information
Decided: 2026-12-12

* Rules: `docs/game-rules/rulesets/gold-hunt.md` (Scoring / progress, Ends when, Result, Capture).
* Pattern: Ace's round-count outcome (D543), now `roundsOutcome`/`roundsVisitSpec`.
