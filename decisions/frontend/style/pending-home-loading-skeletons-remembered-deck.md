---
id: pending
status: proposed
date: 2026-12-11
origin: contemporaneous
original-date:
tags: [frontend, home, loading, component]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes: D0455
superseded-by:
---

# Home loads with skeletons; the resume deck's only when the device last had open games

## Context and Problem Statement
The Design System's Home "Loading" frame draws a skeleton for every dynamic part: hero value and change line, the in-progress card, the career tiles, the daily-average bars and the landing heatmap. The app showed dashes, hid the daily and landing cards, and rendered nothing in the deck slot until sessions loaded (D0455), so the page jumped on hydration. D0455 removed the deck skeleton because it flashed for players with no open games (#902). The owner's skeleton rule (D0582) and "design is leading" ask for the skeleton.

## Decision Drivers
* No layout shift when data hydrates (D0582).
* The Design System's Home frames are leading.
* No skeleton flash for players with no open games (#902).

## Considered Options
* Skeletons everywhere; the deck's only when this device's last load found open games
* Skeletons everywhere, the deck's always
* Skeletons everywhere except the deck (D0455 kept)

## Decision Outcome
Chosen option: "the deck's only when this device's last load found open games", because it removes the jump for players who have open games without bringing back the #902 flash. `resumeDeck()` stores the last load's result in `localStorage` and `skeleton()` reads it; `homeSnapshot()` gains `loading`.

### Consequences
* Good, because Home keeps its height from loading to loaded in the usual cases.
* Bad, because the first load on a device, or the load after the last game finished, still pops the deck in or drops a skeleton.

### Confidence
Medium: the owner's answer on the deck option was pending when this was written.

### Revisit When
The active-sessions read becomes cached or server-rendered.

### Confirmation
`tests/lib/game/resume-deck.data.test.ts` (skeleton only after a load that found games) and `tests/lib/home/home-snapshot.data.test.ts` (`loading`, placeholder bars); screenshots of `/` with the reads held against the Home "Loading" frame.

## Pros and Cons of the Options
### Remembered deck skeleton
* Good, because both jumps are avoided in the common case.
* Bad, because a per-device flag can be stale.

### Always
* Bad, because the #902 flash returns.

### Never (D0455)
* Bad, because the deck pushes the page down when it appears.

## Evidence / More Information
Decided: 2026-12-11. Design System artifact, "Darts Home.dc.html", "Home Loading" frame; D0582; #902.
