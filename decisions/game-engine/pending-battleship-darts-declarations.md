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

# Battleship Darts folds the defender's declared calls and trusts them, capped per ship type

## Context and Problem Statement

Battleship Darts (`docs/game-rules/rulesets/battleship-darts.md`) hides each fleet on paper: the board cannot tell whether a dart hit a ship. The defender calls every dart a miss, a hit or a hit and sunk, naming the ship. The engine needs to know where that call comes from, how far to trust it, and when the game ends.

## Decision Drivers

- Sinks, hits and the winner must be derived from stored facts.
- The call is a fact nothing else reproduces, so it is stored on the dart ([pending:dart-declared-result]).
- The visual board keeps its full size.

## Considered Options

- Fold the declared call, trusting the defender, capped per ship type.
- Let the app place each fleet and judge hits from the landing point.
- Store only sinks, as a seat counter.

## Decision Outcome

Chosen option: "Fold the declared call, trusting the defender, capped per ship type", the ruleset's paper reading.

- Hand-written on the dart shell through the shared dart walk over one `SHARED` stage, three-dart visits, seats alternating. No intent is stored.
- Each dart carries `declaredResultKey`. A dart off the grid (miss or either bull) counts as a miss whatever the call. A call on a ship type whose ships are all sunk counts as a miss.
- The fleet is a Carrier (5), a Frigate (4), a Cruiser (3), two Destroyers (2) and three Submarines (1): eight ships. The eighth sink ends the game at once.
- The play page taps a ship chip once for a hit and twice for a hit and sunk before the board tap; with no ship tapped the dart is a miss. The fleet chips sit in the thrower's seat card, as Bowls Darts' end.
- Capture is the visual board only, with banded singles, because a grid square is a number and a ring.

### Consequences

- Good, because every sink is derived on read from stored calls, and a replay refolds the game.
- Good, because the board keeps its full size.
- Bad, because the app cannot catch a wrong call: it trusts the defender, as the paper game does.

### Confidence

High. The engine tests cover misses, hits, sinks, the per-type cap, the bull, the eighth sink and refolding.

### Revisit When

The app places fleets itself, or a large/small single reading other than inner = small is wanted.

### Confirmation

`app/tests/modules/game/battleship-darts.engine.module.test.ts`, `app/tests/lib/game/battleship-darts-play.data.test.ts`.

## Pros and Cons of the Options

### Fold declared calls

- Good, because it matches the source and stores what happened.
- Bad, because it depends on an honest defender.

### App-placed fleets

- Good, because hits are judged by the app.
- Bad, because it changes the game: the fleet is no longer hidden from the app's user, and placement needs its own screens.

### Sink counter only

- Good, because no schema change.
- Bad, because hits and which ship was sunk are lost, so a replay cannot rebuild the fleet.

## Evidence / More Information

Decided: 2026-12-23

- Rules: `docs/game-rules/rulesets/battleship-darts.md` (Turn, Capture, Open questions).
- Code: `app/src/modules/game/battleship-darts.engine.module.ts`, `app/src/lib/game/battleship-darts-play.data.ts`, `app/src/components/layout/games/BattleshipFleet.astro`.
