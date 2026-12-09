---
id: pending
status: accepted
date: 2026-12-09
origin: contemporaneous
original-date:
tags: [frontend/style, heatmap, design-system]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# The heatmap always uses the accent board and owns its loading state

## Context and Problem Statement
The Score Training "Heatmap" card in the Design System's `Stats.dc.html` draws the density layer over the blue (accent) board, and while loading shows that board with a pulsing disc over it. In the app, `StatsDensityHeatmap.astro` drew on the default board unless the caller added `.dartboard-accent`: the home card and the replay did, every game's `/statistics` heatmap (`GameHeatmapSection.astro`) did not, and that section rendered its own dimmed pulsing board while loading. The owner asked for the design to become the one heatmap component on every stats page.

## Decision Drivers
* The design is leading.
* One component, one look: no caller should be able to forget the board tone.
* Heatmap boards in the replay must stay blue.

## Considered Options
* Bake `.dartboard-accent` and a `loadingExpr` skeleton into `StatsDensityHeatmap.astro`
* Leave the tone to each caller and add the class in `GameHeatmapSection.astro`
* A new card component wrapping title, picker and heatmap

## Decision Outcome
Chosen option: "Bake `.dartboard-accent` and a `loadingExpr` skeleton into `StatsDensityHeatmap.astro`", because every heatmap then matches the design without caller classes, and the section keeps only its own concerns (fetch, target picker, empty and error states).

### Consequences
* Good, because every game's `/statistics` heatmap, the home "Where you land" card and the replay heatmap render one board tone.
* Good, because the loading state is the design's: same board, same size, a pulsing disc instead of a dimmed board.
* Bad, because a future heatmap on the real-colour board needs a variant prop first.
* Neutral, because the section title moves to the display card-title type the design uses.

### Confidence
High — the owner asked for exactly this, and the design shows one tone.

### Revisit When
A screen needs a heatmap on the real-colour board.

### Confirmation
`app/tests/components/ui/stats-density-heatmap.test.ts` pins the tone, the loading disc, the section title and that callers no longer pass the tone.

## Pros and Cons of the Options
### Tone per caller
* Good, because no component change.
* Bad, because the gap that left `/statistics` on the wrong board stays open.

### New card component
* Good, because the whole card would be one unit.
* Bad, because the home card and the replay use different card chrome, so only the board part is truly shared.

## Evidence / More Information
Decided: 2026-12-09. Design: `Stats.dc.html` turn 2 (Score Training statistics, "Heatmap" card) in the Darts Analytics Design System.
