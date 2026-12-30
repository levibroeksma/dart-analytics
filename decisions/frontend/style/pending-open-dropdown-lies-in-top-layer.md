---
id: pending
status: accepted
date: 2026-12-30
origin: contemporaneous
original-date:
tags: [component, popover, z-index, select]
scope: package:app
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# An open dropdown lies in the browser's top layer

## Context and Problem Statement
On a tablet the open `Select` on a setup page fell behind the start slider. Its `z-50` only counts inside its own glass card, because `backdrop-filter` makes every card a stacking context. The owner asked that a dropdown is always the topmost thing on a page.

## Decision Drivers
* The rule holds on every page, without each page knowing about it
* The fixed start slider and menu bar must not be covered by the card around the dropdown

## Considered Options
* Open the menu as a popover, in the top layer
* Raise the card around an open menu above its siblings
* Keep the menu in the card and lower the slider

## Decision Outcome
Chosen option: "Open the menu as a popover, in the top layer", because it is the only one that puts the menu above everything without lifting its card too.

### Consequences
* Good, because no z-index in the app can cover an open menu
* Good, because the menu no longer needs reserved room below it: it opens upward or caps its list instead
* Bad, because the top layer does not scroll along, so a page scroll closes the menu
* Neutral, because a browser without popovers (Safari before 17) keeps the old behaviour inside the card

### Confidence
High: every page with a `Select` was hit-tested on phone and tablet sizes in Chromium, and the Statistics page in WebKitGTK.

### Revisit When
CSS anchor positioning is available on every supported device: it can replace the measured placement.

### Confirmation
`app/tests/lib/ui/select-menu.data.test.ts` and `app/tests/components/forms/select.test.ts`.

## Pros and Cons of the Options
### Open the menu as a popover, in the top layer
* Good, because it needs no knowledge of the page around it
* Bad, because its place is measured in script

### Raise the card around an open menu above its siblings
* Good, because it is CSS only
* Bad, because on a phone the whole card would lie over the start slider and the menu bar

### Keep the menu in the card and lower the slider
* Good, because it is the smallest change
* Bad, because the next element after a card has the same fault

## Evidence / More Information
Decided: 2026-12-30. Owner's request in the project thread "Fix four tablet layout bugs".
