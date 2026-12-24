# Alex Roy's Finishing Routine — Design

Status: approved by the owner on 2026-12-24 (screens and rules card, "Approve as drawn").

Drawing: "Darts Analytics Screens" artifact, `Game Screens.html`, article `alex-roy-finishing-routine`.
Rules input: `docs/game-rules/training/routines/alex-roy-finishing-routine.md`.

## Goal

Ship the routine as a system routine of three steps and 55 minutes, and clear the two blockers its rules file names.

| # | Step | Minutes | What it needs |
| --- | --- | --- | --- |
| 1 | Doubles Training, Hard, D1 to D20 then the bullseye | 10 | A timed mode, and routine eligibility |
| 2 | Catch 40, outshots 80 to 100, no bull finish | 15 | A first outshot of 80 and a no-bull setting |
| 3 | Frustration, D1 to D20 | 30 | A path without the bullseye |

## Doubles Training, timed: `DOUBLES_TRAINING_V3`

A live ruleset version is not edited (D0647), so the timed mode is its own version. V1 and V2 keep their schemas, folds and goldens.

- **Config:** `mode` `EASY` or `HARD`, `order_mode`, `target_order`, `duration_type` always `MINUTES`, `duration_value` 3 to 30 whole minutes. Challenge has a game over, so it has no timed form.
- **Seats:** one. The seat cap refuses a second seat; there is no DartBot, which would need a second seat.
- **Runs:** a run is one pass over the 21 targets. Leaving the last target puts the seat back on the first and starts a new run. Easy leaves it after any closed visit, Hard on a hit only.
- **End:** when the time is up, an open visit is played out and the session is complete. A run open at that point is not counted as completed.
- **Runs in the statistics:** `doublesRuns` derives them from the stored outcomes, so nothing new is stored. The best run is the one with the fewest darts on Hard, and the one with the most doubles hit on Easy. An equal run does not replace an earlier one.
- **Persistence:** capture `RECREATIONAL` + `DETAILED_DARTS` and `ANALYTICS` + `VISUAL_BOARD`; one `EXERCISE_BLOCK` stage; one turn per visit, one dart row per dart with the stored double as its intent. The same mapping as V1 and V2.

### Screens

- Setup: a DURATION toggle (Untimed, Timed) with a minutes slider of 3 to 30, default 10. It shows for a solo player on Easy or Hard. Seating a guest or a DartBot, or picking Challenge, starts the untimed version.
- Play: the countdown, and a Runs tile before Hits and Misses.
- Results: runs completed, best run and the target reached, for a timed session.

### Statistics

`training-result` counts all doubles hit in a V3 session, because the targets repeat. It groups V3 by `mode` and `duration_value`, so a 10-minute and a 30-minute session never share a personal best.

## Catch 40 and Frustration

Both rulesets take optional settings on their V1 version, as Doubles Lock did (D0541). A stored config has neither setting and keeps its meaning, and `{}` still means the full Frustration path.

- `CHECKOUT_SEQUENCE_V1`: `firstOutshot` 61 or 80, and `bullFinish: false`. With it, a bullseye that would finish the outshot is a bust: the visit ends, and the outshot goes on from the visit's start if darts are left.
- `SETUP_FINISH_V1`: `bullFinish: false`. With it the path ends at D20, 20 targets.
- The path length joins the engine state, so the `cleared` tile and the summary read `n/20` or `n/21`.

## Seeds

One ruleset seed for `DOUBLES_TRAINING_V3` with its capability rows, and one routine seed with three exercise templates (the timed Hard game, Catch 40: 80–100, Frustration: D1–D20), the routine and its three steps. The templates also appear in the custom routine builder.

## Loading

The setup, play and summary screens reuse the shells that already carry skeletons. The Runs tile and the new results rows get the same skeleton as their neighbours.

## Out of scope

Beginner timing (over the 60-minute cap). A countdown for Challenge. Timed Doubles Training for two players.
