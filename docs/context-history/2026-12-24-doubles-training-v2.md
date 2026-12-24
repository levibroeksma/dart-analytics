Doubles Training V2: Hard and Challenge modes [pending:doubles-training-v2-modes]:

- `doubles-training.engine.module.ts` serves V1 and V2 from one class; the mode decides where a visit moves. Seats gain the status `LOST` for a Challenge game over.
- `DOUBLES_TRAINING_V2` accepts `HARD` and `CHALLENGE`; Easy stays on V1. 1v1 is a race: first to finish, or last seat standing.
- Setup gains a MODE toggle; the results titles name a game over. Play and resume accept both keys.
- `training-result` counts different targets hit and groups V2 by `mode`; the replay target cell shows the target thrown at for V2.
- Seed `0103`; two `0007` ledger rows (117 triples). No migration.
- `doubles-training.md` ships V2; seat-cap table, DartBot mode table, Section Catalog, File Inventory and `database/README.md` updated.
