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

# Neighbours folds each dart's marks from the ring and the stored picks

## Context and Problem Statement

Neighbours (`docs/game-rules/rulesets/neighbours.md`) is a 23-target card: 1–20, the Red Bull, the Green Bull and Triple 20. A Double on an open number also marks one neighbour the player chooses; a Treble marks both. A Red Bull marks two numbers of the player's choice and pays two extra throws; a Green Bull marks one and pays one. The engine needs to know where a choice comes from, how a visit closes, and when the game ends.

## Decision Drivers

- Marks, extra throws and the winner are derived from stored facts.
- The player's choice is a fact the board cannot reproduce, so it is stored on the dart ([pending:dart-picks]).
- The visual board keeps its full size.

## Considered Options

- Fold the marks from the ring and the stored picks; the play page holds a dart until its picks are tapped.
- Pick automatically (lowest open neighbour, first open numbers).
- Record only the ring and drop the bull and Double choices.

## Decision Outcome

Chosen option: "Fold the marks from the ring and the stored picks".

- Hand-written on the dart shell through the shared dart walk over one `SHARED` stage. A visit is three throws plus the bulls' extras; it then passes to the next seat. One to four seats; solo allowed.
- A dart's picks are kept only when they are open options for that dart. When the options do not exceed the picks owed, the engine takes them all and the play page sends them without asking.
- A dart on a number already marked confers nothing. Triple 20 marks its target on any Triple 20. The bulls pay their extra throws even when already marked.
- The 23rd target ends the game at once; the first full card wins.
- The play page holds a dart that owes a choice and offers the options on the scorecard in the thrower's seat card; tapping enough of them records the dart.

### Consequences

- Good, because every mark is derived on read and a replay refolds the game.
- Good, because the board keeps its full size.
- Bad, because a dart that owes a choice takes one more tap.

### Confidence

High. The engine and play-data tests cover singles, Doubles with and without a choice, Trebles, both bulls, Triple 20, the visit pass, the full card and refolding.

### Revisit When

A ruleset variant scores points per target or lets a marked number confer a neighbour.

### Confirmation

`app/tests/modules/game/neighbours.engine.module.test.ts`, `app/tests/lib/game/neighbours-play.data.test.ts`.

## Pros and Cons of the Options

### Fold from ring and stored picks

- Good, because it matches the source and stores what happened.
- Bad, because it needs a picks table.

### Automatic picks

- Good, because no extra taps and no schema change.
- Bad, because it removes the game's one decision.

### Ring only

- Good, because no schema change.
- Bad, because the card is no longer the game described.

## Evidence / More Information

Decided: 2026-12-23

- Rules: `docs/game-rules/rulesets/neighbours.md` (Turn, Capture).
- Code: `app/src/modules/game/neighbours.engine.module.ts`, `app/src/lib/game/neighbours-play.data.ts`, `app/src/components/layout/games/NeighboursCard.astro`.
