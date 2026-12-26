---
id: pending
status: accepted
date: 2026-12-26
origin: contemporaneous
original-date:
tags: [frontend, layout, gameplay, landscape]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# On a phone on its side, a play page puts the scores left and the input right

## Context and Problem Statement
Play pages stack the header, a 40% score band and the input in one phone-width column. On a phone on its side that column is about 390px high, so the board and the keys were too small to use. Nearly every game renders through `SeatedPlayScreen` inside `GameLayout`, so one layout can serve all of them.

## Decision Drivers
* The owner's rules (2026-12-26): the board's keys share one row under the board, the input takes at most half the width, the header spans the full width, and the dart strip sits above the input.
* Portrait may not change.
* A tablet in landscape, and pages without a landscape design, keep their layout.

## Considered Options
* Scores left, input right, in two equal halves
* Input in the middle, one player on each side

## Decision Outcome
Chosen option: "Scores left, input right, in two equal halves", because it fits every game and up to four players. `GameLayout` puts `data-play` on the body, and `phone-wide:` classes match there in landscape from 35rem (560px) wide and under 37.5rem (600px) high. Result sheets and the who-throws-first sheet use two columns. Routine play and Quick Subtract opt out with `phoneWide={false}`: exercises have no landscape design.

### Consequences
* Good, because one set of classes on the shared components covers all 49 games.
* Bad, because the board is about 18% smaller than in portrait on a 393 by 852 px phone; the magnifier still opens on a press.
* Neutral, because a game step inside a routine keeps the portrait layout.

### Confidence
High: the owner approved the drawn frames and asked for the build.

### Revisit When
Exercises get a landscape design: routine play can then opt in.

### Confirmation
`tests/components/layout/games/phone-wide-play.test.ts` pins the variant, the opt-in, the halves, the key row and the two-column sheets.

## Pros and Cons of the Options
### Scores left, input right, in two equal halves
* Good, because the scores keep the portrait order and grow with the player count.
* Bad, because the board sits off the middle of the screen.

### Input in the middle, one player on each side
* Good, because the board is centred.
* Bad, because it only works for one or two players.

## Evidence / More Information
Decided: 2026-12-26. Darts Analytics Screens artifact: `Landscape Games.html`.
