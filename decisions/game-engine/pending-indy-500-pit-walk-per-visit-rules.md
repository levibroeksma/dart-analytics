---
id: pending
status: accepted
date: 2026-12-12
origin: contemporaneous
original-date:
tags: [game-engine, engine, scoring, visit]
scope: repository
decision-makers: [agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# Indy 500 walks each visit for pit stops and hands the kernel per-visit rules

## Context and Problem Statement
Indy 500 (`docs/game-rules/rulesets/indy-500.md`) is a race to exactly 500 on board scores with a pit stop (either bull, scoring 0) owed from the visit after a seat crosses 100, 200, 300 or 400. Whether a dart scores depends on the pit state carried from earlier visits, a dart past 500 busts and ends the visit at once, and the dart on exactly 500 wins at once. The Visit points kernel scores a visit with fixed rules and closes it only at `dartsPerVisit` darts.

## Decision Drivers
* The kernel's `visitPoints(darts, visitIndex)` sees neither the seat's total nor its pit state.
* A visit must close early at the dart that busts or wins.
* A stored intention needs a ring (`chk_dart_target_consistency`), and either bull clears a stop.

## Considered Options
* Add pit state and early close to the kernel.
* Walk each visit in the game's own module (`walkIndy500Visit`) and step every turn through `applyVisitPointsTurn` with rules built for that visit.

## Decision Outcome
Chosen option: "Indy 500's fold walks each visit dart by dart from the seat's total and pit state at its start, then steps the turn through `applyVisitPointsTurn` with rules built for it: `visitPoints` returns the walked game points, `goal` 500 books the bust, and `dartsPerVisit` is the turn's own dart count once the walk ends the visit (bust or win)". `isVisitOpen` reads the kernel's closed visit from the folded seat. The pit state reverts with a bust. Darts carry no intention: no one ring is aimed at during a stop. The engine is a `PER_SEAT` spec (each seat its own stage) with keypad and board capture; V1 seats two, the engine takes four.

### Consequences
* Good, because the kernel and its callers are untouched, and bust booking stays the kernel's.
* Bad, because the rules object is rebuilt per turn, a second shape of kernel use beside Gotcha's.
* Neutral, because pit-stop darts store no intention, so aim statistics do not count them as bull attempts.

### Confidence
High — covered by engine tests for each pit-stop and bust rule and a rehydration test at two to four seats.

### Revisit When
A second game needs state carried between visits, or the schema allows a target without a ring.

### Confirmation
`app/tests/modules/game/indy-500.engine.module.test.ts`.

## Pros and Cons of the Options
### Walk in the game module, per-visit kernel rules
* Good, because the kernel does not change.
* Bad, because the pit rules sit beside the kernel, not in it.

### Pit state and early close in the kernel
* Good, because a later carried-state game could reuse it.
* Bad, because it widens the kernel for one caller and needs a differential proof for Fives, Ace, Bull 500 and Gotcha.

## Evidence / More Information
Decided: 2026-12-12

* Rules: `docs/game-rules/rulesets/indy-500.md` (Pit stops, Bust, Finishing, Capture).
