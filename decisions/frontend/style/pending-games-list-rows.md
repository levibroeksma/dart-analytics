---
id: pending
status: accepted
date: 2026-12-11
origin: contemporaneous
original-date:
tags: [frontend, games, design-sync, component]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Games lists its games as grouped rows with a compact resume card

## Context and Problem Statement
The Design System's Games screen (`Games.dc.html`) draws each group as one glass card of divided rows (title, caption, a rotated accent dart) and pins a one-row "In progress" card with a Resume button above them. Production rendered a grid of full catalog cards over artwork and the three-card resume deck from Home (D0456). The design drops the tags and difficulty meter the app shows on every game.

## Decision Drivers
* The design is leading for every screen.
* Tags and difficulty are real catalog data the player uses to choose a game.

## Considered Options
* Design rows, keep tags and difficulty on each row
* Design rows exactly as drawn (no tags, no meter, no legend)
* Keep the catalog cards

## Decision Outcome
Chosen option: "Design rows, keep tags and difficulty on each row", chosen by the owner on 2026-12-11. `CatalogRow` holds the title with the meter beside it, the caption, the tags and the throwing dart; each group's rows sit in one `.catalog-rows` glass card with dividers between visible rows. `/games` shows `ResumeSessionCompact` (newest open game, Resume or Start over, sharing `ResumeButton` with the deck) instead of the full deck, which stays on Home. Like the deck, it renders nothing while loading (D0455).

### Consequences
* Good, because Games matches the design's layout and density while keeping the catalog data.
* Bad, because with several open games `/games` shows only the newest; the others are reached from Home's deck.
* Neutral, because `CatalogCard` keeps only its static exercise variant for the exercise picker; its game variant and the 96px card dart are gone.

### Confidence
High — the owner picked the option.

### Revisit When
The design draws tags or difficulty on the rows, or a pager on the compact card.

### Confirmation
`tests/components/ui/catalog-primitives.test.ts` checks the rows, dividers and the row dart under reduced motion.

## Pros and Cons of the Options
### Design rows, keep tags and difficulty on each row
* Good, because the layout matches the design and the catalog data stays.
* Bad, because rows are taller than the design's two-line rows.

### Design rows exactly as drawn
* Good, because it matches the design pixel for pixel.
* Bad, because the player loses tags and difficulty when choosing a game.

### Keep the catalog cards
* Good, because nothing changes.
* Bad, because Games keeps differing from the design.

## Evidence / More Information
`Games.dc.html` (Design System artifact), frames Games and Games loading. Supersedes the `/games` half of D0456 in layout only; the deck itself is unchanged.
