---
id: pending
status: accepted
date: 2026-12-26
origin: contemporaneous
original-date:
tags: [frontend, style, forms, tokens]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# The error ring of an inset field mirrors its focus ring

## Context and Problem Statement
An errored `.field-inset` had a bare 1px coral line, while a focused one has a 1px line with a soft 3px glow. The owner found the error ring out of place beside the other form states.

## Decision Drivers
* Both states of one field read as the same ring in another colour.
* The error state is never larger than the focus state.

## Considered Options
* A. `--field-error-ring` takes the focus ring's line, glow and size in coral.
* B. Keep the bare line.

## Decision Outcome
Chosen option: "A", because the owner asked for the ring to match the focused input.

### Consequences
* Good, because every inset field, the login card included, shows one ring shape.
* Bad, because six errored code boxes in a row draw six glows.

### Confidence
High: the owner approved the frames.

### Revisit When
The focus ring changes shape.

### Confirmation
`app/tests/lib/ui/brand-tokens.test.ts` compares the two tokens with the colour removed.

## Pros and Cons of the Options
### B. Keep the bare line
* Good, because nothing changes.
* Bad, because it looks like another component's border.

## Evidence / More Information
Decided: 2026-12-26. Frames: `Password.html` in the Design System artifact.
