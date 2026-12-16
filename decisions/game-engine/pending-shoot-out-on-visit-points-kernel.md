---
id: pending
status: accepted
date: 2026-12-16
origin: contemporaneous
original-date:
tags: [game-engine, engine, visit-points, play-page, setup]
scope: repository
decision-makers: [owner, agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# Shoot Out scores kernel visits against one shared closed set, seats two to four, and shows the open numbers above the seats

## Context and Problem Statement
Shoot Out (`docs/game-rules/rulesets/shoot-out.md`) is a shared-board race to close the numbers 1–20. A dart in any ring of an open number is a hit and closes it for every seat; a visit scores its hits times the numbers open when it started; the game ends when the last number closes and the highest total wins. The ruleset doc named the MARKS kernel, but nothing here is a mark: no seat owns a number, and the score is per visit.

## Decision Drivers
* The closed set belongs to the game, not to a seat.
* The score is a visit's points (hits × N, N fixed at the visit's start), which is what the Visit points kernel books.
* The doc's V1 readings settle its open questions: the bull out, N fixed per visit, any ring a hit, equal highest totals a tie, two to four seats, no visit cap.
* Design first: the screens are drawn and approved before the PR.

## Considered Options
* Visit points kernel per seat, with the visit's score built per visit from the shared closed set walked in Shoot Out's own fold.
* The Marks kernel, with every seat's marks mirrored onto a shared board.
* A hand-written fold with no kernel.

## Decision Outcome
Chosen option: "Visit points kernel, closed set in the game's fold", because the kernel already books visits, totals and the open visit, and the closed set is shared state no kernel owns.

- `walkTurn` closes each hit in the shared set, scores `hits × N` and hands the kernel per-visit rules whose `dartsPerVisit` ends the visit at the dart that closes the last number. `scoreCompareOutcome` ("HIGHEST") decides the winner or a `TIE`.
- Play: `NumberBullMissPlayScreen` with four seats forwards a new `between` slot; `OpenNumbersBar` shows the open count, the visit's multiplier and the twenty numbers (closed ones dimmed), with pulse skeletons until the state folds.
- Setup reuses `createSeatOrderSetupController` (one to three guests); results reuse `StandingsSummary` with places by total, tied totals sharing a place.
- Every rule is locked (`{}`); seat floor 2, cap 4. The doc's kernel header changes from MARKS to VISIT_POINTS.

### Consequences
* Good, because nothing derived is stored: closed numbers, multipliers, hits, visit scores, totals and the winner are walked from the darts.
* Bad, because a seat's visit score depends on every earlier turn, so the fold walks all seats' turns in write order.

### Confidence
High. Engine tests cover hits in any ring, the bull and closed numbers as no hit, the fixed multiplier, the end at the last close, `wouldComplete`, a tie, rehydration and undo; play-page tests cover the readouts, the preview and standings.

### Revisit When
Bull in play, the sudden-death tiebreak, solo play or doubles is scheduled.

### Confirmation
`app/tests/modules/game/shoot-out.engine.module.test.ts`, `app/tests/lib/game/shoot-out-play.data.test.ts`, `app/tests/lib/game/shoot-out-seats.test.ts`.

## Pros and Cons of the Options
### Visit points kernel
* Good, because visits, totals and the open visit come from the shared kernel.
* Bad, because the score is built per visit rather than from a fixed rule.

### Marks kernel
* Good, because the doc named it.
* Bad, because marks are per seat and per number, and nothing in Shoot Out is either.

### Hand-written fold
* Good, because it is the most direct.
* Bad, because it re-declares what the kernel already counts.

## Evidence / More Information
Decided: 2026-12-16

* Rules: `docs/game-rules/rulesets/shoot-out.md` (How to play, Capture, Open questions).
* Code: `app/src/modules/game/shoot-out.engine.module.ts`, `app/src/lib/game/shoot-out-play.data.ts`, `app/src/components/layout/games/OpenNumbersBar.astro`.
