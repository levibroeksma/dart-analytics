---
id: pending
status: accepted
date: 2026-12-18
origin: contemporaneous
original-date:
tags: [game-engine, engine, track, play-page, setup]
scope: repository
decision-makers: [owner, agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# Steeplechase runs each seat's course on the Track kernel, ends a visit at its clearing dart, and is board-only

## Context and Problem Statement
Steeplechase (`docs/game-rules/rulesets/steeplechase.md`) is a race round the board clockwise from 20, then the inner bull. A seat clears one segment per visit (the inner single; the treble on the fences 13, 17, 8 and 5), goes out after three visits in a row without a clear, and the first seat to finish wins at once. The doc left open whether darts after the clearing dart are thrown and recorded.

## Decision Drivers
* Every seat walks its own copy of one path, which is the Track kernel's shape (Around the Clock).
* The inner single band decides a clear, which keypad capture cannot record.
* The owner chose (2026-12-18) that the clearing dart ends the visit.
* Design first: the screens are drawn and approved before the PR.

## Considered Options
* Track kernel per seat, the visit closing on its clearing dart.
* Track kernel per seat, every visit three darts with the darts after a clear recorded as plain facts.
* The Elimination kernel, with stalls as lives.

## Decision Outcome
Chosen option: "Track kernel, the visit closes on its clearing dart", because the owner picked it and the kernel's `closeOnHitOrAfter(3)` already expresses it.

- `TrackRules`: `pathTarget` over the course, `isSteeplechaseClear` (inner single, treble on a fence, inner bull on the bull), `noPoints`, and a visit close that advances on a clear (`advanceToEnd` finishes past the bull) and counts stalls, the third putting the seat out.
- `PER_SEAT` stages; the rota is the next seat still in after the last thrower (`nextSeatIn`), since `activeSeat`'s lockstep count breaks once a seat of three or four drops. A lone seat plays on.
- Outcome: the finisher wins at once; if every seat falls, the furthest wins (`rankSteeplechaseSeats`: position, then still in before out, then later out). No tie.
- Board capture only (`ANALYTICS` + `VISUAL_BOARD`, `createBandedBoardValidator`), as Bowling Darts.
- Play: `NumberBullMissPlayScreen` with four seats and a new `CourseBar` in its `between` slot (the thrower's segment, what clears it, the 21-segment course lit cleared/current/ahead, pulse skeletons until the state folds). Setup reuses `createSeatOrderSetupController`; results reuse `StandingsSummary` (Reached, Status, Visits).

### Consequences
* Good, because nothing derived is stored: positions, stalls, outs, the winner and the ranking are folded from the darts.
* Bad, because the game cannot be played on the keypad until Relaxed Singles (V2+).

### Confidence
High. Engine tests cover the clearing zones, the visit ending on a clear, stalls and outs, the rota passing over a fallen seat of three, the lone seat, the finish and `wouldComplete`; play-page tests cover the readouts, preview and standings.

### Revisit When
Relaxed Singles, other fences or visit limits, or more than four seats are scheduled.

### Confirmation
`app/tests/modules/game/steeplechase.engine.module.test.ts`, `app/tests/lib/game/steeplechase-play.data.test.ts`, `app/tests/lib/game/steeplechase-seats.test.ts`.

## Pros and Cons of the Options
### Clearing dart ends the visit
* Good, because no dart that cannot count is asked for.
* Bad, because the stored visit is shorter than the source's three darts.

### Record darts after a clear
* Good, because it matches the source's tips.
* Bad, because those darts do nothing and cost taps.

### Elimination kernel
* Good, because outs are its subject.
* Bad, because each seat's own path is what Track already folds.

## Evidence / More Information
Decided: 2026-12-18

* Rules: `docs/game-rules/rulesets/steeplechase.md` (How to play, Ends when, Result, Capture, Open questions).
* Owner's choice in the project thread (2026-12-18): "Clearing dart ends the visit".
* Code: `app/src/modules/game/steeplechase.engine.module.ts`, `app/src/lib/game/steeplechase-seats.ts`, `app/src/lib/game/steeplechase-play.data.ts`, `app/src/components/layout/games/CourseBar.astro`.
