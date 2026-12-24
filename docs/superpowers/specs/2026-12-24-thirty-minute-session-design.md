# Thirty-Minute Session — design

This spec is for the builder of the system routine "Thirty-Minute Session". Rules source: `docs/game-rules/training/routines/thirty-minute-session.md`.

## Intent

A player starts one routine and gets 30 minutes: Around the Clock (5), Score Training (10), Bob's 27 (10), 501 (5).

## Goals and non-goals

- Goal: Bob's 27 and 501 run as routine steps on the step's minutes.
- Goal: stored Bob's 27 and 501 sessions replay and resume unchanged.
- Non-goal: a timed Bob's 27 on the setup screen, and the doubles option of step 3.
- Anti-goal: a step clock beside the game's own clock.

## Rules decided

| Question                        | Choice                                                                                                |
| ------------------------------- | ----------------------------------------------------------------------------------------------------- |
| How does the Bob's 27 step end? | One Easy run. It ends after the bull visit or at the limit, whichever comes first (owner, 2026-12-24) |
| A visit open at the limit       | Played out, as Around the Clock and Speed 501 do                                                      |
| How does the 501 step end?      | On the clock: Speed 501, straight in, double out                                                      |
| Steps 1 and 2                   | The seeded templates, unchanged                                                                       |

## Persistence

- `BOBS27_V3`: capture ANALYTICS with VISUAL_BOARD, one `EXERCISE_BLOCK` stage, one turn per visit of 3 darts. The time limit is in the configuration snapshot.
- `501_V3`: unchanged, one `LEG` stage per leg.
- No migration. Seed `20261224182553_bobs27_v3_ruleset.sql` adds the ruleset version with its capability rows; seed `20261224182554_thirty_minute_session_routine.sql` adds 2 exercise templates, the routine and its 4 steps.

## Engine

`foldBobs27State` takes `timerExpired`. An expired timed seat is done once it has a closed visit and no open one (`isVisitsClosed`, shared with Around the Clock and Singles Training). The run then has status `WON`, as an Easy run after the bull has.

## Play and summary

- The step shows the game's own play surface in `GameStepPanel.astro`, with the clock in the header.
- The summary card shows score, double reached and doubles hit for Bob's 27, and legs, average, best leg and checkout percentage for Speed 501.
- The 501 step mounts the same checkout and match-finish dialogs as the 501 page (`FiveOhOneConfirms.astro`).

## Tests

Schema limits, registration, the expiry cases of the engine, play data, summaries, template configurations and the live-database checks.
