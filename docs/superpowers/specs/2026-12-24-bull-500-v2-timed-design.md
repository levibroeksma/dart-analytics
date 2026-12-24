# Bull 500 V2: timed sessions and the routine step — design

Rules source: `docs/game-rules/rulesets/bull-500.md`. The owner chose the restart rule and approved the screens on 2026-12-24.

## Intent

A player can put Bull 500 in a routine for a number of minutes, and can also play a timed session from the setup screen. An unchanged setup plays as today: first to 500, untimed.

## Goals and non-goals

- Goal: `BULL_500_V2`, eligible as a routine step.
- Goal: sessions stored under V1 resume and replay unchanged.
- Non-goal: more seats, another live number or another target.
- Anti-goal: an edit of the live V1 schema, or a stored statistic.

## Configuration

| Field | Values | Default |
| --- | --- | --- |
| `target` | 500 | 500 |
| `live_number` | 20 | 20 |
| `duration_type` | `UNTIMED`, `MINUTES` | `UNTIMED` |
| `duration_value` | null, or 3 to 30 minutes | null; 10 when timed |

## Rules

| Topic | Decision |
| --- | --- |
| Run ends | At the end of the visit that reaches 500 or more |
| Next run | Opens at 0 with the next visit; points over 500 do not carry over |
| Time up between visits | The session ends at once |
| Time up inside a visit | The visit is played out and counts |
| Winner | None in a timed session |
| Best run | The fewest visits to 500; without a completed run, the highest total |

## Persistence

No schema change. Capture stays `RECREATIONAL` with `DETAILED_DARTS` or `ANALYTICS` with `VISUAL_BOARD`: one `EXERCISE_BLOCK` stage, one `turns` row per visit, up to three `darts` rows. Runs are folded from the visits; the minutes are in the configuration snapshot.

## Screens

Drawn in the Screens artifact (`#bull-500-timed`) and approved by the owner: the setup with the Untimed/Timed toggle and the minutes slider, play with the clock and the run in the subtitle, the result with runs completed and best run, and the routine step with its summary.
