---
id: pending
status: accepted
date: 2026-12-26
origin: contemporaneous
original-date:
tags: [frontend, layout, training, landscape, loading]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Exercises and routines use the games' layout on a phone on its side

## Context and Problem Statement
Routine play and Quick Subtract kept the portrait layout on a phone on its side, because they had no landscape design (D0673). A routine mixes exercises, Warm-Up and game steps, so a page without that layout squeezed all three. The page also stayed empty while the routine was fetched and between two steps.

## Decision Drivers
* The owner asked for the same principles as the game pages (2026-12-26) and approved the drawn frames.
* Portrait may not change.
* Warm-Up records no darts, so its left half has nothing to show by itself.
* Every dynamic part has a skeleton of its loaded size (D0582).

## Considered Options
* The games' two halves, with a card of its own for Warm-Up
* The games' two halves, with Warm-Up's board centred over the full width
* Keep portrait for training

## Decision Outcome
Chosen option: "The games' two halves, with a card of its own for Warm-Up", because every step of a routine then keeps the board in the same place. The 28 dart exercises get it from `ExercisePanelShell`. Warm-Up's card shows the running section, its targets, the next section and the time left. A game step's subtitle moves into the header. The ready screen and both result sheets use two columns. While the routine loads, blocks cover the ready screen's values; between two steps, a stand-in exercise screen shows under `play-loading`.

### Consequences
* Good, because one change in the shared panel covers all dart exercises.
* Bad, because the stand-in between two steps always shows a board, also when the next step uses a keypad.
* Neutral, because the loading blocks show in portrait too, and Bull Up Practice's two rates lose their decimals in both orientations: with decimals the row crossed the card's divider in portrait as well.

### Confidence
High: 28 exercises, Warm-Up and 13 game steps were checked at 852 by 393 and 667 by 375 px, and in portrait against the screens before the change. Not checked on a physical phone.

### Revisit When
A step gets an input that does not fit half the width.

### Confirmation
`tests/components/layout/games/phone-wide-play.test.ts` pins the layout, `play-loading.test.ts` the blocks, and `tests/lib/training/routines/routine-play.data.test.ts` the Warm-Up card and when the stand-in shows.

## Pros and Cons of the Options
### The games' two halves, with a card of its own for Warm-Up
* Good, because the player sees what comes next, which portrait does not show.
* Bad, because Warm-Up's card exists in one orientation only.

### The games' two halves, with Warm-Up's board centred over the full width
* Good, because nothing new is drawn.
* Bad, because the board jumps when the first exercise starts.

### Keep portrait for training
* Good, because there is nothing to build.
* Bad, because the board and keys stay too small on a phone on its side.

## Evidence / More Information
Decided: 2026-12-26. Darts Analytics Screens artifact: `Landscape Training.html`.
