---
id: pending
status: accepted
date: 2026-12-13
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

# Knockout judges kernel visits against one shared target, seats three or four, and shows them in a seat stack

## Context and Problem Statement
Knockout (`docs/game-rules/rulesets/knockout.md`) is "match or beat the target or take a strike". Seat 1's opening visit sets the target. A later visit equal to or above it survives and becomes the new target; a lower visit takes a strike and leaves the target. Three strikes and the seat is out; play passes to the next seat still in; the last seat standing wins. The source needs at least three players, and every setup screen so far seats one guest, every play screen shows at most two seats, and every results sheet compares two.

## Decision Drivers
* The doc names the VISIT_POINTS kernel and one `SHARED` stage; only the visit total decides anything.
* The owner chose (2026-12-13) three to four seats with a multi-guest setup, keeping the source's minimum of three.
* The target belongs to the game, not to a seat.
* Design first: new screens are drawn and approved before the PR (owner approved the frames 2026-12-13).

## Considered Options
* Kernel visits per seat, the shared target, strikes and the rota walked in Knockout's own fold; setup seats up to three guests; the play screen stacks every seat card under one target bar; results list standings.
* Bind to the Elimination kernel, whose rota already skips out seats.
* Allow a 1v1 game so the existing two-seat screens fit.

## Decision Outcome
Chosen option: "kernel visits, shared target in Knockout's fold, three or four seats", because the target is shared state no kernel owns, and the owner kept the three-seat minimum.

- `applyVisitPointsTurn` counts each seat's visits, open board visit and visit total; `judgeKnockoutVisit` names a visit `OPEN`, `SURVIVE` or `STRIKE`. The next seat still in throws; the game ends the moment one seat is left; `outPlace` ranks the others in reverse order out.
- Setup: `addTypedGuest(context, maxGuests)` and a `maxGuests`/`minGuests` prop chain (`LockedSetupForm` → `UserSection` → `GuestSection` → `AddGuestButton`). Start needs two or three guests and skips the two-sided starter step: seat order is the setup order, and Play Again keeps it.
- Play: `SeatedPlayScreen` takes `seatCount={4}`; `SplitScoreboard` is now the seat-morph container and the shell renders one `SplitScoreboardHalf` per seat (`SeatSlot` adds seats 3 and 4 while the session has them), with `compact` 48px waiting bars. `SharedTargetBar` shows the target above the seats.
- Results: `StandingsSummary` lists place, name and stat columns, one pulse row per seat until saved.
- Every rule is locked (`{"strikes": 3}`); seat floor 3, cap 4.

### Consequences
* Good, because nothing derived is stored: the target, strikes, outs and places are walked from the turns.
* Good, because the next three-to-four-seat game reuses the setup, seat stack and standings sheet.
* Bad, because two-seat games still use the comparison ledger, so a game seating two to four needs both results layouts.

### Confidence
High. Engine tests cover the opening visit, survive at equal, strike keeping the target, board and keypad input, a seat put out and skipped, the end when one seat is left, places, `wouldComplete`, rehydration and undo; play-page tests cover the target bar, standings and Play Again without a starter step.

### Revisit When
A session can seat more than four, or Sudden Death, Progressive, Legs or Under the Hat is scheduled.

### Confirmation
`app/tests/modules/game/knockout.engine.module.test.ts`, `app/tests/lib/game/knockout-play.data.test.ts`, `app/tests/lib/game/knockout-setup.data.test.ts`, `app/tests/lib/game/guest-list.test.ts`.

## Pros and Cons of the Options
### Kernel visits, shared target in the game's fold
* Good, because the rules read as the doc states them.
* Bad, because the rota is derived in the game rather than by a shared policy.

### Elimination kernel
* Good, because its rota already skips out seats.
* Bad, because it judges darts and per-seat lives, not visit totals against a shared target.

### 1v1 game
* Good, because the existing screens fit.
* Bad, because the source requires three players and the owner kept that minimum.

## Evidence / More Information
Decided: 2026-12-13

* Rules: `docs/game-rules/rulesets/knockout.md` (How to play, Ends when, Capture, Open questions).
* Owner's choices in the project thread (2026-12-13): "3–4 seats, multi-guest setup"; screens approved as drawn on the Darts Analytics Screens artifact (Game Screens, Designs awaiting approval).
* Code: `app/src/modules/game/knockout.engine.module.ts`, `app/src/lib/game/knockout-setup.data.ts`, `app/src/components/layout/games/SeatedPlayScreen.astro`, `SharedTargetBar.astro`, `StandingsSummary.astro`.
