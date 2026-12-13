---
id: pending
status: accepted
date: 2026-12-13
origin: contemporaneous
original-date:
tags: [game-engine, engine, visit-points, play-page]
scope: repository
decision-makers: [agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# Overs judges kernel visits against each seat's own target, with rounds walked in its own fold

## Context and Problem Statement
Overs (`docs/game-rules/rulesets/overs.md`) is "beat your own last visit or lose a life". A seat's first visit sets its target. A later visit strictly above the target beats it; equal or below fails and costs a life. Either way the total becomes the new target. Three lives, out at none. Whether the game is over is judged at the end of a round: the last seat with a life wins, and if every seat still in loses its last life in the same round, each gets one back. Capture is a keypad visit total or board darts, as Gotcha.

## Decision Drivers
* The doc names the VISIT_POINTS kernel and one `SHARED` stage.
* Rounds skip seats that are out, which the shared rota (`activeSeat`) does not.
* The end of a round decides outs and the revival, so a seat on no lives mid-round is still in it.
* Gotcha's play page would be copied a second time for the keypad-or-board input.

## Considered Options
* Fold every turn through the kernel per seat, and walk targets, lives and rounds in Overs' own fold, deriving the active seat from the round.
* Bind to the Elimination kernel, which owns a rota that skips out seats.

## Decision Outcome
Chosen option: "kernel visits, rounds in Overs' own fold", because only the visit total decides anything and the Elimination kernel puts a seat out the moment its lives reach 0, while Overs waits for the round's end.

- `applyVisitPointsTurn` counts each seat's visits, its open board visit and the visit total; `judgeOversVisit` names the visit `OPEN`, `BEAT` or `FAIL`.
- A round closes once every seat still in has thrown; `closeRound` revives every seat when all fell, else puts the fallen out in order. One seat left wins.
- `oversVisitEndsGame` gives `wouldComplete` for a keypad total or the closing board dart.
- Shared: `keypadVisitInput` (visit-points kernel) for the keypad half of Gotcha and Overs, and `keypadSeatRacePlay` (`keypad-seat-play.ts`) for their whole play page.
- V1 seats two (setup seats one guest); every rule is locked (`{"lives": 3}`).

### Consequences
* Good, because nothing derived is stored: targets, lives, rounds and outs are walked from the turns.
* Good, because Gotcha and Overs share one keypad play page and one keypad input instead of two copies.
* Bad, because the round walk lives in the game module rather than a shared policy, until a second game needs it.

### Confidence
High. Engine tests cover the opening visit, beat and fail with the lower target, board and keypad input, a game ending at a round's end, the revival, a seat skipped once out (three seats), `wouldComplete`, rehydration and undo.

### Revisit When
Setup can seat more than two players, or Unders, Random Target or Adjusted Lives is scheduled.

### Confirmation
`app/tests/modules/game/overs.engine.module.test.ts`, `app/tests/lib/game/overs-play.data.test.ts`, `app/tests/lib/game/gotcha-play.data.test.ts`.

## Pros and Cons of the Options
### Kernel visits, rounds in the game's fold
* Good, because the round-end rules read as the doc states them.
* Bad, because the active seat is derived in the game rather than by the shared rota.

### Elimination kernel
* Good, because its rota already skips out seats.
* Bad, because it puts a seat out mid-round, which breaks the revival, and it judges darts rather than visit totals.

## Evidence / More Information
Decided: 2026-12-13

* Rules: `docs/game-rules/rulesets/overs.md` (How to play, Ends when, Capture).
* Built under the owner's standing request to build every described but unbuilt ruleset.
* Code: `app/src/modules/game/overs.engine.module.ts`, `app/src/modules/game/visit-points-kernel.module.ts` (`keypadVisitInput`), `app/src/lib/game/keypad-seat-play.ts`.
