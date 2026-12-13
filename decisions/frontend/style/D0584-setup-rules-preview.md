---
id: D0584
status: superseded
date: 2026-12-13
origin: contemporaneous
original-date:
tags: [frontend, setup, design-sync, component]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by: D0601
---

# Setup rules card previews two lines; setup cards use the design's 8px rhythm

## Context and Problem Statement
The Design System's Game Setup screens (`Game Setup.dc.html`, eleven frames) draw the rules card collapsed as a 13px semibold sans title with a down chevron over a two-line preview of the rules, the add-opponent ring as a 35% white dashed circle, and 8px gaps between the setup cards and inside the Settings card. Production showed only the title (Michroma tracking, right chevron, D0435), an accent dashed ring, and 12px/16px gaps. The owner's standing instruction (2026-12-10) is that the design is leading in all cases.

## Decision Drivers
* The design is leading for every screen.
* D0435 removed the two-line clamp because it read as an open card.

## Considered Options
* Follow the design: two-line preview, chevron down, chevron up when open
* Keep D0435's title-only collapsed card

## Decision Outcome
Chosen option: "Follow the design", per the owner's standing instruction. This revises only the `InfoSection` part of D0435; the form width and slide spacing it set stay. The collapsed `InfoSection` clamps its description to two lines (`line-clamp-2`), the chevron points down and turns up when open, and the title is `font-sans text-body-sm/5 font-semibold`. The `dashed` `IconBtn` is `border-white/35` with a foreground icon. `SetupShell` and `SettingSectionShell` use `gap-2`.

### Consequences
* Good, because the setup screens match the design's spacing and rules card.
* Bad, because the D0435 concern (a clamped preview reads as an open card) returns; the chevron is the only open/closed cue.
* Neutral, because expanding no longer animates the height (`x-collapse` cannot grow a clamped paragraph).

### Confidence
Medium — the design is explicit, but it reverses an earlier production report.

### Revisit When
The owner reports the preview reads as open again, or the design changes the card.

### Confirmation
`tests/lib/ui/brand-tokens.test.ts` checks the title classes, the clamp and chevron bindings, and the dashed ring.

## Pros and Cons of the Options
### Follow the design
* Good, because setup matches the design system, which is leading.
* Bad, because a clamped preview can read as an open card (D0435's report).

### Keep D0435's title-only card
* Good, because the collapsed state is unmistakable.
* Bad, because production keeps differing from the design.

## Evidence / More Information
`Game Setup.dc.html` frames s-501 … s-tactics (Design System artifact).
