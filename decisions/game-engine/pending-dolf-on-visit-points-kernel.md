---
id: pending
status: accepted
date: 2026-12-12
origin: contemporaneous
original-date:
tags: [game-engine, engine, visit-points, validator]
scope: repository
decision-makers: [agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# DOLF folds holes through the Visit points kernel, with an open-ended visit closed by its counted darts

## Context and Problem Statement
DOLF (`docs/game-rules/rulesets/dolf.md`) is golf on the dartboard: twenty holes, hole n at number n, par 0. Each counted dart scores against the hole's number (treble −2, double −1, either single 0, any other dart +1). An inner bull scores 0 and earns two extra darts, which stack; an outer bull is thrown again and uses no counted dart. Lowest total wins; a level lowest total is a tie with no winner. A visit can therefore hold any number of darts, which no shipped game has done, and the doc left open how such a hole is entered.

## Decision Drivers
* The doc names the VISIT_POINTS kernel and `PER_SEAT` stages.
* A visit has no dart count that closes it; only the hole's counted darts do.
* The doc's own V1 readings: either single band is par (so the keypad's unbanded `SINGLE` plays), an off-board dart is a bogey, an outer bull is stored as a dart row scoring nothing, a tie stays a tie.
* Rule of three: Golf Darts already computes a preview from the thrower's hole.

## Considered Options
* Fold each hole as a kernel visit with an open-ended dart count, closed by the spec's `isVisitOpen` once no counted dart is left.
* Split a hole into three-dart turns, carrying bonus darts into extra turns.

## Decision Outcome
Chosen option: "each hole a kernel visit with an open-ended dart count", because the kernel already closes a turn that carries `completedAt` before its dart count (Golf Darts), so one turn per hole keeps a hole one fact and the hole's position its number.

- `walkDolfHole` names each dart, adds the bonus darts and says when the hole is done; `isVisitOpen` uses it, so the shell stamps `completedAt` on the last counted dart.
- `visitPoints` is the hole score; the outcome is `roundsOutcome` over 20 visits on the negated total (lowest wins, equal lowest is `TIE`).
- The validator is the shared three-dart validator with no upper bound on a turn's darts, under RECREATIONAL + DETAILED_DARTS and ANALYTICS + VISUAL_BOARD.
- The play screen's three-dart preview strip shows a longer visit's last three darts (`playPreviewSegments`), and `previewHit` now receives the thrower's visit index (Golf Darts and DOLF judge a dart against the hole).
- V1 seats two (setup seats one guest); every rule is locked (`{"holes": 20}`).

### Consequences
* Good, because a hole is one turn whatever its bonus darts, and nothing derived is stored.
* Good, because Golf Darts drops its own preview method for the shared `previewHit`.
* Bad, because a visit's preview strip hides darts before its last three.

### Confidence
High. Engine tests cover dart names, stacked bonus darts, the outer-bull re-throw, a hole closing and passing the turn, the twenty-hole win, the tie, `wouldComplete` (a bonus dart does not complete), undo and rehydration.

### Revisit When
Setup can seat more than two players, Hooves becomes capturable, or a 9-hole variant is scheduled.

### Confirmation
`app/tests/modules/game/dolf.engine.module.test.ts`, `app/tests/lib/game/dolf-play.data.test.ts`, `app/tests/lib/game/play-lifecycle.test.ts`.

## Pros and Cons of the Options
### One open-ended visit per hole
* Good, because the hole's number is the seat's visit index, as the doc's capture section says.
* Bad, because the shared three-dart preview strip cannot show every dart of a long visit.

### Three-dart turns with carried bonus darts
* Good, because every turn stays at most three darts.
* Bad, because a hole's number would no longer follow from the visit index, and the fold would have to rejoin turns into holes.

## Evidence / More Information
Decided: 2026-12-12

* Rules: `docs/game-rules/rulesets/dolf.md` (How to play, Capture, Open questions).
* Built under the owner's standing request to build every described but unbuilt ruleset.
* Code: `app/src/modules/game/dolf.engine.module.ts`, `app/src/lib/game/seat-race-play.ts` (`previewHit`), `app/src/lib/game/play-lifecycle.ts` (`playPreviewSegments`).
