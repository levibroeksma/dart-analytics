---
id: pending
status: accepted
date: 2026-12-27
origin: contemporaneous
original-date:
tags: [frontend, layout, landscape]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Setup, login, routine and schedule pages and opened cards get a layout on a phone on its side

## Context and Problem Statement
On a phone on its side the play pages (D0673), training (D0675) and menu pages (D0678) had their own layout. Setup, login, routine and schedule pages kept the portrait column with the bottom menu over it, and an opened replay, aim or Doubles card and the bug report scrolled in a tall sheet.

## Decision Drivers
* One look in landscape: the menu on the left edge, two panes, no page scroll.
* The start control is always in the same place (owner, 2026-12-27).
* Portrait and tablet do not change.

## Considered Options
* Two panes per screen on the existing `phone-wide:` variant
* Separate landscape pages
* The portrait column, only narrower and centred

## Decision Outcome
Chosen option: "Two panes per screen on the existing `phone-wide:` variant", because the pages keep one markup and one state. Each pane scrolls by itself.
* Setup: players and rules left, settings right, the slide to start always at the bottom of the right column. The rules card, which starts closed since D0601, starts open here; turning the phone returns it to that side's start.
* Bull-off: equal columns with even room around the board.
* Filter sheet: the last two groups and the actions right, the others left.
* Schedules: the week beside the routines of the picked day, in the editor and in the My schedule sheet; the list shows the picked schedule's week beside it, loaded only on a phone on its side.
* Replay, aim and Doubles cards: figures left, board or rows right, on the darker `glass-overlay`.
* Every pane that loads shows blocks in the loaded parts' places.

### Consequences
* Good, because every page and sheet now has a landscape layout.
* Bad, because the schedule screens carry a second set of controls beside the portrait ones.
* Neutral, because the schedule list asks for one more read per picked schedule.

### Confidence
High for the layout, which the owner approved as drawn frames. Not checked on a physical phone.

### Revisit When
A setup needs more settings than one scrolling pane can hold comfortably.

### Confirmation
`tests/components/layout/phone-wide-other-pages.test.ts` pins the opt-ins and panes; `rules-card.data.test.ts`, `schedule-week.test.ts` and `schedules-index.data.test.ts` cover the behaviour.

## Pros and Cons of the Options
### Two panes per screen on the existing `phone-wide:` variant
* Good, because turning the phone keeps what was filled in.
* Bad, because long class lists carry both layouts.

### Separate landscape pages
* Good, because each page stays simple.
* Bad, because state would be lost on a turn and every change made twice.

### The portrait column, only narrower and centred
* Good, because it needs almost no work.
* Bad, because the form scrolls under a third of the screen's height.

## Evidence / More Information
Decided: 2026-12-27. Darts Analytics Screens artifact: `Landscape Setup.html`.
