---
id: pending
status: accepted
date: 2026-12-09
origin: contemporaneous
original-date:
tags: [frontend, statistics, marks, design-sync, component]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Marks stats page redesign

## Context and Problem Statement
The Marks `/statistics` layout (Cricket, Tactics, Mickey Mouse) showed a completion tile, a single-column row of plain comparison tiles with grey changes, and two plain tables. The Design System artifact's "Stats redesign (main data).html" redraws it with the same data: a blue hero card for marks per round with darts to close out and wasted darts inside it, win rate and points per round as half-width tiles, and Objectives and Ring mix as inset rows (ring share as a bar). The owner had the session result removed from every redesigned stats page. On 2026-12-09 he approved the Marks layouts and asked for the changes coloured by direction.

## Decision Drivers
* The design is leading and the owner signed it off.
* No new data: every value and change is the one main already computes.
* Elimination and Fives share `ComparisonStatsLayout` and are not approved yet.

## Considered Options
* A Marks-only layout from new shared pieces (`ComparisonHeroCard`, `ComparisonTileGrid`, `TileChange`, `InlayTableCard`), tiles toned by `withTone()`
* Restyle `ComparisonStatsLayout` for all three comparison pages
* Status quo

## Decision Outcome
Chosen option: "A Marks-only layout from new shared pieces", because only Marks is approved, and the pieces read any `TonedTile` scope so Elimination and Fives can adopt them once approved.

### Consequences
* Good, because a change is green when better and red when worse: higher is better for marks per round, win rate and points per round, lower for darts to close out and wasted darts.
* Good, because the hero and tile pieces are reusable by the other comparison pages.
* Bad, because the Marks page no longer shows the completed/abandoned session count (removed by design).
* Neutral, because `ComparisonStatsLayout` and `StatTileRow` stay for Elimination and Fives until their redesign is approved.

### Confidence
High: same data and section scope; only the markup and a tone field change.

### Revisit When
Elimination or Fives layouts are approved, or the design adds a comparison for a Marks value.

### Confirmation
Visual check of `/statistics` for Cricket with fixture data against the design frame.

## Pros and Cons of the Options
### Restyle ComparisonStatsLayout for all three
* Good, because one change covers three pages.
* Bad, because it ships unapproved designs for Elimination and Fives.

## Evidence / More Information
Decided: 2026-12-09. Design System artifact "Stats redesign (main data).html", Marks layout. Builds on D0566.
