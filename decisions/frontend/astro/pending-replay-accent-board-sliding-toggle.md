---
id: pending
status: accepted
date: 2026-12-08
origin: contemporaneous
original-date:
tags: [frontend, statistics, replay, design-sync, component]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Replay board in the accent palette, sliding view toggle, mirrored opponent columns

## Context and Problem Statement
D0573 synced the replay player with `Stats.dc.html` but left the board in the classic dark/red/green palette and built the Turns / Heatmap switch as two buttons that swap background with no motion. The design draws the board in the blue accent palette in both views. The owner asked for the blue board in both views and a smooth toggle, design leading. With an opponent the per-seat summary tiles were stacked seat under seat; the owner had a side-by-side layout with names to the outside drawn first as `Stats.dc.html` option 5c and approved it on 2026-12-08 before it was built.

## Decision Drivers
* The design is leading for the replay section.
* `DartBoard.astro` is shared by gameplay input, the magnifier and other heatmaps; their palette must not change.

## Considered Options
* Apply the existing `.dartboard-accent` palette class to the replay's two boards and reuse the setup `Toggle.astro` (sliding `glass-blue` pill)
* Add a palette prop to `DartBoard.astro` and animate the existing buttons
* Status quo

## Decision Outcome
Chosen option: "Apply `.dartboard-accent` and reuse `Toggle.astro`", because the class already overrides the board's palette variables per instance (used by the landing heatmap) and `Toggle.astro` is the app's animated pill switch (statistics tabs, setup forms), so neither shared component changes.

### Consequences
* Good, because the replay matches the design and every other board keeps its palette.
* Good, because two seats now read as two mirrored columns (averages and tiles), the same left/right rule as the 501 1v1 result modal; three or more seats wrap two per row, every second one mirrored.
* Good, because the switch animates the same way as every other toggle in the app.
* Bad, because the switch loses `aria-pressed` on its buttons; it is a `role="group"` labelled "Board view" with the active option shown by colour, like the other toggles.

### Confidence
High — both pieces are existing, in-use components.

### Revisit When
The design gives the board or the toggle its own replay-specific treatment.

### Confirmation
Visual check of the open replay in both views (`scripts/screenshot-page.mjs`-style run with a 501 replay fixture).

## Pros and Cons of the Options
### Palette prop on DartBoard
* Good, because explicit.
* Bad, because it duplicates what `.dartboard-accent` already does.

## Evidence / More Information
`docs/architecture/10-Statistics/02-Replay.md`; `app/src/components/layout/statistics/SessionReplay.astro`; builds on D0573.
