---
id: D0616
status: superseded
date: 2026-12-27
origin: contemporaneous
original-date:
tags: [game-engine, engine, track, play-page, setup]
scope: repository
decision-makers: [owner, agent]
consulted: []
informed: [owner]
supersedes:
superseded-by: D0687
---

# Mulligan walks each seat's six numbers and the bull on the Track kernel, a close carrying the visit's next darts to the next number

## Context and Problem Statement
Mulligan (`docs/game-rules/rulesets/mulligan.md`) is a race down a list of six numbers set at setup, then the bull: only a treble of the current number is a mark, three marks close it, and either bull after all six wins at once. The doc names the Marks kernel and left open whether darts after a mid-visit close count toward the next number.

## Decision Drivers
* Every seat walks its own copy of one ordered list, and a mark only counts on the current target: the Track kernel's shape (Around the Clock), not Marks' free choice of objectives.
* A mark is read off each dart's ring, so the visit total (`QUICK_SCORE`) cannot carry the game.
* The owner chose (2026-12-18) that darts after a close count toward the next number.
* Design first: the screens are drawn and approved before the PR.

## Considered Options
* Track kernel per seat, each dart judged against the target current when thrown.
* Track kernel per seat, a close ending the visit.
* The Marks kernel with an ordered-objective rule.

## Decision Outcome
Chosen option: "Track kernel, each dart judged against the target current when thrown", because the owner picked that reading and the kernel's per-dart `onDart` policy expresses it without a new kernel rule.

- `TrackRules` built per config: `pathTarget` over the six numbers then the bull, `isMulliganMark` (treble of the number, either bull on the bull), `noPoints`, an `onDart` that counts marks (the third moves the target on at once; a bull mark finishes the seat) and a visit of three darts that a finish ends.
- `PER_SEAT` stages, the lockstep `activeSeat` rota (no seat drops out). The first seat to hit the bull wins at once; later seats get no last visit.
- Setup: the six numbers in six selects, prefilled 20 down to 15 and sent as `numbers`; `MulliganConfig` refuses a repeated number (refinement contract). Two to four seats in setup order (`createSeatOrderSetupController`).
- Capture: `RECREATIONAL` + `DETAILED_DARTS` and `ANALYTICS` + `VISUAL_BOARD` (`createThreeDartValidator`), as Shoot Out.
- Play: `NumberBullMissPlayScreen` with four seats and a new `MarksLadderBar` in its `between` slot (the thrower's target and what marks it over the six numbers and the bull, each with three mark pips, pulse skeletons until the state folds). Results reuse `StandingsSummary` (Closed, Marks, Rate).

### Consequences
* Good, because nothing derived is stored: marks, closes, the current target and the winner are folded from the darts and the configured list.
* Bad, because the doc's kernel header changes from MARKS to TRACK.

### Confidence
High. Engine tests cover the mark rule, marks carrying between visits, a close mid-visit moving the next darts on, the bull finish mid-visit and `wouldComplete`; play-page tests cover the ladder, readouts, preview and standings.

### Revisit When
Free-Order Mulligan, Handicap Mulligan, number picking or match play are scheduled.

### Confirmation
`app/tests/modules/game/mulligan.engine.module.test.ts`, `app/tests/lib/game/mulligan-play.data.test.ts`, `app/tests/lib/game/mulligan-seats.test.ts`, `app/tests/lib/game/mulligan-setup.data.test.ts`.

## Pros and Cons of the Options
### Darts after a close count on the next number
* Good, because it is the ruleset's own V1 reading and every thrown dart is judged.
* Bad, because a close on the first dart gives that visit two darts at the next number, which the source's bull tip may not intend.

### A close ends the visit
* Good, because each number starts on a fresh visit.
* Bad, because it stores shorter visits than the source's three darts.

### Marks kernel
* Good, because the source calls Mulligan a Cricket variant.
* Bad, because the Marks kernel lets a dart mark any open objective, while Mulligan marks only the current one in a fixed order.

## Evidence / More Information
Decided: 2026-12-18

* Rules: `docs/game-rules/rulesets/mulligan.md` (Progress, Finishing, Result, Capture, Open questions).
* Owner's choice in the project thread (2026-12-18): "Yes, they count on the next number".
* Code: `app/src/modules/game/mulligan.engine.module.ts`, `app/src/lib/game/mulligan-seats.ts`, `app/src/lib/game/mulligan-play.data.ts`, `app/src/components/layout/games/MarksLadderBar.astro`.
