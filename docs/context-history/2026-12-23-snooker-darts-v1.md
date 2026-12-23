Snooker Darts V1, with the schema change it needs ([pending:snooker-darts-breaks], [pending:dart-intent-number-without-ring]):

- Migration `0056` drops `chk_dart_target_consistency`, so a dart may store an intended number with no ring; the API's `DartFact` drops the mirrored refinement.
- `snooker-darts.engine.module.ts`, hand-written on the dart shell through the shared dart walk over one `SHARED` stage:
  - A turn is a break: open while the seat pots, closed by the miss that ends it.
  - Reds 1–15 for 1 point; a called colour (16–20, bull) for 2–7; a foul pays the higher of 4 or the ball aimed at.
  - The final colours go yellow to black; potting the black ends the frame; equal totals tie.
- `DartObservation` gains an optional declared `intent`, which the shell stores over the engine's own; `dartWalkSpec`'s `intent` may read the state.
- `SnookerSeatTable` puts the reds, the colour chips (tap to call) and the caption in the thrower's seat card.
- `RECREATIONAL` + `DETAILED_DARTS` and `ANALYTICS` + `VISUAL_BOARD` (`createThreeDartValidator`, a break of up to 36 darts).
- Seed `0089` and its verification; two `0007` ledger rows (112 triples).
- Registries, `snooker-darts-{seats,setup,play}`, the `SnookerDarts*` components and pages.
- `snooker-darts.md` ships V1; Snooker Darts joins the games page's Sports night group (2 players).
