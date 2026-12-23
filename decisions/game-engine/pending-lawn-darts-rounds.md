---
id: pending
status: accepted
date: 2026-12-23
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

# Lawn Darts settles each round from the throw order on one shared stage, with seat 1 throwing first every round and an empty config

## Context and Problem Statement
Lawn Darts (`docs/game-rules/rulesets/lawn-darts-indoor.md`) is played at the bull. Each round both seats throw two darts; an inner bull is a ringer worth 3, the seat with more ringers gains the difference, a gain past 21 is a bust, and the first to exactly 21 wins. The ruleset leaves open who throws first each round and how a round sits in the throw log.

## Decision Drivers
* Ringers, each round's gain, busts and the winner must be derived from stored darts, with no new column.
* One seat's ringers cancel the other's, so the seats share state.
* Nothing in V1 is configurable.

## Considered Options
* Seat 1 throws first every round; a round is two two-dart turns on one shared stage.
* The first thrower alternates each round.
* The trailing seat throws first.

## Decision Outcome
Chosen option: "Seat 1 throws first every round", the ruleset's V1 reading, confirmed by the owner on 2026-12-23. The source gives no order beyond a bull throw at the start, and a fixed order keeps the round derivable from the turn count alone.

* The engine is hand-written on the dart engine shell over one `SHARED` stage, through the shared dart walk (`dartWalkSpec`, which gains an `intent` option). A round is derived from the throw order: seat 1's two-dart turn, then seat 2's.
* Every dart's intent is the inner bull; only `INNER_BULL` is a ringer.
* `settleRound` runs on seat 2's second dart: more ringers gains the difference times 3, equal ringers gain nothing, and a gain past 21 is void and counted as a bust.
* The game ends on the dart that settles a round with a seat on exactly 21.
* The config is a strict empty object; the setup is a locked form.
* Capture is `RECREATIONAL` + `DETAILED_DARTS` and `ANALYTICS` + `VISUAL_BOARD`, through `createThreeDartValidator` with at most two darts a turn.
* The play screen is the shared `NumberBullMissPlayScreen` with no bar, so the visual board keeps its full size; tiles show the round's ringers and the game's ringers.

### Consequences
* Good, because rounds, gains, busts and the winner are all derived on read from stored darts.
* Good, because the play page reuses the shared screen without a new component.
* Bad, because seat 1 always has the first throw of a round, which the source may not intend.

### Confidence
High. The engine tests cover cancellation, ties, busts, the exact finish and refolding.

### Revisit When
Handly Cup, 2v2 teams, or a different throw order is built.

### Confirmation
`app/tests/modules/game/lawn-darts.engine.module.test.ts`, `app/tests/lib/game/lawn-darts-play.data.test.ts`, `app/tests/services/rulesets/lawn-darts/lawn-darts.validator.test.ts`.

## Pros and Cons of the Options
### Seat 1 first every round
* Good, because the round follows from the turn count.
* Bad, because seat 1 never answers the other seat's darts.

### Alternate each round
* Good, because both seats lead equally.
* Bad, because the source does not say so.

### Trailing seat first
* Good, because the trailing seat sees no target to chase.
* Bad, because the order then depends on the score, which the source does not describe.

## Evidence / More Information
Decided: 2026-12-23

* Rules: `docs/game-rules/rulesets/lawn-darts-indoor.md` (Open questions, V1 readings).
* Code: `app/src/modules/game/lawn-darts.engine.module.ts`, `app/src/lib/game/lawn-darts-play.data.ts`, `app/src/modules/game/dart-walk.module.ts`.
