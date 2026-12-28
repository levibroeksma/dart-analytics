# Trivia

This folder holds descriptions of standalone practice/study tools — these
are **not** dartboard games played under the `game_types` model.

The category landing page and its architecture precedent are set in
`docs/architecture/09-Training/02-Trivia.md` (Checkout Trivia).

**Quick Subtract** is built. See
`docs/superpowers/specs/2026-09-09-quick-subtract-trivia-design.md` for its
design and `decisions/frontend/architecture/` (D261) for the architecture
decision — a class-based `modules/training/trivia/` OOP tool outside the `GameEngine` contract, no
`game_types` row, no persistence. A future trivia tool follows this same
precedent rather than re-deciding it.

**Checkout Trivia** is built (2026-12-27): multiple choice, four answers per
target. Since 2026-12-28 it has a speed round and a weak spots review, and saves
every answer to the account, the one exception to "no persistence" above.
`checkouts.md` holds its rules, `09-Training/02-Trivia.md` its architecture.
