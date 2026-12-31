---
id: pending
status: accepted
date: 2026-12-31
origin: contemporaneous
original-date:
tags: [frontend, layout, profile, tablet, landscape]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# The player name on Profile stands on a full-width panel of dark glass

## Context and Problem Statement
The player name and stats line on Profile stood directly on the page backdrop. The bright rings of the dartboard ran through the text, worst on a tablet, where the row lies over the board.

## Decision Drivers
* The owner could not read the text on a tablet and asked for a background (2026-12-30).
* The plain `glass` of the cards lets the blue of the board through; small text needs a darker ground.

## Considered Options
* Full width: a card on a phone, a pill up to the log-out button beside the title
* A pill as wide as its text
* Status quo: text on the backdrop

## Decision Outcome
Chosen option: "Full width: a card on a phone, a pill up to the log-out button beside the title", because the owner chose it from the drawn designs. The panel is `glass-raised` over `bg-black/60`. On a phone on its side and on a tablet the pill is as high as the log-out button.

### Consequences
* Good, because the board no longer shows through as sharp lines behind the text.
* Bad, because the cards below start 0.875rem lower on a phone and 0.5rem lower on a phone on its side.

### Confidence
High: the owner chose it from frames of every screen size, and the build matches them.

### Revisit When
The backdrop changes, or other text has to stand directly on it.

### Confirmation
`tests/lib/ui/brand-tokens.test.ts` pins the panel, its height and the room for the log-out button.

## Pros and Cons of the Options
### Full width: a card on a phone, a pill up to the log-out button beside the title
* Good, because on a phone it lines up with the cards below.
* Bad, because it covers more of the board.

### A pill as wide as its text
* Good, because more of the board stays visible.
* Bad, because its width changes with the name.

### Status quo
* Good, because nothing covers the board.
* Bad, because the text is hard to read.

## Evidence / More Information
Decided: 2026-12-31. Relates to D0678, D0685.
