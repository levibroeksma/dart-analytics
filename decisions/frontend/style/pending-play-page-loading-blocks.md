---
id: pending
status: accepted
date: 2026-12-26
origin: contemporaneous
original-date:
tags: [frontend, layout, gameplay, loading]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# While a game loads, its play page shows the stored game with every value covered

## Context and Problem Statement
A play page asks the server which session is open before it shows the game. Until the answer came it showed the header and "Loading...", and then the whole screen appeared at once. The owner's rule is that every dynamic part has a skeleton of its loaded size, so nothing jumps (D0582).

## Decision Drivers
* The owner approved loading frames for both orientations (2026-12-26): the game's own screen, a block for each name, score and value, keys and board dimmed.
* 49 games with different score cards, bars and tables.
* A game may not take input before the server has confirmed the session.

## Considered Options
* Cover the real screen, drawn from the stored record
* Skeleton markup in each component
* Show the stored values at once

## Decision Outcome
Chosen option: "Cover the real screen, drawn from the stored record", because the blocks then have the loaded size in every game without markup per game. `playInit` resumes this device's record before it asks the server. While it waits, `GameLayout` puts `play-loading` on the wrapper and `inert` on `main`; the exit button stays usable. The answer replaces the preview: the session is resumed again from the store, or the page shows that there is none.

### Consequences
* Good, because a new game gets the loading state without any work.
* Bad, because the utility covers elements by shape: a text that shares its element with other elements stays readable.
* Neutral, because a page without a usable record, and a game that is already complete, still show "Loading...".

### Confidence
High: in all 49 games, in both orientations, no box moved between the loading and the loaded screen.

### Revisit When
A session can be resumed on a device that holds no record of it.

### Confirmation
`tests/lib/game/play-lifecycle.test.ts` covers the preview and its removal; `tests/components/layout/games/play-loading.test.ts` pins the blocks, the inert page and the reduced-motion path.

## Pros and Cons of the Options
### Cover the real screen, drawn from the stored record
* Good, because the player count, input and table are the real ones.
* Bad, because it depends on the shape of the markup.

### Skeleton markup in each component
* Good, because each block is explicit.
* Bad, because every score card, bar and table needs a second version to keep in step.

### Show the stored values at once
* Good, because there would be no loading state at all.
* Bad, because the values could belong to a session the server has already closed.

## Evidence / More Information
Decided: 2026-12-26. Darts Analytics Screens artifact: `Landscape Games.html`, section "Loading".
