Noughts and Crosses V1, from engine to screens in one PR ([pending:noughts-and-crosses-grid-claims]):
- `noughts-and-crosses.engine.module.ts`, hand-written on the dart shell over one `SHARED` stage:
  - Two seats, X and O.
  - A dart in a grid square's exact bed claims it, and claims are kept.
  - Three in a row wins at once; nine claims with no line is a draw.
  - Grid T9 · Small 14 · D2 / T5 · Bull · Small 17 / Large 6 · T7 · D1, with Large = inner single and Small = outer single by the owner's ruling.
- Visual board only (`createBandedBoardValidator`).
- Seed `0084` and its verification; one `0007` ledger row (102 triples).
- Registries, `noughts-and-crosses-{seats,setup,play}`, the `NoughtsAndCrosses*` components and pages, and a new `NoughtsSeatGrid` component (the grid sits in the thrower's seat card so the visual board keeps its size; the owner chose this layout on 2026-12-19).
- `noughts-and-crosses.md` ships V1.
