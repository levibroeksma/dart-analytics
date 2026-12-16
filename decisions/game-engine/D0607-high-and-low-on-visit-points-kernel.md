---
<<<<<<<< HEAD:decisions/game-engine/D0606-high-and-low-on-visit-points-kernel.md
id: D0606
========
id: D0607
>>>>>>>> origin/feat/high-and-low:decisions/game-engine/D0607-high-and-low-on-visit-points-kernel.md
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

# High and Low judges kernel visits against one shared target, re-throws after a miss, and seats two to four

## Context and Problem Statement
High and Low (`docs/game-rules/rulesets/high-and-low.md`) is "beat the last score or lose a life". Seat 1's opening visit sets the target. A later visit strictly above it beats it and becomes the new target; a visit at or below it costs a life, and the same seat throws again to set a fresh target. At zero lives a seat is out; the last seat with a life wins. The source leaves open whether a seat that loses its last life still re-throws, and whether two seats may play.

## Decision Drivers
* The doc names the VISIT_POINTS kernel and one `SHARED` stage; only the visit total decides anything.
* The owner chose (2026-12-16) "re-throw on last life, 2–4 seats".
* Knockout (D0603) already ships the shared-target rota, multi-guest setup, seat stack and standings sheet.
* Design first: the screens are drawn and approved before the PR.

## Considered Options
* Kernel visits per seat; target, lives, re-throw and rota walked in High and Low's own fold; Knockout's screens and a shared last-standing play module.
* A seat on its last life goes out at once, with no re-throw.
* Keep the source metadata's minimum of three seats, as Knockout.

## Decision Outcome
Chosen option: "kernel visits, target, lives and re-throw in the game's fold, two to four seats", because the owner chose it and it reads the source's re-throw rule without an exception.

- `judgeHighAndLowVisit` names a visit `SET` (the opening visit or a re-throw), `BEAT` (strictly above) or `MISS` (at or below; a life). After a miss the same seat throws next; a seat at zero lives throws that re-throw, then is out. The game ends at a miss that leaves one seat with a life, with no re-throw; `outPlace` ranks the others in reverse order out.
- Shared with Knockout, which moves onto them: the kernel's `foldLastStanding` (with `passToNextSeatIn`, `placedVisitSeatFields`, and `nextSeatIn`/`lastStandingOutcome` in the seat-state module), `createSeatOrderSetupController`, `LastStandingPlayScreen`, `last-standing-play.ts` (`lastStandingReadouts`, `lastStandingSeatLabels`, `placeOrdinal`, `placedSeatResult`), `lastStandingProgress`, `sharedTargetPresenter` (replay), `PlacedSeatResult`/`Standing<R>` types.
- Setup seats one to three guests; Play Again keeps the seat order. Every rule is locked (`{"lives": 3}`); seat floor 2, cap 4.

### Consequences
* Good, because nothing derived is stored: the target, lives, re-throws, outs and places are walked from the turns.
* Good, because a third last-seat-standing game reuses the play module, presenter and progress readout.
* Bad, because the re-throw that follows a last-life miss adds a visit that cannot change the outcome for the seat that throws it.

### Confidence
High. Engine tests cover the opening visit, beat, tie as a miss, the re-throw, a last-life re-throw then out, the end at the last miss with two seats left, board and keypad input, rehydration and undo; play-page and replay tests cover the captions, lives readouts and standings.

### Revisit When
The Low phase, Alternating High and Low, Ties Count or Adjusted Lives is scheduled, or a session can seat more than four.

### Confirmation
`app/tests/modules/game/high-and-low.engine.module.test.ts`, `app/tests/lib/game/high-and-low-play.data.test.ts`, `app/tests/lib/game/last-standing-play.test.ts`, `app/tests/lib/stats/replay-presenters.test.ts`.

## Pros and Cons of the Options
### Re-throw on the last life
* Good, because it follows the source's rule as written.
* Bad, because a seat already out throws one more visit.

### Out at once on the last life
* Good, because no visit is thrown by a seat that is out.
* Bad, because it adds an exception the source does not state.

### Minimum of three seats
* Good, because Knockout's setup already enforces it.
* Bad, because the owner wanted 1v1 games allowed.

## Evidence / More Information
Decided: 2026-12-16

* Rules: `docs/game-rules/rulesets/high-and-low.md` (How to play, Ends when, Capture, Open questions).
* Owner's choice in the project thread (2026-12-16): "Re-throw on last life, 2–4 seats".
* Code: `app/src/modules/game/high-and-low.engine.module.ts`, `app/src/lib/game/last-standing-play.ts`, `app/src/lib/game/high-and-low-play.data.ts`.
