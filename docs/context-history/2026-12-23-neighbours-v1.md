Neighbours V1, with the schema change it needs ([pending:neighbours-picks], [pending:dart-picks]):

- Migration `0058` adds `dart_picks` (one row per picked number, `pick_number` 1–2, `target_number` 1–20) and widens `v_game_replay` with `picked_numbers`. The batch API takes optional `picks` per dart; the replay read carries them back.
- `neighbours.engine.module.ts`, hand-written on the dart shell through the shared dart walk over one `SHARED` stage:
  - A 23-target card: 1–20, Red Bull, Green Bull, Triple 20. A Double marks a picked neighbour, a Treble both; the bulls mark picked numbers and pay extra throws.
  - A visit is three throws plus extras; the 23rd target ends the game.
- `DartObservation` and `DartFact` gain optional `picks`; `observedExtras` (turn-log) carries them with the declared result.
- `NeighboursCard` puts the scorecard in the thrower's seat card; a dart that owes a choice is held until its picks are tapped there.
- `RECREATIONAL` + `DETAILED_DARTS` and `ANALYTICS` + `VISUAL_BOARD`; one to four seats.
- Seed `0092` and its verification; two `0007` ledger rows (115 triples).
- Registries, `neighbours-{seats,setup,play}`, the `Neighbours*` components and pages.
- `neighbours.md` ships V1; Neighbours joins the games page's Classics group (1–4 players).
