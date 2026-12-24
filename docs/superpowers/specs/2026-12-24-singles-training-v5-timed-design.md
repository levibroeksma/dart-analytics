# Singles Training V5, timed: design

This spec is for the builder of ruleset version `SINGLES_V5`, which makes Singles Training playable as a routine step. Rules source: `docs/game-rules/rulesets/singles-training.md`, section Timed. Decision record: `decisions/game-engine/pending-singles-training-v5.md`.

## Goals and non-goals

- Goal: one player plays runs until 3 to 30 minutes are up, on its own or as a step.
- Goal: untimed sessions stay on V4 and change in nothing.
- Non-goal: timed 1v1, and per-run statistics.

## Config

`SinglesV5Config` is V4's config plus `duration_type: "MINUTES"` and `duration_value` from 3 to 30.

## Engine and persistence

- Track kernel. The new visit-close policy `restartOnEnd` books an ended run in the seat's `runs` (`ended`, `completed`, `best`) and restarts it.
- Capture: RECREATIONAL with DETAILED_DARTS, or ANALYTICS with VISUAL_BOARD. A step always uses the second.
- Persistence: one `EXERCISE_BLOCK` stage, one `turns` row per visit, one `darts` row per dart. `runs` is derived by replay.
- `expireTimer()` completes the session once no visit is open.

## Screens

| Screen | Change |
| --- | --- |
| Setup | A Duration choice (Untimed, Timed) with a minutes slider. Hidden once an opponent is seated. |
| Play | The clock with pause in the header, the run number in the subtitle, a Best run tile. The other tiles count the run in progress. The board keeps its size. |
| Result | Best run as the large number, runs completed and accuracy beside it. |
| Routine step | The play screen in `GameStepPanel`. |
| Routine summary | Runs completed, Best run, Accuracy. |

The frames are in the Darts Analytics Screens artifact, Game Screens, `#singles-training-timed`. Values that wait for the save keep their existing placeholders.

## Statistics

`training-result` reads the best run and splits V5 on `target_set`. The replay names the run of each visit and ends on the best run. Aims are recovered from the seat's replay, which handles a restart already.
