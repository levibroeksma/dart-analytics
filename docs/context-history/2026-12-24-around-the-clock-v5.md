Around the Clock V5, the open variants of the rules file ([pending:around-the-clock-v5]):

- New ruleset version `AROUND_THE_CLOCK_V5` (seed `20261224161255_around_the_clock_v5_ruleset.sql`, which holds its own 2 capability rows). Its config adds `variant`, `on_fail`, `bed_rule` and `course`, the `CLOCKWISE` and `COUNTER_CLOCKWISE` directions, and the `DOUBLES` and `TREBLES` segment rules. V1, V2 and V3 keep their schema and behaviour.
- `around-the-clock.engine.module.ts` folds every variant; `track-policies.ts` and `board-progression.module.ts` hold the shared bed, hit-count and path helpers.
- The setup form starts `AROUND_THE_CLOCK_V5` for every session without a DartBot. A DartBot match stays on V1 and the routine step on V2. A 1v1 run can be timed.
- New `RallyCourseFields.astro` holds the course fields. `SinglesRecreationalInput.astro` takes `numberExpr`.
- Statistics: `atc-darts-per-target` also groups by `variant`, and the heatmap rows hold the one-ring aims.
- Docs: `docs/game-rules/rulesets/around-the-clock.md`, `06-API/04-Endpoint-Contracts.md`, `07-Frontend/08-Component-Inventory.md`, the File Inventory, the spec and the plan of 2026-12-24.
