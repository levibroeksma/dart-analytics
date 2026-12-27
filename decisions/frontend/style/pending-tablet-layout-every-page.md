---
id: pending
status: accepted
date: 2026-12-27
origin: contemporaneous
original-date:
tags: [frontend, layout, tablet, modals]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Every page has a tablet layout, and every sheet opens at the bottom

## Context and Problem Statement
D0672 let a page opt in to the tablet layout one by one, and only Home and Games had one. Training, Stats, Profile, setup, play, exercises, routine and schedule pages and login still showed a phone-width column. The owner asked for all of them at once (2026-12-27) and approved the drawn frames the same day.

## Decision Drivers
* No large empty areas; cards beside each other are equally high (owner, 2026-12-27).
* A sheet is as high as its content and opens at the bottom of the screen, as on a phone, on every page (owner, 2026-12-27).
* Loading takes the same room as loaded, and a setting keeps its column when another appears.
* Phones do not change.

## Considered Options
* Start from the landscape phone layout where it fits, and adjust it with `tablet:`
* A separate tablet class list on every page
* The phone column, scaled up

## Decision Outcome
Chosen option: "Start from the landscape phone layout where it fits, and adjust it with `tablet:`", because that layout already has the two panes most tablet pages need. The `tablet` prop names how a page starts:
* `tablet`: only the `tablet:` classes (Home, Games).
* `"text"`: small text one step larger, from the portrait layout (setup, routine and schedule pages, login).
* `"wide"`: as `"text"`, with `phone-wide:` matching too (Training, Stats, Profile).
* `"play"`: larger figures, with `phone-wide:` matching in landscape (`GameLayout`).

`phone-wide:` never matches inside a sheet on a tablet, nor inside an element marked `data-tablet-own` on a play page. The centred window that D0679 describes for the Games filter is gone: every `Modal` sits at the bottom. A stats card that grows open (replay, aim, Doubles) is a window in the middle, as high as its content.

### Consequences
* Good, because every page uses the tablet's width.
* Good, because a change to a landscape phone pane reaches the tablet as well.
* Bad, because a `phone-wide:` change on Training, Stats, Profile or a play page has to be checked on a tablet too.
* Neutral, because the opt-in stays, now as the choice of starting layout.

### Confidence
High for the layout, which the owner approved as drawn frames. Not checked on an iPad or in Safari.

### Revisit When
A landscape phone layout changes so much that the tablet has to undo most of it.

### Confirmation
`tests/components/layout/tablet-pages.test.ts` pins that every page opts in, the starting layouts, the sheets' place and the board's fit; `growing-card.data.test.ts`, `rules-card.data.test.ts` and `game-session-list.data.test.ts` cover the behaviour.

## Pros and Cons of the Options
### Start from the landscape phone layout where it fits, and adjust it with `tablet:`
* Good, because the panes exist and are tested.
* Bad, because two variants can match at once; `tablet:` is declared later, so it wins.

### A separate tablet class list on every page
* Good, because the layouts are independent.
* Bad, because most of the panes would be written twice.

### The phone column, scaled up
* Good, because it needs almost no work.
* Bad, because it leaves the empty space the owner wants gone.

## Evidence / More Information
Decided: 2026-12-27. Darts Analytics Screens artifact: `Tablet Pages.html`.
