---
id: pending
status: accepted
date: 2026-12-27
origin: contemporaneous
original-date:
tags: [frontend, layout, tablet, landscape]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# The Games list in columns gives each column its own card

## Context and Problem Statement
The Games page got a tablet layout (D0672 left it on the phone layout), with room for two or three columns of games. On a phone on its side (D0678) the two columns shared one glass card. A tap throws the row's dart to the right, so from any column but the last it flew over the next game.

## Decision Drivers
* The dart must leave its card, not cross another game (owner, 2026-12-27).
* Nothing moves when tags or an open game load.
* The filter and the sort order keep working without a second list per column.

## Considered Options
* One card per column, drawn behind one grid of rows
* All columns in one card
* A list per column, split in Alpine

## Decision Outcome
Chosen option: "One card per column, drawn behind one grid of rows", because the rows stay one list, so filtering, sorting and reading order do not change. `CatalogRows.astro` holds the column cards and `catalog-columns` lays them out: two on a phone on its side and on a tablet, three from 70.5rem wide. A list shorter than the columns shows only the cards it needs, and a row clips its dart at its card's edge while it is thrown. On a tablet the mode tag stands beside the title, the open game keeps its room when there is none, and a `split` sheet opens as a window in the middle of the screen.

### Consequences
* Good, because the throw looks the same in every column.
* Bad, because the last card of a group has empty room when the games do not divide evenly.
* Neutral, because `THREE_TAG_CARDS` repeats a fact of the tag seed to reserve the second line of tags; a test compares the two.

### Confidence
High: the owner approved the drawn frames.

### Revisit When
A list needs more than three columns.

### Confirmation
`tests/components/layout/games-tablet.test.ts` pins the opt-in, the cards, the clip and the reserved room; `games-visibility.test.ts` compares `THREE_TAG_CARDS` with the seed.

## Pros and Cons of the Options
### One card per column, drawn behind one grid of rows
* Good, because one list serves every width.
* Bad, because the cards of a group are always equally high.

### All columns in one card
* Good, because it needs no extra elements.
* Bad, because the owner rejected it: the dart flies over the next column.

### A list per column, split in Alpine
* Good, because each card fits its own games.
* Bad, because the split depends on the width, the filter and the order, and would run after the page shows.

## Evidence / More Information
Decided: 2026-12-27. Design System artifact: `Tablet Games.html`.
