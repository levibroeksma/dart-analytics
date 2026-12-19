---
id: pending
status: accepted
date: 2026-12-19
origin: contemporaneous
original-date:
tags: [game-engine, engine, play-page]
scope: repository
decision-makers: [agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# Shove Ha'penny plays one shared stage for two seats, gifts each dart's surplus marks to the opponent's same bed, and ends on the dart that closes a ninth bed

## Context and Problem Statement
Shove Ha'penny (`docs/game-rules/rulesets/shove-hapenny.md`) has two seats close beds 1 to 9 with three marks each (single 1, double 2, treble 3). Marks past what the thrower's bed needs are gifted to the opponent's same bed, so one dart can change both seats. The first seat to close all nine beds wins at once. No kernel walks a dart that marks two seats, and the ruleset left four open questions with V1 readings.

## Decision Drivers
* A dart's gift must be derived from stored darts only, with no new column.
* The game must end on the exact dart that closes a ninth bed, mid-visit if need be.
* Reuse the shared play parts (seat-race play page, marks ladder bar, standings sheet).
* Build without blocking on the open questions where the ruleset already states a V1 reading.

## Considered Options
* A hand-written fold on the dart engine shell over one `SHARED` stage.
* The marks-close kernel per seat (Cricket-style).
* Per-seat stages with a cross-seat gift pass after each visit.

## Decision Outcome
Chosen option: "A hand-written fold on the dart engine shell over one `SHARED` stage", because a single dart changes both seats' beds and the game can end on any dart.

* The fold walks every dart in throw order. A dart on beds 1 to 9 fills the thrower's bed up to three; the surplus fills the opponent's same bed up to three; anything past that is lost. A dart in a bed the thrower has closed is wholly gifted. Darts on 10 to 20, the bull or off the board are dead.
* Visits are three darts and alternate in setup order. The game ends on the dart that closes a ninth bed: the thrower wins if its own ninth bed closed, even when the same dart closed the opponent's; otherwise the opponent wins on the gift.
* The open questions take the ruleset's V1 readings: "same visit" reads as "same dart"; gift overflow past the opponent's three is lost; two seats only; a closed bed's darts are wholly gifted.
* The marks ladder bar gains a nine-column layout for the thrower's beds.

### Consequences
* Good, because gifts, losses and the winner are read straight from the stored darts, so replay and stats need nothing new.
* Good, because the play page, ladder bar and standings sheet are the shared ones.
* Bad, because one more engine is hand-written rather than kernel-bound.

### Confidence
High: the rules are the ruleset's, and the engine tests cover own marks, gifts, lost overflow, a gift that wins the game and the refold.

### Revisit When
More than two seats, teams, the Extended Board or the No-Gift Variant is built, or the owner answers an open question differently.

### Confirmation
`app/tests/modules/game/shove-hapenny.engine.module.test.ts`, `app/tests/lib/game/shove-hapenny-seats.test.ts`, `app/tests/lib/game/shove-hapenny-play.data.test.ts`.

## Pros and Cons of the Options
### Hand-written fold over one shared stage
* Good, because one walk in throw order handles gifts and the mid-visit finish.
* Bad, because the fold is the game's own.

### Marks-close kernel per seat
* Good, because Cricket-style marks are already modelled there.
* Bad, because it books marks for the thrower only and has no gift to another seat.

### Per-seat stages with a gift pass
* Good, because each seat's own marks stay on its stage.
* Bad, because a gift crosses stages and the finish can fall mid-visit, which a per-visit pass cannot place.

## Evidence / More Information
Decided: 2026-12-19

* Rules: `docs/game-rules/rulesets/shove-hapenny.md` (How to play, Capture, Open questions).
* Code: `app/src/modules/game/shove-hapenny.engine.module.ts`, `app/src/lib/game/shove-hapenny-seats.ts`, `app/src/lib/game/shove-hapenny-play.data.ts`, `app/src/components/layout/games/MarksLadderBar.astro`.
