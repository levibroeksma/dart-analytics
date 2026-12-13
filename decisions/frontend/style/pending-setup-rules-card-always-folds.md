---
id: pending
status: accepted
date: 2026-12-13
origin: contemporaneous
original-date:
tags: [frontend, setup, design-sync, component]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes: D0584
superseded-by:
---

# Setup rules card always folds to its title and chevron

## Context and Problem Statement
D0584 made the closed `InfoSection` show a two-line preview of the rules under a down chevron, which dropped the `x-collapse` fold, and setups without settings kept an always-open card (`open`, D430). The owner reported on 2026-12-13 that the rules cards used to show only the rules title and a chevron and open only on a tap with `x-collapse`, and asked for that back in the design system and on every setup page.

## Decision Drivers
* The owner's explicit request for the title-only card on all setup pages.
* The design is leading, so the design system is redrawn first (Game Setup screens, rules card frames, Motion § 08).

## Considered Options
* Title-only card that folds open with `x-collapse`, on every setup
* Keep D0584's two-line preview

## Decision Outcome
Chosen option: "Title-only card that folds open with `x-collapse`, on every setup". Closed, `InfoSection` shows only the accent title and a chevron pointing right (`-rotate-90`); a tap folds the description open with `x-collapse` (250 ms) and turns the chevron down. The `open` prop is removed, so setups without settings fold too, and `scripts/check-astro-conventions.sh` fails any `InfoSection` given `open`. D0584's title classes, dashed ring and 8px rhythm stay.

### Consequences
* Good, because the closed state is unmistakable (the D0435 concern) and the fold animates again.
* Neutral, because setups without settings now need a tap to read the rules.

### Confidence
High — the owner asked for this behaviour by name.

### Revisit When
The owner asks for a preview or an always-open card again.

### Confirmation
`tests/lib/ui/brand-tokens.test.ts` checks the right chevron, the `x-collapse` fold and the absence of `line-clamp` and `open`; `scripts/check-astro-conventions.sh` rule 5 and its cases in `scripts/test-check-file-mode.sh`.

## Pros and Cons of the Options
### Title-only card that folds open
* Good, because it is what the owner asked for and reads as closed.
* Bad, because no rules text shows until a tap.

### Keep D0584's two-line preview
* Good, because two lines of the rules show without a tap.
* Bad, because the owner asked for it to go.

## Evidence / More Information
Decided: 2026-12-13. Design System artifact: `Game Setup.dc.html` § Rules (r-closed, r-open) and every setup frame; `Motion.html` § 08 "Rules card fold".
