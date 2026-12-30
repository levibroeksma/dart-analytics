---
id: pending
status: accepted
date: 2026-12-30
origin: contemporaneous
original-date:
tags: [frontend, layout, gameplay, tablet]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# On a tablet in landscape, a marks game shows its targets as tiles under the score

## Context and Problem Statement
Cricket, Tactics and Mickey Mouse kept the phone's landscape card on a tablet: the score in one third, the mark rows in two thirds. On a 1024 by 768 tablet the score touched the divider, the dots stood far from their targets, and Cricket's seven rows left empty space above and below.

## Decision Drivers
* The owner's rules (2026-12-27): no large empty areas, sizes in rem and relative to the container.
* The card holds 7, 9 or 12 targets, and a second seat adds its own dots.

## Considered Options
* Score on top, targets as tiles in two columns
* Score left, targets right, with tighter spacing

## Decision Outcome
Chosen option: "Score on top, targets as tiles in two columns", because the tiles share the height that is left, so any number of targets fills the card, and a tile keeps the dots beside their target. An odd last tile takes the full width. In portrait the rows stay, with larger dots next to the label.

### Consequences
* Good, because the score has the full width and cannot reach a divider.
* Good, because marks games now follow the other games, which already put their figures below the score.
* Bad, because the targets read in two columns instead of one list.
* Neutral, because a phone keeps its layout.

### Confidence
High: the owner chose this option from drawn frames.

### Revisit When
A marks game gets more than twelve targets or more than two seats.

### Confirmation
`tests/components/layout/games/phone-wide-play.test.ts` pins the tile classes, `tests/lib/ui/scoreboard-columns.test.ts` the card's rows.

## Pros and Cons of the Options
### Score on top, targets as tiles in two columns
* Good, because no empty area is left.
* Bad, because it needs its own set of utilities.

### Score left, targets right, with tighter spacing
* Good, because it is close to the phone's layout.
* Bad, because Cricket keeps empty space around its list.

## Evidence / More Information
Decided: 2026-12-30. Darts Analytics Screens artifact: `Tablet Marks.html`.
