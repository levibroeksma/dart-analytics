Tennis Darts V1, from engine to screens in one PR ([pending:tennis-darts-match-fold]):
- `tennis-darts.engine.module.ts`, hand-written on the dart shell over one `SHARED` stage for the whole match:
  - Two seats; the seat picked to throw first serves the first game.
  - Each point the server's half total is posted and the receiver has to beat it; a tie goes to the server; a server's first-dart double is an Ace.
  - Games to four with deuce, sets to four games with a 3–3 tiebreak, a match of 1, 3 or 5 sets (`sets` config).
- Capture: tapped darts or the visual board (`createThreeDartValidator`).
- Seed `0085` and its verification; two `0007` ledger rows (104 triples).
- Registries, `tennis-darts-{seats,setup,play}`, the `TennisDarts*` components and pages, and a new `TennisSeatHalf` component in the thrower's seat card; `NumberBullMissPlayScreen` forwards a filled `rows` slot and `SeatedPlayScreen` treats an empty one as absent.
- `tennis-darts.md` ships V1.
