---
id: pending
status: accepted
date: 2026-12-26
origin: contemporaneous
original-date:
tags: [frontend, layout, navigation, landscape]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# On a phone on its side, the menu pages put the menu left and use two columns

## Context and Problem Statement
Play pages have a layout for a phone on its side (D0673), but Home, Games, Training, Statistics and Profile still showed one phone-width column with the menu over the bottom. On a screen about 390px high the menu alone covered a quarter of it.

## Decision Drivers
* The owner's rules (2026-12-26): Doubles and Switching never stand beside each other, the Games legend is one full-width row, and the profile fields line up.
* Portrait and tablet may not change.
* Nothing moves when data loads or an open game is absent.

## Considered Options
* Menu on the left edge, two equal columns
* The schedule and trivia pinned left on Training, routines in one column right
* Doubles and Switching side by side on the Routines tab

## Decision Outcome
Chosen option: "Menu on the left edge, two equal columns", because it frees the height and matches the tablet menu. `AppLayout` takes `phoneWide`, and play pages and menu pages share one body mark, `data-phone-wide`, for the `phone-wide:` classes of D0673. `phone-wide-narrow:` gives a phone under 43.75rem wide smaller figures. Training shows the schedule as one bar above a two-column list, with the steps that fit one line. On Statistics the heatmap stays in view beside the figures; the replay list and the target lists span both columns.

### Consequences
* Good, because the menu keeps its place across the five pages.
* Bad, because a routine's later steps are hidden on Training until its page is opened.
* Neutral, because setup, routine and schedule pages keep the bottom menu until they have a design.

### Confidence
High: the owner approved the drawn frames of every page.

### Revisit When
The setup, routine or schedule pages get a landscape design.

### Confirmation
`tests/components/layout/phone-wide-main-pages.test.ts` pins the opt-in, the menu, the cells, the legend row, the statistics frame and the split sheets.

## Pros and Cons of the Options
### Menu on the left edge, two equal columns
* Good, because every page uses one grid.
* Bad, because the rail takes 72px of the width.

### The schedule and trivia pinned left on Training, routines in one column right
* Good, because every step stays visible.
* Bad, because the owner rejected it and it shows half as many routines at once.

### Doubles and Switching side by side on the Routines tab
* Good, because it needs less scrolling.
* Bad, because the owner rejected it.

## Evidence / More Information
Decided: 2026-12-26. Darts Analytics Screens artifact: `Landscape Main.html`.
