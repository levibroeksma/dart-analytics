---
id: pending
status: accepted
date: 2026-12-10
origin: contemporaneous
original-date:
tags: [frontend, statistics, x01, design-sync, component]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Open aim analysis card as inset rows

## Context and Problem Statement
The 501 aim analysis card (D0579) opened to a plain text table per stat, which read poorly on a phone (columns ran together, raw basis labels such as `LARGE_TARGET · dart 1`). The closed card had no sign that it opens. The owner asked for the open screens to follow the redesign and for a small, subtle open hint; both were drawn in the Design System artifact ("Stats redesign (main data).html", 501 section) on 2026-12-10.

## Decision Drivers
* The design is leading; it is drawn before it is built.
* No new data: rows are built from the overlay table each factory already exposes.
* The owner rejected large `+` buttons on closed cards.

## Considered Options
* Inset rows: value on the right with its bar, labelled cells underneath, per-stat extras (treble split bar, miss-sector strip, grouped drift rows)
* Status quo: the `AimTable` text table

## Decision Outcome
Chosen option: "Inset rows". `aimOpenRows()` turns a factory's `table` into `AimOpenRow[]` (`openRows` getter on each of the five factories); `AimOpenRows`/`AimOpenRow` render them, `AimShares` draws the treble split for both the closed picture and the rows. When open, the headline stays and the picture moves under it (drift scope grows), beside it (setup ring) or is replaced by the share legend (treble). The closed card shows a 24 px inset chevron at 70 % opacity; the whole card stays the tap target.

### Consequences
* Good, because each value reads with its own label and rates are visible as bars.
* Good, because the factories' `table` getters and `AimTable` are unchanged (Doubles Training and other cards still use them).
* Bad, because `aimOpenRows` reads formatted cells (a `%` suffix marks a rate).

### Confidence
Medium: drawn and built the same day; owner sign-off pending at commit time.

### Revisit When
The owner changes the open design, or a stat's table gains a column.

### Confirmation
Unit tests of `aimOpenRows` and the five `openRows` getters; visual check of `/statistics` (501) with fixtures, every tab open and the closed card.

## Pros and Cons of the Options
### Inset rows
* Good, because it matches the redesign's inlay rows used on the Marks pages (D0580).
* Bad, because the open card is taller than the table.

### Status quo
* Good, because no change.
* Bad, because columns run together on a phone and nothing shows the card opens.

## Evidence / More Information
Decided: 2026-12-10. Design System artifact "Stats redesign (main data).html", 501 section, open frames. Builds on D0579.
