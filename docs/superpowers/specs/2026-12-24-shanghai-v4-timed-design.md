# Shanghai V4, timed — design

This spec is for the builder of ruleset version `SHANGHAI_V4`. It gives Shanghai a timed solo mode and makes that mode a routine step. Rules source: `docs/game-rules/rulesets/shanghai.md`.

## Intent

A player can put Shanghai in a routine for any number of minutes, and can play the same timed game on its own. An unchanged setup must play as V3 does.

The owner decided the central rule: when a run finishes before the time is up, a new run starts, and the summary shows the runs completed and the best run.

## Goals and non-goals

- Goal: a timed mode for one player, 3 to 30 minutes, under both capture modes.
- Goal: `SHANGHAI_V4` as a GAME step, with two templates in the routine builder.
- Goal: sessions stored under V1, V2 and V3 replay and resume unchanged.
- Non-goal: a timed 1v1.
- Non-goal: a free round range. The five presets stay.
- Anti-goal: an edit of a live schema or a stored fact.

## Rules decided

| Question | Choice | Reason |
| --- | --- | --- |
| What happens after the last round? | The next run starts at the range start, score 0 | Owner's decision |
| What is the result? | Finished runs, the best finished run, the cut run's score, accuracy | Owner's decision, plus the two figures the play screen already keeps |
| Can the cut run be the best run? | No | It has fewer darts, or the same darts on fewer numbers |
| Does a Shanghai win? | No, a timed game is score-only | An instant win would end a run after one visit |
| What does Hard halve? | The current run's score only | Finished runs are results |
| When does the game end? | At the clock, or at the third dart of the visit in hand | Every visit holds 3 darts |
| Seats | 1 when timed, else 1 or 2 with DartBot | Two seats on one clock have no fair turn order |

## Config

`ShanghaiV4Config`, strict, is V3's config with two more keys:

| Key | Values |
| --- | --- |
| `duration_type` | `UNTIMED`, `MINUTES` |
| `duration_value` | null when untimed, else 3 to 30 minutes |

Refused: `MINUTES` with `instant_win` true, minutes outside the bounds, minutes on an untimed game, and a range that ends before it starts.

## Engine

- Kernel: Track. `advanceToEnd` finishes the range; the engine banks the score and `restartOnEnd` raises the best run, counts the run and moves the seat to the range start.
- The seat carries `runs` (`ended` and `completed` in runs, `best` in points) and `banked` (in points), both absent when untimed.
- `foldShanghaiState` takes `timerExpired`. The seat is complete once the clock ran out, a visit has been closed and none is open.
- The number of a visit is the range start plus the visit index modulo the range length. The upload validator, the results and the statistics fold read it from one helper.

## Persistence

Unchanged. Capture pairs: `RECREATIONAL` with `DETAILED_DARTS`, `ANALYTICS` with `VISUAL_BOARD`. One `EXERCISE_BLOCK` stage per seat, one `turns` row per visit, one `darts` row per dart. `turns.total_score` is the visit's change to all points together, so a halving is negative and a restart is not a loss. Nothing about runs is stored.

## Screens

Drawn in the Screens artifact, `Game Screens.html#shanghai-timed`, and approved by the owner on 2026-12-24.

- Setup: DURATION, `Untimed` or `Timed`; `Timed` shows a MINUTES slider (3 to 30, default 10) and hides the win rule. With a second seat DURATION is hidden.
- Play: the clock with its pause control, a `Best run` tile, and `RUN 2 · ROUND 4 OF 10` as the subtitle.
- Result: `Time — 2 runs, on 5`, with the runs, the best run, the cut run's score and accuracy.
- Routine step: the same interface in the step panel; the summary rows are Runs, Best run and Accuracy.

## Routine step

`ROUTINE_GAME_STEPS` and `STEP_ADAPTERS` gain `SHANGHAI_V4`. The step's minutes replace `duration_value` at start. Templates: numbers 1 to 10 and numbers 11 to 20, Normal, 10 minutes.

## Statistics

The aim fold restarts the range as the engine does. `shanghai-count` skips timed games, as it skips every score-only session. A session's stored points can cover several runs; the pages show averages and rates, which stay comparable.
