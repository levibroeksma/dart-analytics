---
id: pending
status: accepted
date: 2026-12-19
origin: contemporaneous
original-date:
tags: [game-engine, engine, play-page]
scope: repository
decision-makers: [owner, agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# Noughts and Crosses claims grid squares by exact bed on one shared stage, reads Small and Large as the outer and inner single, and plays on the visual board only

## Context and Problem Statement
Noughts and Crosses (`docs/game-rules/rulesets/noughts-and-crosses.md`) is tic-tac-toe on the dartboard. Each of nine squares is one bed, and a dart in a square's exact bed claims it. Three in a row wins, and nine claims with no line is a draw. The source's preset grid names "Small 14" and "Large 6" without defining them. The owner had to rule on them before the grid could lock.

## Decision Drivers
* Every claim must be read from a stored dart's number and zone, with no new column.
* A claim by one side closes the square to the other, so the seats share state.
* The grid must be exact; a bed the capture cannot tell apart cannot be a square.

## Considered Options
* Large = inner single, Small = outer single, with visual-board capture only.
* Any single counts, which allows keypad capture.
* Large = outer single, Small = inner single.

## Decision Outcome
Chosen option: "Large = inner single, Small = outer single, with visual-board capture only". The owner chose it on 2026-12-19, because in darts slang the big single is the wide inner bed and the small single is the thin outer bed.

* The engine is hand-written on the dart engine shell over one `SHARED` stage.
* `squareHit` matches a dart's number and zone to a grid square.
* A claim is kept for the game.
* The game ends on the dart that completes a line or makes the ninth claim, and a draw has no `winningSideKey`.
* Seat 1 plays X and seat 2 plays O.
* Capture is `ANALYTICS` + `VISUAL_BOARD` only, through `createBandedBoardValidator`: keypad entry offers an unbanded single.
* The other open questions take the ruleset's own V1 readings: the game ends at once on the completing dart, and there is no solo mode.

### Consequences
* Good, because the claims, the line and the draw are all derived on read from stored darts.
* Good, because the play page is the shared seat-race page, with a new grid bar in its `between` slot.
* Bad, because keypad players cannot play it.

### Confidence
High. The grid follows the owner's ruling, and the engine tests cover exact beds, kept claims, a mid-visit line, a draw and refolding.

### Revisit When
A custom grid or an all-doubles or all-trebles variant is built, since the grid would then become config.

### Confirmation
`app/tests/modules/game/noughts-and-crosses.engine.module.test.ts`, `app/tests/lib/game/noughts-and-crosses-play.data.test.ts`, `app/tests/services/rulesets/noughts-and-crosses/noughts-and-crosses.validator.test.ts`.

## Pros and Cons of the Options
### Large inner, Small outer, board only
* Good, because it keeps the source's distinction, in the usual darts sense.
* Bad, because keypad capture is ruled out.

### Any single counts
* Good, because keypad capture works.
* Bad, because it drops the source's Small and Large distinction.

### Large outer, Small inner
* Good, because it keeps a distinction.
* Bad, because it reverses the usual sense of the words.

## Evidence / More Information
Decided: 2026-12-19

* The owner's ruling on the decision card, 2026-12-19.
* Rules: `docs/game-rules/rulesets/noughts-and-crosses.md`.
* Code: `app/src/modules/game/noughts-and-crosses.engine.module.ts`, `app/src/lib/game/noughts-and-crosses-play.data.ts`, `app/src/components/layout/games/NoughtsSeatGrid.astro`.
