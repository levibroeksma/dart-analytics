---
id: pending
status: accepted
date: 2026-12-18
origin: contemporaneous
original-date:
tags: [game-engine, engine, play-page, setup]
scope: repository
decision-makers: [owner, agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# Bingo Darts deals each seat's card at setup into the config, and marks it with the marks-close bookkeeping on per-seat stages

## Context and Problem Statement
Bingo Darts (`docs/game-rules/rulesets/bingo-darts.md`) gives each of two to four seats a card of five numbers from 1–20, dealt at random. A dart on the thrower's own card marks its number by ring (single 1, double 2, treble 3); three marks close it and extra marks are lost; the first seat to close its card wins at once. The ruleset left open how the deal is stored and whether two cards may share a number.

## Decision Drivers
* The deal is a fact of the game, not a fold over darts, so it has to be stored; nothing derived may be.
* The owner ruled (2026-12-18): no number is on two cards.
* Seat-indexed per-seat config already exists (Killer's and Castle's `seat_numbers`).
* No dart affects another seat's card.
* Design first: the screens are drawn and approved before the PR.

## Considered Options
* `cards` in the config, one per seat in seat order, dealt by the setup page at Start; a hand-written fold on `marks-close.module` with `PER_SEAT` stages.
* A seeded deal (a stored seed the fold expands into cards).
* The Marks kernel (`marks-kernel.module`).

## Decision Outcome
Chosen option: "`cards` in the config, marks-close bookkeeping", because the cards are the game's own setup and read plainly in the snapshot, and the per-seat marks bookkeeping (cap at three, extra marks lost, close mid-visit) already exists.

- `BingoDartsConfig` holds 2–4 cards of five different numbers 1–20; a refinement refuses a number on two cards (the owner's ruling, 2026-12-18: every card is different). The preset carries a valid two-seat deal; `dealBingoCards` deals fresh cards for the seated count at Start and sends them as overrides.
- `foldBingoDartsState` folds each seat's own darts with `applyMarksDart` over `bingoHit` (the card number's ring marks; off-card, bull and miss mark nothing). The first seat to close its card wins; later darts are refused. `wouldComplete` is the closing dart.
- The Marks kernel is not used: its two-seat path is a points duel and its many-seat path waits for every seat, while Bingo is a first-to-finish race. The engine is `HAND_WRITTEN`.
- Play: `NumberBullMissPlayScreen` (four seats) with `MarksLadderBar`, now configurable, showing the thrower's card; results use `StandingsSummary` (Closed, Marks, Darts).

### Consequences
* Good, because marks, closes, the winner and the standings are all walked from the darts against the stored cards.
* Bad, because the deal lives in the client at setup; a tampered deal is caught only by the config schema.

### Confidence
High. Engine tests cover marks by ring, off-card darts, extra marks lost, the mid-visit win, refusal after it, rehydration and undo; setup tests check the dealt cards.

### Revisit When
Long-Form, Sequential or Shared-Number Bingo is scheduled.

### Confirmation
`app/tests/modules/game/bingo-darts.engine.module.test.ts`, `app/tests/lib/game/bingo-darts-seats.test.ts`, `app/tests/lib/game/bingo-darts-setup.data.test.ts`.

## Pros and Cons of the Options
### Cards in the config
* Good, because the snapshot shows each card as dealt.
* Bad, because the client deals.

### Seeded deal
* Good, because the snapshot is small.
* Bad, because every reader has to re-run the deal to see a card.

### Marks kernel
* Good, because it owns marks games.
* Bad, because its finish rules are a duel or all-seats-done, not a first-to-finish race.

## Evidence / More Information
Decided: 2026-12-18

* Rules: `docs/game-rules/rulesets/bingo-darts.md` (Capture, Open questions).
* Owner's choice in the project thread (2026-12-18): "No, every card is different".
* Code: `app/src/modules/game/bingo-darts.engine.module.ts`, `app/src/lib/game/bingo-darts-seats.ts`, `app/src/lib/game/bingo-darts-play.data.ts`, `app/src/components/layout/games/MarksLadderBar.astro`.
