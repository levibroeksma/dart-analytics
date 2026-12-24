# Baseball Darts V2 (timed, routine step) — design

This spec is for the builder of ruleset version `BASEBALL_V2`. It adds a solo timed mode to Baseball Darts, so the game can be a routine step. Rules source: `docs/game-rules/rulesets/baseball-darts.md`. Screens: `Game Screens.html` § Baseball Darts (timed, routine step) in the Screens artifact.

## Intent

A player can throw Baseball for a set number of minutes, alone or as a step in a routine. The default setup must play as today.

## Goals and non-goals

- Goal: `BASEBALL_V2` is routine-eligible (`09-Training/01-Routines.md` § 11), with one system template.
- Goal: stored `BASEBALL_V1` sessions replay, resume and count in statistics unchanged.
- Non-goal: timed 1v1, extra innings, or any other open row of the rules file.
- Anti-goal: a new table, a new stored fact or an edit of the V1 schema.

## Words

A finished set of nine innings is a **game**. The owner's ruling says "runs completed" and "best run"; in Baseball a run is a point, so the copy says games.

## Approaches

| Approach | Trade-off |
| --- | --- |
| **A. V2 is the timed mode only; nine innings stays on V1 (chosen)** | The seat cap of 1 enforces solo. `session-result` groups personal bests by ruleset version, so a timed total never competes with a 27-dart total. |
| B. V2 carries both modes | Needs a seat rule that reads the config, and mixes both totals under one personal best. |

## Configuration

| Field | Values | Default |
| --- | --- | --- |
| `duration_type` | `MINUTES` | `MINUTES` |
| `duration_value` | 3 to 30, whole minutes | 10 |

The setup form starts `BASEBALL_V2` when Time is picked and no opponent is seated, else `BASEBALL_V1`.

## Rules

| Topic | Decision | Source |
| --- | --- | --- |
| Inning 9 closes before time is up | A new game starts at inning 1 with 0 runs | Owner, 2026-12-24 |
| Time runs out mid-visit | The visit at the board is played out, then the session ends | Shipped timed games |
| Time runs out between visits | The session ends at once if a visit has closed; with no dart thrown, one visit is played | Around the Clock V2 |
| Best game | The most runs in one completed game. None completed: a dash | Owner, 2026-12-24 |
| Unfinished game | Counts in total runs, runs per inning and accuracy, never as a completed or best game | This spec |

A game that closes on the last visit after expiry counts as completed.

## Persistence

No schema change. Capture and input mode: `RECREATIONAL` with `DETAILED_DARTS`, `ANALYTICS` with `VISUAL_BOARD`; a routine step uses the second pair. One `EXERCISE_BLOCK` stage for the seat (`PER_SEAT`), 1 `turns` row per inning, 1 `darts` row per dart. A closed turn's `total_score` is the runs of that inning, as in V1. The game number and the inning are derived: turn `n` (from 0) is inning `n mod 9 + 1` of game `floor(n / 9) + 1`.

The validator checks a turn's runs against that inning, so it takes the turn number modulo 9.

## Screens

| Screen | Change |
| --- | --- |
| Setup | Duration toggle (Nine innings, Time) and a minutes slider. Hidden once an opponent is seated |
| Play | Clock with pause, `GAME 2 · INNING 4 OF 9`, a Best tile |
| Result | Best game, games completed, accuracy, total runs, darts thrown, runs per inning over all games. Values pulse at the same size until saved |
| Routine step | The play screen under the routine header |
| Routine summary | Games completed, best game, total runs, accuracy |

## Statistics and replay

- Aims: `derived-aims` folds V2 through the same reducer, which wraps after inning 9.
- Replay: Game, Inning, Runs and Total per visit. Total is the running total of the session.
- Both use the Baseball layout that V1 has.
