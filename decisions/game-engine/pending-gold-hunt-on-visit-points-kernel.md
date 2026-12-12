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

# Gold Hunt books gold through the Visit points kernel and walks its running score in its own fold

## Context and Problem Statement
Gold Hunt (`docs/game-rules/rulesets/gold-hunt.md`) keeps a running score per seat that carries across visits. Each dart is judged against the score at that moment: exactly 181 earns 3 gold and resets to 0, and past 181 the score wraps to the total minus 181. Most gold after a set number of rounds (5–20) wins, and equal most gold is a draw. The Visit points kernel scores a visit from its darts and round index only, so it cannot see a score carried from earlier visits.

## Decision Drivers
* The doc names the VISIT_POINTS kernel.
* The running score depends on every earlier visit, and a reset can happen mid-visit.
* The game ends on a round count, not a target, and needs a draw.

## Considered Options
* Fold the running score and gold entirely in the game module, with no kernel.
* Step each turn through `applyVisitPointsTurn` with rules built per visit, as Indy 500 does: the game walks the visit's darts from the running score at its start, and the kernel books the gold that walk earned as the visit's points.

## Decision Outcome
Chosen option: "per-visit rules over `applyVisitPointsTurn`". `walkGoldHuntDarts` walks the darts. The kernel's points are the seat's banked gold, and its `scoringVisits` count the visits that earned gold. The running score and the wraps are folded beside the kernel, and the open visit's gold counts live. The game ends when every seat has thrown `rounds` visits, through `scoreCompareOutcome` (`HIGHEST`, as Ace), which gives `TIE` for equal most gold. Stages are `PER_SEAT`.

The round count is stored in the config as `rounds` and chosen with a stepper at setup. Target 181 and 3 gold a hit are locked literals. Play Again resends `rounds`.

V1 seats two players. The engine takes up to four, but setup seats one guest and the play screen draws two seats, as Indy 500.

### Consequences
* Good, because the kernel binding follows Indy 500's pattern, and no kernel change is needed.
* Neutral, because the running score lives outside the kernel seat.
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

### Per-visit rules over the kernel
* Good, because visit counts, darts in the open visit and scoring visits come from the kernel.
* Bad, because the gold is computed by the walk and handed to the kernel, rather than by a kernel rule.

## Evidence / More Information
Decided: 2026-12-12

* Rules: `docs/game-rules/rulesets/gold-hunt.md` (Scoring / progress, Ends when, Result, Capture).
* Pattern: Indy 500's per-visit rules (D0587); Ace's round-count outcome (D543).
