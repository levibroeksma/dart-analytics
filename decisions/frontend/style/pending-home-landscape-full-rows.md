---
id: pending
status: accepted
date: 2026-12-27
origin: contemporaneous
original-date:
tags: [frontend, layout, home, landscape]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# On a phone on its side, Home shows the career tiles and an open game as full-width rows

## Context and Problem Statement
D0678 kept an 11rem row on Home for an open game, with the career tiles stacked beside it, so that nothing moved without a game. Without a game the left half of that row was empty, in the middle of the first screen.

## Decision Drivers
* The owner asked for the three tiles in one row over the full width, with less empty space (2026-12-27).
* What stands above an open game may not move when it loads.

## Considered Options
* Tiles in a full-width row, an open game in its own row below them
* Tiles in a full-width row, with a row always kept free for an open game
* Status quo: tiles stacked beside the row kept for an open game

## Decision Outcome
Chosen option: "Tiles in a full-width row, an open game in its own row below them", because it is the only one without an empty area. The average, the schedule and the tiles keep fixed cells. The open game's card puts its button beside the game, so it fits on the first screen. The other pages of D0678 are unchanged.

### Consequences
* Good, because the charts start on the first screen when no game is open.
* Bad, because the two charts move down when an open game loads, as they do in portrait.

### Confidence
Medium: the owner asked for the tile row; the place of an open game follows from it and was not drawn first.

### Revisit When
The owner wants an open game elsewhere on this screen.

### Confirmation
`tests/components/layout/phone-wide-main-pages.test.ts` pins the cells and the three columns.

## Pros and Cons of the Options
### Tiles in a full-width row, an open game in its own row below them
* Good, because every row is filled.
* Bad, because the charts move when a game loads.

### Tiles in a full-width row, with a row always kept free for an open game
* Good, because nothing moves.
* Bad, because a whole row is empty without a game.

### Status quo
* Good, because nothing moves.
* Bad, because half a row is empty without a game.

## Evidence / More Information
Decided: 2026-12-27. Relates to D0678.
