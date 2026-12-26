---
id: pending
status: accepted
date: 2026-12-26
origin: contemporaneous
original-date:
tags: [frontend, layout, tablet, navigation]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# A page gets its tablet layout by opting in, starting with Home

## Context and Problem Statement
The app is one phone-width column (`max-w-lg`) on every screen, so a tablet shows a narrow strip. The owner wants tablet layouts designed and built one page at a time, starting with Home (2026-12-26). Pages without a tablet design must stay as they are until theirs is approved, although they share the layouts, the menu and some cards with Home.

## Decision Drivers
* One page at a time: a change for Home may not change Games, Training, Stats or Profile.
* A phone on its side is wide but short, and must keep the phone layout.
* No card may move when data loads or when there is no open game (D0582).

## Considered Options
* Opt-in per page, with variants that only match inside it
* Plain width breakpoints (`md:`, `lg:`) on the shared components

## Decision Outcome
Chosen option: "Opt-in per page, with variants that only match inside it", because shared components can then carry their tablet classes without changing a page that has no tablet design. A page sets `tablet` on `AppLayout`, which puts `data-tablet` on the body. `tablet:` matches there from 44rem (704px) wide and 37.5rem (600px) high; `tablet-wide:` from 60rem (960px) wide in landscape, where the menu moves to the left edge. Home uses the owner's chosen grid: the landing board is the largest card, and every card has a fixed cell.

### Consequences
* Good, because pages can move to a tablet layout one by one.
* Bad, because until all tab pages have one, the menu sits left on Home and at the bottom elsewhere on a tablet in landscape.
* Neutral, because on a tablet the daily average and landing cards stay visible without data, so their cells are not empty holes.

### Confidence
High — the owner picked the grid from drawn frames and asked for the build.

### Revisit When
Every tab page has a tablet layout: the opt-in can then go.

### Confirmation
`tests/components/layout/home-tablet.test.ts` pins both variants, the opt-in, the pages that have not opted in and the fixed cells.

## Pros and Cons of the Options
### Opt-in per page, with variants that only match inside it
* Good, because an unopted page cannot change.
* Bad, because a tablet class does nothing on a page that forgot to opt in.

### Plain width breakpoints on the shared components
* Good, because it is stock Tailwind.
* Bad, because the shared menu and schedule card would change on every page at once.

## Evidence / More Information
Decided: 2026-12-26. Design System artifact: `Tablet Home.html`.
