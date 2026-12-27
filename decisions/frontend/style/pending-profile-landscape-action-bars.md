---
id: pending
status: accepted
date: 2026-12-27
origin: contemporaneous
original-date:
tags: [frontend, layout, profile, landscape]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# On a phone on its side, Profile shows the password card as a full-width bar

## Context and Problem Statement
Under the two settings cards of D0678, the password card took the left column only. The right half of that row was empty.

## Decision Drivers
* The owner asked for the password section over the full width, similar to the approved tablet design (2026-12-27).
* The bug report card, when it is built in, has the same shape and sits in the same rows.

## Considered Options
* Full-width bars, for the password card and the bug report card
* A full-width bar for the password card only
* Status quo: each card in one column

## Decision Outcome
Chosen option: "Full-width bars, for the password card and the bug report card", because a bug report card left in one column would bring the empty half row back. The text is on the left, the button on the right, in line with the app mode buttons above. Portrait is unchanged.

### Consequences
* Good, because the page has no empty half row and is shorter.
* Bad, because with the bug report on, two bars stack where two cards could share one row.

### Confidence
High: the owner asked for it and approved the same layout for tablets.

### Revisit When
Another card joins these rows on Profile.

### Confirmation
`tests/components/layout/phone-wide-main-pages.test.ts` pins the span and the place of the button on both cards.

## Pros and Cons of the Options
### Full-width bars, for the password card and the bug report card
* Good, because every row is filled.
* Bad, because the two bars take two rows.

### A full-width bar for the password card only
* Good, because it is the smallest change.
* Bad, because the bug report card then stands alone in half a row.

### Status quo
* Good, because the two cards share one row when the bug report is on.
* Bad, because half a row is empty when it is off, as it is by default.

## Evidence / More Information
Decided: 2026-12-27. Relates to D0678.
