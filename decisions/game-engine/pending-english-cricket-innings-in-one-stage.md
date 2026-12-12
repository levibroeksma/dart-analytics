---
id: pending
status: accepted
date: 2026-12-12
origin: contemporaneous
original-date:
tags: [game-engine, engine, stage, visit]
scope: repository
decision-makers: [agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# English Cricket plays both innings in one shared stage and derives the innings from wickets

## Context and Problem Statement
English Cricket (`docs/game-rules/rulesets/english-cricket.md`) is two innings: one seat bats (runs = visit total − 40) while the other bowls at the bull for wickets, and the tenth wicket ends the innings at once and swaps the roles. The rules doc proposed one `LEG` stage per innings. The dart engine shell opens exactly one stage per game and closes a visit only through `isVisitOpen`.

## Decision Drivers
* The shell has no hook to open a second stage mid-game.
* The tenth wicket must close the bowler's visit early, and the seat that just bowled bats next (it throws two visits in a row).
* A bowler aims at either bull, and a stored intention needs a ring (`chk_dart_target_consistency`).

## Considered Options
* A hand-written engine that opens a `LEG` per innings.
* The dart engine shell with one `SHARED` stage; the innings, roles and rota derived in the fold.

## Decision Outcome
Chosen option: "one `SHARED` stage on the dart engine shell", because the innings is fully determined by the wicket count, so storing it as a stage adds nothing the fold cannot derive. Batting visits step through `applyVisitPointsTurn` with `points` = total − 40 (floored at 0); the fold counts the bowler's wickets (outer bull 1, inner bull 2, capped at ten), flags the turn that took the tenth so `isVisitOpen` closes it, and names the next thrower (the new batter after an innings closes, else the other seat). Darts store no intention. V1 seats two.

### Consequences
* Good, because the shell, the kernel and the upload path are unchanged.
* Bad, because a statistic that wants per-innings facts must re-derive the innings from the darts rather than read a stage.
* Neutral, because bowling darts carry no intention, so aim statistics do not count them as bull attempts (as Indy 500's pit stops).

### Confidence
High — engine tests cover runs, wickets, the cap, the innings swap with the bowler batting next, the draw, the winner and the fold from facts.

### Revisit When
A statistic needs per-innings facts, or the shell gains multi-stage games.

### Confirmation
`app/tests/modules/game/english-cricket.engine.module.test.ts`.

## Pros and Cons of the Options
### One shared stage, innings derived
* Good, because no new engine machinery.
* Bad, because the stored stages do not mark the innings.

### A LEG per innings, hand-written
* Good, because the stored facts would mark each innings.
* Bad, because it means a hand-written engine outside the shell for one game.

## Evidence / More Information
Decided: 2026-12-12

* Rules: `docs/game-rules/rulesets/english-cricket.md` (How to play, Capture).
