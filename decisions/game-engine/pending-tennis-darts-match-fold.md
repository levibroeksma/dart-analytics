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

# Tennis Darts folds a whole match from its darts on one shared stage, takes the who-throws-first seat as First server, and plays the ruleset's proposed readings

## Context and Problem Statement
Tennis Darts (`docs/game-rules/rulesets/tennis-darts.md`) scores tennis on the board. Each point the server throws a visit at the current half and the receiver has to beat it; a server's first-dart double is an Ace. Points build games (deuce and advantage), sets to four games with a 3–3 tiebreak, and a match of 1, 3 or 5 sets. The throwing order is not a plain rota: the server throws twice in a row after an Ace, the serve passes per game, and the tiebreak alternates per point. The ruleset left the stage granularity, the First server's capture and five rule readings open, each with a proposed reading.

## Decision Drivers
* Every point, game, set and Ace must be derived from stored darts, with no new column.
* The active seat must follow the serve and the receiver, not alternate visits.
* The opening throw is played off the record.

## Considered Options
* One `SHARED` stage for the whole match, a hand-written fold that walks every dart in order.
* One stage per game (a tiebreak being one).
* A First server field in the config.

## Decision Outcome
Chosen option: "One `SHARED` stage for the whole match, a hand-written fold that walks every dart in order", with the First server taken from setup's who-throws-first step.

* The fold derives the server, the phase (serve or return), the half, the server's posted total, games, sets, tiebreak and the active seat from the darts alone.
* A visit closes at three darts, or at one when the server's first dart is an Ace; `isVisitOpen` reads the fold's open-visit dart count.
* The config holds only `sets` (1, 3 or 5); the seat picked to throw first serves the first game.
* The proposed readings are played as written: the bulls are not doubles for an Ace; the tiebreak's first server is the seat due to serve; the other seat serves the next set; the half alternates every tiebreak point starting Left; Tennis Darts uses the Aces source's halves.
* Capture is `RECREATIONAL` + `DETAILED_DARTS` and `ANALYTICS` + `VISUAL_BOARD`, through `createThreeDartValidator`.

### Consequences
* Good, because the match is one fact log and the shell's undo and refold work unchanged.
* Good, because the play page is the shared seat-race page; the half sits in the thrower's seat card (`rows` slot) so the visual board keeps its full size, as Noughts and Crosses' grid does (D0622).
* Bad, because per-game stages would show games in a session replay directly; here the replay rebuilds them from the fold.

### Confidence
High. The engine tests cover the half values, the Ace, the receiver's tie, deuce, the tiebreak's alternating serve, set and match ends, the next set's server, undo and refolding.

### Revisit When
Doubles (2v2) or the No-Ace variant is built.

### Confirmation
`app/tests/modules/game/tennis-darts.engine.module.test.ts`, `app/tests/lib/game/tennis-darts-play.data.test.ts`, `app/tests/services/rulesets/tennis-darts/tennis-darts.validator.test.ts`.

## Pros and Cons of the Options
### One shared stage, whole-match fold
* Good, because it needs no stage logic and undo crosses game ends.
* Bad, because the replay has no stage per game.

### One stage per game
* Good, because games are visible as stages.
* Bad, because `stageFor` would have to open a stage on a closing record that may be an Ace, and staged undo adds risk for no rule gain.

### First server in the config
* Good, because it matches the ruleset's config table.
* Bad, because setup already has a who-throws-first step that does the same job.

## Evidence / More Information
Decided: 2026-12-19

* Rules: `docs/game-rules/rulesets/tennis-darts.md` (Open questions, proposed readings).
* Code: `app/src/modules/game/tennis-darts.engine.module.ts`, `app/src/lib/game/tennis-darts-play.data.ts`, `app/src/components/layout/games/TennisSeatHalf.astro`.
