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

# Games in columns are equally high and a card ends at its last game

## Context and Problem Statement
D0679 gave each column of games its own card. The rows took the height of their own tags and caption, so games differed in height, the tags did not stand at the bottom, and a column with fewer games had an empty area below its last one. The owner rejected all three on a tablet.

## Decision Drivers
* All games have the same size at all times (owner, 2026-12-27).
* The tags stand at the bottom of the game.
* A card fits its content; no empty area below the last game.
* Nothing moves when the tags load.

## Considered Options
* One row height per column width, and the number of shown games bound for the column ends
* Equal rows per group only
* A fixed row height

## Decision Outcome
Chosen option: "One row height per column width, and the number of shown games bound for the column ends", because it is the only one that keeps the games equal across groups while a longer text can still grow its group. `catalog-columns` sets `--row-room` in rem for the tallest game at that width and shares any extra height evenly. The page binds `--count`; CSS derives each column's last row from it, so the number of columns stays a CSS matter.

### Consequences
* Good, because the row height no longer depends on the tags, so nothing resizes when they load.
* Bad, because `--row-room` is measured: a new game with a longer caption or more tags can need more room, and then only its own group grows.
* Neutral, because `THREE_TAG_CARDS` now sizes the tag placeholders instead of reserving a line.

### Confidence
High: measured at 30 screen sizes, before and after the tags load.

### Revisit When
A game's caption or tags outgrow `--row-room`, or a list needs more than three columns.

### Confirmation
`tests/components/layout/games-tablet.test.ts` pins the row height, the tags' place and the column ends; `games-index.data.test.ts` covers the count.

## Pros and Cons of the Options
### One row height per column width, and the number of shown games bound for the column ends
* Good, because every group looks the same.
* Bad, because the heights must be measured per width.

### Equal rows per group only
* Good, because nothing is measured.
* Bad, because groups still differ from each other and resize when the tags load.

### A fixed row height
* Good, because it is simplest.
* Bad, because a longer text would be cut off.

## Evidence / More Information
Decided: 2026-12-27. Follows D0679, which keeps its chosen option.
