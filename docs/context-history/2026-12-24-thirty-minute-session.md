The Thirty-Minute Session routine ([pending:bobs27-v3-timed-routine-step]):

- New ruleset version `BOBS27_V3` (seed `20261224182553_bobs27_v3_ruleset.sql`, which holds its own 2 capability rows): Easy Bob's 27 with a clock of 3 to 30 minutes, solo, started by a routine step only.
- `BOBS27_V3` and `501_V3` are routine-eligible (`ROUTINE_GAME_STEPS`, `STEP_ADAPTERS`).
- Seed `20261224182554_thirty_minute_session_routine.sql` adds the templates "Bob's 27 (timed)" and "Speed 501" and the system routine.
- `GameStepPanel.astro` wraps every game panel on the routine play page. `FiveOhOneConfirms.astro` holds the 501 dialogs for the game page and the step.
- `boardClockActions()` and `resumeBoardClock()` in `play-screen.data.ts` hold the clock code that Around the Clock and Bob's 27 share.
- Docs: the rules files of the routine, Bob's 27 and 501, `09-Training/01-Routines.md` §11 and §17, the Component Inventory, the File Inventory and the spec of 2026-12-24.
