---
id: pending
status: accepted
date: 2026-12-09
origin: contemporaneous
original-date:
tags: [frontend, statistics, x01, design-sync, component]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# X01 aim analysis card

## Context and Problem Statement
The 501 `/statistics` page showed its five aim stats (treble accuracy, aim drift, doubles, double preference, setup) as five stacked full-width growing cards. The owner found the full-width cards weak and had five alternatives drawn in the Design System artifact ("Stats redesign (main data).html", section "Card alternatives"). On 2026-12-09 he picked option D for the x01 games: one card with a segmented switch that shows one stat at a time, with a small drawing of that stat's own table.

## Decision Drivers
* The design is leading; the owner signed off option D before it was built.
* No new data: each picture is drawn from the table its card already opens.
* Each stat keeps its own section scope and fetch.

## Considered Options
* D: one `GrowingCard` with a `Toggle` and five panels, one per section factory
* A/C: half-width tiles in a two-column grid
* B: one grouped card with a row per stat
* E: a swipeable row of square tiles
* Status quo: five full-width cards

## Decision Outcome
Chosen option: "D", because the owner picked it. The switch reuses `Toggle.astro` (the statistics tab pill); tapping the card opens the selected stat's table in the same overlay as before, and the switch keeps working while it is open.

### Consequences
* Good, because the five stats take the height of one card.
* Good, because the pictures (treble split bar, drift dot with spread, hit rate and doubles-left bars, setup ring) come from fields the cards already compute (`aim-pictures.ts`).
* Bad, because only one stat is visible at a time; the others are one tap away.
* Neutral, because Doubles Training keeps its single `AimCardSection` card.

### Confidence
High: the factories, `GrowingCard` and `Toggle` are unchanged in-use components.

### Revisit When
The design gives the aim stats another layout, or a sixth aim stat is added.

### Confirmation
Visual check of `/statistics` (501) with fixtures: every tab closed, and the open card.

## Pros and Cons of the Options
### A/C: half-width tiles
* Good, because every stat stays visible.
* Bad, because long headlines (aim drift, double preference) wrap in a half-width tile.

### B: one grouped card with rows
* Good, because compact.
* Bad, because it drops the pictures and reads as a list.

### E: swipeable row
* Bad, because the stats past the first two are hidden off-screen with no switch.

## Evidence / More Information
Decided: 2026-12-09. Design System artifact "Stats redesign (main data).html", section "Card alternatives", option D. Builds on D558.
