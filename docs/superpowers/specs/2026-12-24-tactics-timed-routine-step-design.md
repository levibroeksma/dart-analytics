# Tactics timed run and routine step (`TACTICS_V3`)

Input: `docs/game-rules/rulesets/tactics.md` (V3 rows). Frames: Darts Analytics
Screens artifact, Game Screens page, "Tactics (timed, routine step)"; the build
waits for the owner's approval of those frames.

## Scope

- `TACTICS_V3` is the timed solo ruleset and nothing else. Untimed solo keeps
  starting `TACTICS_V1`; 1v1 keeps starting `TACTICS_V2`. No existing version
  changes.
- It becomes a `GAME` routine step (`09-Training/01-Routines.md` §11).
- Built on the Cricket branch (`CRICKET_V3`), which adds the timed option to the
  marks kernel. Tactics supplies its rules and objective list only.

## Behaviour

- Config: `duration_type: "MINUTES"`, `duration_value` 3–30 minutes, default 10.
- The dart that closes the ninth objective ends its visit. The next visit starts
  a new run on a clean board (owner's ruling, 2026-12-24).
- At 0 the open visit is played out, then the session completes. With no open
  visit it completes at once.
- Undo across a run boundary restores the previous run's marks, because state is
  folded from the log.

## Results

- Standalone: runs completed (runs), best run (darts), marks per round, and the
  best run's darts-to-close grid. With no completed run, best run is a dash and
  the grid shows the open run.
- Step summary rows: runs completed, best run, marks per round.
- Marks per round covers every dart of the session, the open run included.

## Persistence

- Capture pairs: RECREATIONAL + DETAILED_DARTS and ANALYTICS + VISUAL_BOARD.
- Stage: one `EXERCISE_BLOCK`. Each visit is one `turns` row of 1–3 `darts` rows
  with no intent; `score` is the board score. Runs are folded, never stored.
- No migration. One timestamp-named seed: the ruleset version, its capability
  rows and one `GAME` exercise template. Setup reuses the existing preset.

## Surfaces

- Setup: an Untimed / Timed choice with a minutes slider, solo only.
- Play: the header clock with pause and the run number; the board keeps its size.
- Routine play page: a Tactics panel through the shared game panel wrapper.
- `ROUTINE_GAME_STEPS` and `STEP_ADAPTERS` each gain `TACTICS_V3`.
- Statistics and replay: the marks section must read a session as several runs.

## Out of scope

Timed 1v1, Strict, Minnesota Cricket, a timed Mickey Mouse.
