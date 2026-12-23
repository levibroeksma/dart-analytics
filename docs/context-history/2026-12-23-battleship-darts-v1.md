Battleship Darts V1, with the schema change it needs ([pending:battleship-darts-declarations], [pending:dart-declared-result]):

- Migration `0057` adds the `dart_declarations` lookup (seed `0090`: `MISS`, `HIT_`/`SUNK_` per ship) and a nullable `darts.declared_result_id`, and widens `v_game_replay` with `declared_result_key`. The batch API takes an optional `declaredResultKey` per dart; the replay read carries it back.
- `battleship-darts.engine.module.ts`, hand-written on the dart shell through the shared dart walk over one `SHARED` stage:
  - Three-dart visits, seats alternating; each dart carries the defender's call.
  - A dart off the grid, or a call on a ship type already sunk, is a miss; the eighth sink ends the game.
- `DartObservation` and `DartFact` gain an optional `declaredResultKey`.
- `BattleshipFleet` puts the ship chips (tap once for a hit, twice for sunk) and the caption in the thrower's seat card.
- `ANALYTICS` + `VISUAL_BOARD` only, banded singles (`createBandedBoardValidator`).
- Seed `0091` and its verification; one `0007` ledger row (113 triples).
- Registries, `battleship-darts-{seats,setup,play}`, the `BattleshipDarts*` components and pages.
- `battleship-darts.md` ships V1; Battleship Darts joins the games page's Claim the board group (2 players).
