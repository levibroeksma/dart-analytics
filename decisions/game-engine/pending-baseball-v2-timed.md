---
id: pending
status: accepted
date: 2026-12-24
origin: contemporaneous
original-date:
tags: [game-engine, baseball, ruleset, routines]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Timed Baseball Darts is a solo ruleset version of its own, repeating games until the clock ends

## Context and Problem Statement
A game can be a routine step only when it has a native timed mode, and Baseball Darts ended after 27 darts. The owner chose Baseball as one of the games to make playable as a routine step. Its nine innings take about five minutes, less than most steps.

## Decision Drivers
* A step's minutes must be the game's own clock (`09-Training/01-Routines.md` § 11).
* Personal bests group by ruleset version, so a timed total must not compete with a 27-dart total.
* Stored `BASEBALL_V1` sessions must replay and count unchanged.

## Considered Options
* `BASEBALL_V2` holds the timed mode only, solo.
* `BASEBALL_V2` holds both modes and replaces V1 at setup.
* Timed play adds runs up over endless innings, with no separate games.

## Decision Outcome
Chosen option: "`BASEBALL_V2` holds the timed mode only, solo", because the seat cap of 1 enforces solo play with no rule that reads the config, and each mode keeps its own personal best. When inning 9 closes before time is up, a new game starts at inning 1 with 0 runs. The summary shows the games completed and the best one. When time runs out, the visit at the board is played out.

### Consequences
* Good, because V1's config, state and stored sessions do not change.
* Good, because the aims fold and the replay reuse one reducer for both versions.
* Bad, because the setup form picks between two ruleset versions, so a change to the shared rules must be checked against both.
* Neutral, because an unfinished game counts in total runs and accuracy but never as a completed or best game.

### Confidence
High — the timed Around the Clock step works the same way, and the owner approved the screens.

### Revisit When
A timed 1v1 is wanted, or the statistics need to read both versions as one personal best.

### Confirmation
`app/tests/modules/game/baseball.engine.module.test.ts` (timed: restart, best game, expiry, undo), `app/tests/services/session-seats.service.test.ts` (one seat) and `app/tests/services/routines/baseball-template-seed.test.ts`.

## Pros and Cons of the Options
### `BASEBALL_V2` holds the timed mode only, solo
* Good, because the seat rule and the personal best follow from the version key.
* Bad, because the two modes live under two keys.

### `BASEBALL_V2` holds both modes and replaces V1 at setup
* Good, because setup always starts one version.
* Bad, because timed and 27-dart totals would share one personal best, and seats would need a rule that reads the config.

### Timed play adds runs up over endless innings
* Good, because no game boundary is needed.
* Bad, because the result says how fast the player threw, not how well, and it has no best game to beat.

## Evidence / More Information
Decided: 2026-12-24

* `docs/superpowers/specs/2026-12-24-baseball-v2-timed-design.md`: design, with the owner's ruling that a finished run starts a new one until time is up, and the approved screens.
