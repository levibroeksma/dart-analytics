Singles Training V4, Professional, PAW and 180 Around the Clock ([pending:singles-training-v4]):

- New ruleset version `SINGLES_V4` (seed `20261224161254_singles_training_v4_ruleset.sql`, which holds its own 2 capability rows). Its config is V3's plus `target_set` (`NUMBERS_AND_BULL`, `NUMBERS_ONLY`), a fourth `difficulty` (`PROFESSIONAL`) and a third `scoring_mode` (`ONE_EIGHTY`). `SINGLES_V1`, `SINGLES_V2` and `SINGLES_V3` keep their schema and behaviour.
- `singles-training.engine.module.ts` serves V4 with one more hit count and one more points table. Stages, turns and darts are stored as before.
- `SINGLES_V4` takes 1 or 2 seats and a DartBot. The setup form always starts it; older sessions resume, replay and play again on their own version.
- `SinglesTrainingSetupForm.astro` renders its 4 choices with the shared `ToggleSetting.astro`, whose `hint` is now optional. TARGETS is new, and SCORING now shows on the keypad too.
- `training-result` groups `SINGLES_V4` runs by `target_set`; older group keys do not change.
- Docs: `docs/game-rules/rulesets/singles-training.md`, `06-API/04-Endpoint-Contracts.md`, `08-DartBot.md`, `10-Statistics/`, `04-Architecture-patterns.md`, the Component Inventory, the File Inventory, the spec and the plan of 2026-12-24.
