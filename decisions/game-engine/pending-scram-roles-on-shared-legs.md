---
id: pending
status: accepted
date: 2026-12-18
origin: contemporaneous
original-date:
tags: [game-engine, engine, play-page, setup]
scope: repository
decision-makers: [owner, agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# Scram plays two shared legs with Stopper and Scorer roles in a hand-written fold, and ends a phase on the closing dart

## Context and Problem Statement
Scram (`docs/game-rules/rulesets/scram.md`) is a 1v1 game of two phases on one shared board of 1–20 and the bull. In each phase one seat is the Stopper, whose dart closes whatever target it lands in, and the other is the Scorer, whose dart on a still-open target scores its board score. Roles swap on a fresh board for phase 2; the higher Scorer total wins. The ruleset doc named the MARKS kernel, and left open whether the Stopper's closing dart ends the phase mid-visit.

## Decision Drivers
* The closed set belongs to the phase, not to a seat; the two seats play different rules against it.
* The owner ruled (2026-12-18): the phase ends at once on the dart that closes the last target; the rest of that visit is not thrown.
* Nothing derived is stored: closes, points, roles and the winner come from the darts.
* Design first: the screens are drawn and approved before the PR.

## Considered Options
* A hand-written fold on the dart shell: two shared `LEG` stages, roles from the phase and seat order.
* The Marks kernel, with one mark to close and the Scorer's points mirrored onto it.
* The Visit points kernel per seat, with the closed set walked beside it (as Shoot Out).

## Decision Outcome
Chosen option: "A hand-written fold on the dart shell", because no kernel owns two seats playing different rules against one board, and both kernels would have to be bent at every dart.

- `foldScramState` walks the turns: in phase p seat p-1 is the Stopper. Stopper darts close targets (any ring; either bull closes the bull) and count as stop darts; Scorer darts on open targets add their board score and the best Scorer visit is kept. The dart that closes the last target ends phase 1 (fresh board, roles swap) or the game.
- `stageFor` opens one `LEG` per phase (`leg-1`, `leg-2`), so undo and turn sequences stay per phase. `wouldComplete` is true only in phase 2 on the dart that closes the last open target.
- `scoreCompareOutcome` ("HIGHEST") on the two Scorer totals gives the winner or a `TIE`; standings share first place on a tie.
- Play: `NumberBullMissPlayScreen` (two seats) with `OpenNumbersBar`, which gains `valueExpr`/`captionExpr` props and an optional bull cell (`withBull`), showing the open count and who stops and scores. Setup is the guest-required 1v1 setup; its starter step picks the first Stopper. Results use `StandingsSummary` (Scored, Best, Stop).
- Every rule is locked (`{}`); seat floor and cap 2. The doc's kernel header changes from MARKS to HAND_WRITTEN.

### Consequences
* Good, because roles, closes, points, totals and the winner are walked from the darts; the config snapshot is empty.
* Bad, because the engine owns its own visit and phase walk instead of a shared kernel.

### Confidence
High. Engine tests cover Stopper closes in any ring and on either bull, Scorer points on open and closed targets, the mid-visit phase end, the role swap on a fresh board, the tie, `wouldComplete`, rehydration and undo across the phase boundary.

### Revisit When
Multi-Mark, Cricket-Numbers or Quick Scram, a tiebreak or more than two seats is scheduled.

### Confirmation
`app/tests/modules/game/scram.engine.module.test.ts`, `app/tests/lib/game/scram-play.data.test.ts`, `app/tests/lib/game/scram-seats.test.ts`.

## Pros and Cons of the Options
### Hand-written fold
* Good, because each role's rule is one branch of one walk.
* Bad, because it shares no kernel code.

### Marks kernel
* Good, because the doc named it.
* Bad, because marks are per seat and per number, while Scram's closes are shared and the Scorer's points are not marks.

### Visit points kernel per seat
* Good, because it books visit totals.
* Bad, because the Stopper's visits score nothing and the phase end has to cut a visit short, so the kernel would mostly be bypassed.

## Evidence / More Information
Decided: 2026-12-18

* Rules: `docs/game-rules/rulesets/scram.md` (How to play, Capture, Open questions).
* Owner's choice in the project thread (2026-12-18): "Yes, end the phase at once".
* Code: `app/src/modules/game/scram.engine.module.ts`, `app/src/lib/game/scram-seats.ts`, `app/src/lib/game/scram-play.data.ts`, `app/src/components/layout/games/OpenNumbersBar.astro`.
