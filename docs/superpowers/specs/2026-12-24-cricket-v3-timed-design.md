# Cricket V3, timed: design

This spec is for the builder of ruleset version `CRICKET_V3`, which makes Cricket playable as a routine step. Rules source: `docs/game-rules/rulesets/cricket.md`. Decision record: `decisions/game-engine/pending-cricket-v3-timed-runs.md`.

## Goals and non-goals

- Goal: one player closes out run after run until 3 to 30 minutes are up, on its own or as a step.
- Goal: the mode lives in the marks kernel, so Tactics can take it over.
- Goal: untimed sessions stay on V1 and V2 and change in nothing.
- Non-goal: timed 1v1.

## Config

`MarksTimedConfig`: `duration_type: "MINUTES"` and `duration_value` from 3 to 30.

## Engine and persistence

- Marks kernel. `foldMarks` takes an optional clock. With one, a closed-out seat books its run in `runs` (`finished`, `objectiveHits`, `trebleHits`) and starts clean.
- Capture: RECREATIONAL with DETAILED_DARTS, or ANALYTICS with VISUAL_BOARD. A step always uses the second.
- Persistence: one `EXERCISE_BLOCK` stage, one `turns` row per visit, one `darts` row per dart. `runs` is derived by replay.
- `expireTimer()` completes the session once no visit is open.

## Screens

| Screen | Change |
| --- | --- |
| Setup | A Duration choice (Untimed, Timed) with a minutes slider. Hidden once an opponent is seated. |
| Play | The clock with pause in the header, the run number in the subtitle, "Darts this run" as the caption. The board keeps its size. |
| Result | Runs as the large number, best run and marks per round beside it, darts and trebles, then the best run's closing darts. |
| Routine step | The play screen in `GameStepPanel`. |
| Routine summary | Runs completed, Best run, Marks / round, Darts. |

The frames are in the Darts Analytics Screens artifact, Game Screens, `#cricket-timed`. Values that wait for the save keep their existing placeholders.

## Statistics

The `marks` section sums every count over the session's runs, and each finished run is a close-out. The replay names the run of each visit and ends on the runs finished.
