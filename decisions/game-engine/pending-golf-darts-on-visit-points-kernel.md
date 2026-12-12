---
id: pending
status: accepted
date: 2026-12-12
origin: contemporaneous
original-date:
tags: [game-engine, engine, visit-points, visit-actions]
scope: repository
decision-makers: [agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# Golf Darts scores holes through the Visit points kernel, and a stopped visit closes there

## Context and Problem Statement
Golf Darts (`docs/game-rules/rulesets/golf-darts.md`) plays nine holes, hole n at number n. A seat throws one to three darts a hole and may stop after any of them. Only the last dart counts, in strokes by ring. The lowest total wins, and seats level on it replay hole 1 until one scores lower. The Visit points kernel closed a visit only at its dart count, so a visit stopped after one or two darts stayed open in the fold.

## Decision Drivers
* The doc names the VISIT_POINTS kernel.
* Stopping early must survive a reload: the stored turn is the only record that the seat stopped.
* The playoff adds visits for the tied seats only, and its hole must be recoverable from the turn's position.

## Considered Options
* Hand-write the fold, reading `completedAt` for stopped visits.
* Teach the kernel that a turn carrying `completedAt` is closed, whatever its dart count, and score each visit through `visitPoints` (the last dart's strokes on the visit's hole).

## Decision Outcome
Chosen option: "a closed turn closes in the kernel". `applyVisitPointsTurn` now closes a turn at `dartsPerVisit` darts, when dartless, or when it carries `completedAt`. Before this, every early close (Indy 500) also set `dartsPerVisit` to the turn's darts, so no shipped engine changes.

Stopping is the shell's `STOP` visit action (`visitActions`, as Follow the Leader): it stamps the open turn's `completedAt`, is refused before the visit's first dart, and `undo()` reopens the visit. Visit index i plays hole i + 1 for the nine holes and hole 1 after them, so playoff visits need no new fact. `golfStanding` decides the game: the single lowest nine-hole total wins; otherwise the tied seats replay hole 1 a round at a time, and the seats not tied are done. Stages are `PER_SEAT`. V1 seats two players, as Indy 500 and Gold Hunt.

The play screen gets a Stop key, shared as `StopKey.astro` with Follow the Leader. It sits in the tap pad's last row (`NumberBullMissPlayScreen stop`) and in the visual board's action row.

### Consequences
* Good, because the stroke rule rides the kernel's own `visitPoints` hook, and a reload replays a stopped visit as closed.
* Neutral, because the kernel's close rule widens for every Visit points engine. The full suite passes unchanged.
* Bad, because a 3- or 4-seat playoff takes turns from the rota's remaining-seat pool, which V1's two seats never exercise.

### Confidence
High. Engine tests cover:
* strokes by ring, other number, bull and miss
* only the last dart counting
* Stop: refused before a dart, then closing the visit, then undone
* the nine-hole win
* a playoff over two rounds
* `wouldComplete` on a dart and on Stop
* rehydration of a stopped visit

### Revisit When
Setup can seat more than two players, or a sequential playoff or a longer round is scheduled.

### Confirmation
`app/tests/modules/game/golf-darts.engine.module.test.ts`, `app/tests/modules/game/visit-points-kernel.module.test.ts`.

## Pros and Cons of the Options
### Hand-written fold
* Good, because the kernel is untouched.
* Bad, because it leaves the doc's kernel unused and repeats its visit bookkeeping.

### A closed turn closes in the kernel
* Good, because `completedAt` is already the shell's record of a resolved visit, so the kernel now agrees with the shell.
* Bad, because the change reaches every Visit points engine, so the whole suite has to prove it.

## Evidence / More Information
Decided: 2026-12-12

* Rules: `docs/game-rules/rulesets/golf-darts.md` (How to play, Tie playoff, Capture).
* Pattern: Follow the Leader's `STOP` visit action (D509).
