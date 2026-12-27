---
id: pending
status: accepted
date: 2026-12-27
origin: contemporaneous
original-date:
tags: [frontend/style, CSS, safe-area]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes: D0417
superseded-by:
---

# The screen height is `dvh` in a browser tab and `lvh` in the home screen app

## Context and Problem Statement
D0417 sized `html` and `body` with `lvh` and made `body` the containing block of every fixed element. `lvh` is the height with the browser's bars folded away. The page itself never scrolls, so in an iOS Safari tab the bar never folds, and the bottom of `body`, with the menu, sits behind it.

## Decision Drivers
* In a browser tab the menu, sheets and play keys must stay above the browser's bar.
* In the iOS home screen app `dvh` stops short of the screen's bottom edge (D0415, D0417).

## Considered Options
* `--screen-height`: `100dvh`, and `100lvh` under `display-mode: standalone`
* Keep `lvh` and lift only the menu by `100lvh - 100dvh`
* Keep `lvh` everywhere

## Decision Outcome
Chosen option: "`--screen-height`: `100dvh`, and `100lvh` under `display-mode: standalone`", because it corrects everything placed at the bottom of `body` at once and leaves the home screen app as it was. `body` stays the containing block of fixed elements, as D0417 set.

### Consequences
* Good, because the menu, sheets, the slide to start and play screens all end above the browser's bar.
* Bad, because the two display modes now have different heights, so a layout change at the bottom edge has to be checked in both.

### Confidence
Medium: the cause follows from the CSS, but the fix was not checked on an iPhone.

### Revisit When
iOS reports the full screen height as `dvh` in a home screen app.

### Confirmation
`app/tests/lib/ui/screen-height.test.ts`.

## Pros and Cons of the Options
### `--screen-height` per display mode
* Good, because one value places every bottom element.
* Bad, because it depends on the `display-mode` media query.

### Lift only the menu
* Bad, because sheets, setup and play screens stay behind the bar.

### `lvh` everywhere
* Bad, because the menu is hidden in a browser tab.

## Evidence / More Information
Decided: 2026-12-27
Owner's report, 2026-12-27: in the browser on iOS the menu falls behind Safari's address bar.
