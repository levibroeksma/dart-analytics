---
id: pending
status: accepted
date: 2026-12-18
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

# Blackjack Darts plays one shared stage of one visit per seat, ends a visit on a stick action, the third dart or a bust, and ranks hands on one scale

## Context and Problem Statement
Blackjack Darts (`docs/game-rules/rulesets/blackjack-darts.md`) gives each of two to four seats one visit of up to three darts. The thrower adds each dart's board score and may stick after any dart; over 21 is a bust. 21 within two darts is a Blackjack, then a plain 21, then totals 20 to 0, then a bust. The best single hand wins and a shared best hand draws. The engine had to store the stick, which is not a dart, and to rank hands without a kernel that knows either rule.

## Decision Drivers
* A stick must survive replay with no new column: the stored facts are darts and turns.
* The two-dart Blackjack must be told apart from a three-dart 21, which a visit total cannot do.
* The result must follow the source's ranking and draw rule exactly.
* Reuse shared play parts (the Stop key, the seat-race play page, the standings sheet).

## Considered Options
* A hand-written fold on the dart engine shell, one `SHARED` stage, a `STICK` visit action.
* The Visit points kernel per seat with a stop action (Golf Darts).
* Quick-score capture with a stick key.

## Decision Outcome
Chosen option: "A hand-written fold on the dart engine shell, one `SHARED` stage, a `STICK` visit action", because the game is one visit per seat and its ranking is not a points total.

* Each seat's visit is its first turn on the shared stage, in seat order. The visit ends on a `STICK` action (stored as the turn's `completedAt` before three darts, as Golf Darts' Stop), on the third dart, or at once on a dart that takes the total over 21.
* A finished visit ranks on one scale: Blackjack above a plain 21 above totals 20 to 0 above a bust. `scoreCompareOutcome` names the single best seat; a shared best is a `TIE` (a draw).
* The ruleset's open questions take its own V1 readings: only a tie for the best hand matters; a two-dart 21 finished with a third dart (which must miss) is a plain 21; no single-seat mode.
* The shared Stop key gains a `label` prop, so Blackjack shows it as "Stick".

### Consequences
* Good, because the stick and the dart count are read straight from the stored turn, so replay and stats need nothing new.
* Good, because the play page, results sheet and Stop key are the shared ones.
* Bad, because one more engine is hand-written rather than kernel-bound.

### Confidence
High: the rules are the ruleset's, and the engine tests cover every rank, the bust, the stick and the draw.

### Revisit When
Multi-round play (most rounds won, cumulative totals, rotating order) is built: each round would open its own stage.

### Confirmation
`app/tests/modules/game/blackjack-darts.engine.module.test.ts`, `app/tests/lib/game/blackjack-darts-seats.test.ts`, `app/tests/lib/game/blackjack-darts-play.data.test.ts`.

## Pros and Cons of the Options
### Hand-written fold with a STICK action
* Good, because the rank needs the dart count and the bust, which the fold reads directly.
* Bad, because the fold is the game's own.

### Visit points kernel per seat
* Good, because Golf Darts already stops a visit early on it.
* Bad, because its per-seat stages and points total do not fit one shared round ranked by hand.

### Quick-score capture
* Good, because one tap per visit is faster.
* Bad, because a visit total cannot tell a Blackjack from a three-dart 21, nor show a stick.

## Evidence / More Information
Decided: 2026-12-18

* Rules: `docs/game-rules/rulesets/blackjack-darts.md` (How to play, Capture, Open questions).
* Code: `app/src/modules/game/blackjack-darts.engine.module.ts`, `app/src/lib/game/blackjack-darts-seats.ts`, `app/src/lib/game/blackjack-darts-play.data.ts`, `app/src/components/layout/games/StopKey.astro`.
