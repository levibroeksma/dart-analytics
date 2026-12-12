---
id: pending
status: accepted
date: 2026-12-12
origin: contemporaneous
original-date:
tags: [game-engine, engine, elimination, config]
scope: repository
decision-makers: [agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# Warfare rides the Elimination kernel, and its config stores the player's army

## Context and Problem Statement
Warfare (`docs/game-rules/rulesets/warfare.md`) splits the board into a top and a bottom army of ten numbers. A hit on a live soldier eliminates it (friendly fire included), and the army that loses its last soldier loses at once. The rules doc names the MARKS kernel and gives the army choice to seat 1, as a new per-seat field projected through `composeSeatFacts`. Play Again re-seats the starter first and resends the same config.

## Decision Drivers
* One dart changes another seat's state, and the game ends mid-visit.
* The army choice must survive Play Again, which reorders seats.
* `SeatFact` has no per-seat config field, and adding one touches the session service.

## Considered Options
* MARKS objectives per seat, with an army field on `SeatFact`.
* The Elimination kernel as a race, with live soldiers in seat `ext`, and the config storing `player_army`, the army of the PLAYER seat.

## Decision Outcome
Chosen option: "Elimination race, `player_army` in config". `onDart` already sees every seat, so one dart can remove an enemy soldier or the thrower's own. `decidedWinner` names the other side once an army is empty.

The config stores `player_army` (`TOP` or `BOTTOM`), chosen with a select at setup. The PLAYER seat holds that army, or seat 0 when no seat is a PLAYER, and the other seat holds the other half. Because the army is tied to the PLAYER rather than to seat order, Play Again keeps each person's army however the seats are reordered.

This replaces the doc's "seat 1 picks". The setup user is the one choosing, which is the same person in V1's one-guest sessions.

### Consequences
* Good, because no new `SeatFact` field or session-service change is needed.
* Neutral, because the doc's kernel header moves from MARKS to ELIMINATION.
* Bad, because a session with no PLAYER seat (none in V1) falls back to seat 0 holding the chosen army.

### Confidence
High. Engine tests cover:
* the army assignment in both seat orders
* takes and friendly fire in any ring
* bulls, misses and eliminated numbers
* the win on the enemy's last soldier mid-visit
* the loss to your own last soldier
* the fold from facts

### Revisit When
Team Warfare or a per-seat config field on `SeatFact` is built.

### Confirmation
`app/tests/modules/game/warfare.engine.module.test.ts`.

## Pros and Cons of the Options
### MARKS with a seat field
* Good, because it matches the doc's first guess.
* Bad, because a mark here removes another seat's objective, which the MARKS kernel does not model, and the seat field is new plumbing.

### Elimination race with `player_army`
* Good, because the hooks exist and the choice survives Play Again.
* Bad, because the army belongs to a participant type, not to a seat.

## Evidence / More Information
Decided: 2026-12-12

* Rules: `docs/game-rules/rulesets/warfare.md` (Config & presets, Eliminating soldiers, Finishing, Capture).
