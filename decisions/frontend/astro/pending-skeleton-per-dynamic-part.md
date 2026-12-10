---
id: pending
status: accepted
date: 2026-12-10
origin: contemporaneous
original-date:
tags: [frontend, statistics, loading, component]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# A skeleton for every dynamic part, at its loaded size

## Context and Problem Statement
The redesigned statistics components (blue hero card, tile changes, inset tables, aim analysis card and its open rows) left parts blank while loading: values, change lines and pills, table rows, the aim caption and picture, the 501 heatmap picker and the replay pager. When the data arrived, the page grew and moved. On 2026-12-10 the owner set the rule: each component has a skeleton for every dynamic part, the same height as the loaded content, so nothing jumps on hydration.

## Decision Drivers
* No layout shift when data hydrates.
* The design is leading: the loading state is drawn beside each stats page in the Design System artifact.

## Considered Options
* A skeleton per dynamic part at its loaded size, and lists render their known or last row count
* Status quo: hide parts until loaded

## Decision Outcome
Chosen option: "A skeleton per dynamic part", because the owner set it as a rule. Text keeps its line box and becomes a pulsing bar (`text-transparent` plus the stats skeleton fill where the element already exists). Lists render placeholder rows: Marks objectives as many as the game has (`objectiveSlots` from `emptyMarksMetrics`), ring mix three, the open aim card its rows or three, the replay list a full page of five with a pager-sized bar on first load. The treble split always carries five segments (`emptyShares()` for a row without darts), and the 501 heatmap picker is a select-sized bar while its options load (`optionsLoading`).

### Consequences
* Good, because the 501 and Marks pages keep their height from loading to loaded (checked with held requests).
* Bad, because a period with five or fewer replays, or a non-duel Marks period, still loses the pager bar or second tile after load; neither changes the height of the rows above it.

### Confidence
High: same markup with skeleton classes, so sizes cannot drift.

### Revisit When
A component adds a dynamic part, or a list's row count becomes known before its data.

### Confirmation
Screenshots of `/statistics` (501, Cricket) with section requests held, against the loaded page; unit tests for `objectiveSlots`, `optionsLoading` and `emptyShares`.

## Pros and Cons of the Options
### A skeleton per dynamic part
* Good, because no layout shift.
* Bad, because placeholder row counts are a guess where the data decides them.

### Status quo
* Bad, because the page jumps when data arrives.

## Evidence / More Information
Decided: 2026-12-10, owner's rule in the project thread. Design System artifact "Stats redesign (main data).html", a "Loading" frame beside every stats page. Builds on D0580 and D0581.
