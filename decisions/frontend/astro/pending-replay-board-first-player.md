---
id: pending
status: accepted
date: 2026-12-08
origin: contemporaneous
original-date:
tags: [frontend, statistics, replay, design-sync, component]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Replay board first player

## Context and Problem Statement
The Stats design (`Stats.dc.html`, turn 5) draws the replay section as a 5-per-page list with a numbered pager and the open card as a board-first player for one Score Training session. The app rendered a 10-per-page list with a "page / total" pager and, open, a generic replay: header badges, result, score curve, the board and every turn grouped by stage. The owner asked to sync the replay section with the design, design leading.

## Decision Drivers
* The design is leading for this section (owner, 2026-12-08).
* One replay view serves every game type, so per-game branches stay out of the markup.
* The replay shows stored facts and presenter output only; it fetches no cross-session data.

## Considered Options
* Design player for every game
* Design player for Score Training only; other games keep the generic replay
* Only the list and header for now

## Decision Outcome
Chosen option: "Design player for every game", because the owner picked it on 2026-12-08 and one player keeps a single view to maintain. Game-specific presenter cells show under the turn scrubber for the selected turn, and the session line stays below the summary tiles.

### Consequences
* Good, because the replay section now matches the design: list rows, range counter, numbered pager, header with close button, 3-dart average, Turns / Heatmap board, scrubber, turn bars and summary tiles.
* Bad, because the stage-grouped list of every turn is gone: a turn's cells are seen one turn at a time through the scrubber or the bars.
* Bad, because Bob's 27's per-visit score curve is no longer drawn; the presenter still computes it.
* Bad, because the design's "Up 2.4 vs your 30-day average" line is not built: the replay endpoint carries no cross-session data.
* Neutral, because the 3-dart average and tiles derive from stored turn totals, counting a turn-total-only turn as three darts; for games that do not score by points they are stored facts, not game results.
* Neutral, because the design's dimmed backdrop behind the open card is not built: `fixed inset-0` is reserved for `Modal.astro` (D429).

### Confidence
Medium — the design shows one Score Training session; other games' fit was judged, not drawn.

### Revisit When
* The design adds a per-game replay variant or a multi-seat replay.
* The replay endpoint gains a period average to compare against.

### Confirmation
`app/tests/stores/replay.store.test.ts` (selection, scrubber label, bars, seat summaries, heatmap stamps) and `app/tests/lib/stats/sections/game-session-list.data.test.ts` (page size, range label, numbered jumps); `docs/architecture/10-Statistics/02-Replay.md` §1.

## Pros and Cons of the Options
### Design player for every game
* Good, because one view.
* Bad, because the full turn list is gone.

### Design player for Score Training only
* Good, because other games keep every turn visible.
* Bad, because two replay views to maintain, one of them off-design.

### Only the list and header for now
* Good, because smallest change.
* Bad, because the open replay stays off-design.

## Evidence / More Information
Decided: 2026-12-08, by the owner on a decision card in the project thread. Design: `Stats.dc.html` turn 5 (option 5b). Builds on D0414.
