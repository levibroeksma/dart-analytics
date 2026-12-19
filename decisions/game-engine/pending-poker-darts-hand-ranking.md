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

# Poker Darts plays rounds of one three-dart visit per seat on one shared stage, ranks each visit as a poker hand in its own fold, and settles tied leaders by sudden death

## Context and Problem Statement
Poker Darts (`docs/game-rules/rulesets/poker-darts.md`, Stud format) gives each of two to four seats one visit of three darts a round. Each dart in 1–20 is that number once, twice or three times as "cards"; a bull or miss is dead. The best poker hand takes the round's point, equal best hands draw, most points after the configured rounds wins, and tied leaders play sudden-death rounds. No kernel ranks a hand, and the round, point and sudden-death state must come from the stored darts alone.

## Decision Drivers
* Every card is read from a dart's number and ring, so no new column is needed.
* Straights and flushes are judged on the three darts, not on the card count.
* Sudden death must be replayable: which seats still throw follows from the stored darts.
* Reuse the shared seat-race play page and standings sheet.

## Considered Options
* A hand-written fold on the dart engine shell over one `SHARED` stage.
* One stage per round.
* The Visit points kernel, scoring each visit's hand as points.

## Decision Outcome
Chosen option: "A hand-written fold on the dart engine shell over one `SHARED` stage", because a round's result is a comparison of hands across seats, which no kernel's per-visit total expresses.

* Each turn is one seat's visit of three darts, in seat order; a round closes when every seat still in has thrown. `pokerHand` reads the cards and the darts; `comparePokerHands` ranks the category, then the five-or-more count, then group numbers.
* A single best hand scores 1 point and records the seat's best winning hand; a shared best hand draws the round.
* After the last configured round a single leader wins. Otherwise the leaders alone throw sudden-death rounds until one round has a single best hand; a shared best replays among the same seats.
* The ruleset's own V1 readings decide its open points: bulls are dead cards, 19-20-1 is no straight, and the rounds default to 5 (1–20).

### Consequences
* Good, because round, points, contenders and winner are all derived on read from the stored darts.
* Good, because the play page and results sheet are the shared seat-race ones, with Hand and Best win tiles.
* Bad, because one more engine is hand-written rather than kernel-bound.

### Confidence
High: the ranking is the ruleset's, and the engine tests cover every category, ties, draws, the last round and sudden death.

### Revisit When
Draw Poker Darts (re-throws) or chip betting is built: both need state no dart records.

### Confirmation
`app/tests/modules/game/poker-darts.engine.module.test.ts`, `app/tests/lib/game/poker-darts-seats.test.ts`, `app/tests/lib/game/poker-darts-play.data.test.ts`.

## Pros and Cons of the Options
### Hand-written fold over one shared stage
* Good, because the fold sees every seat's hand when it closes a round.
* Bad, because the fold is the game's own.

### One stage per round
* Good, because a round would be a visible unit in the facts.
* Bad, because sudden-death rounds and their contenders still need the whole game's state, and the shell's shared seat rota already walks one stage.

### Visit points kernel
* Good, because it already walks rounds and totals.
* Bad, because a hand is only meaningful against the other seats' hands in the same round, not as a points total.

## Evidence / More Information
Decided: 2026-12-19

* Rules: `docs/game-rules/rulesets/poker-darts.md` (How to play, Capture, Open questions).
* Code: `app/src/modules/game/poker-darts.engine.module.ts`, `app/src/lib/game/poker-darts-seats.ts`, `app/src/lib/game/poker-darts-play.data.ts`.
