---
id: pending
status: accepted
date: 2026-12-23
origin: contemporaneous
original-date:
tags: [game-engine, engine, play-page]
scope: repository
decision-makers: [owner, agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# Snooker Darts logs a break as one turn and takes the colour call as the dart's declared intent

## Context and Problem Statement

Snooker Darts (`docs/game-rules/rulesets/snooker-darts.md`) is a frame of snooker on the board: pot a red, call a colour, pot it, and keep the table while potting; a miss pays the opponent the higher of 4 or the ball's value. The engine needs a turn shape for a break of up to 36 darts, and a way for the call, made before the dart, to reach the stored fact.

## Decision Drivers

- Pots, fouls, breaks and the winner must be derived from stored darts.
- The call must be stored, because a missed colour's foul depends on it ([pending:dart-intent-number-without-ring]).
- The visual board keeps its full size.

## Considered Options

- A turn is a break; the call rides on the dart as a declared intent.
- A turn is one dart; the call is engine state set by a separate action.
- Three-dart visits as other games.

## Decision Outcome

Chosen option: "A turn is a break; the call rides on the dart as a declared intent", the ruleset's V1 reading of a turn.

- Hand-written on the dart shell through the shared dart walk over one `SHARED` stage. A pot keeps the turn open; the miss that ends the break closes it.
- `DartObservation` gains an optional `intent`: the aim the thrower declared, which the shell stores over the engine's own. The play page sends the tapped colour with the next dart and holds a colour dart until a colour is called.
- In the final colours the engine's own intent is the fixed colour, number only; a red attempt stores no intent.
- `dartWalkSpec`'s `intent` may read the state.
- Fouls pay the higher of 4 or the ball aimed at. The colour after the last red is played as usual, then the final colours start at yellow. Equal totals are a tie.
- The table (reds left, colour chips to call, caption) sits in the thrower's seat card, as Bowls Darts' end.

### Consequences

- Good, because every pot and foul is derived on read, and the call is the stored intent.
- Good, because the board keeps its full size.
- Bad, because a turn can hold up to 36 darts, so the validator's cap is 36.

### Confidence

High. The engine tests cover pots, calls, every foul case, the last red, the final colours, a tie and refolding.

### Revisit When

Match play, the respotted-black tiebreak or Simplified Snooker is built.

### Confirmation

`app/tests/modules/game/snooker-darts.engine.module.test.ts`, `app/tests/lib/game/snooker-darts-play.data.test.ts`, `app/tests/modules/game/dart-engine-shell.module.test.ts`.

## Pros and Cons of the Options

### Break as one turn, call on the dart

- Good, because the call is stored exactly where the foul needs it.
- Bad, because a turn is long.

### One-dart turns with a call action

- Good, because turns are short.
- Bad, because the call would not be a fact of its own and would be lost on refold.

### Three-dart visits

- Good, because the shared visit tools apply.
- Bad, because the source keeps the table while potting, not for three darts.

## Evidence / More Information

Decided: 2026-12-23

- Rules: `docs/game-rules/rulesets/snooker-darts.md` (Turn and break, Capture, Open questions).
- Code: `app/src/modules/game/snooker-darts.engine.module.ts`, `app/src/lib/game/snooker-darts-play.data.ts`, `app/src/components/layout/games/SnookerSeatTable.astro`.
