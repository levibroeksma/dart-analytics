# Around the Clock V5 — design

This spec is for the builder of ruleset version `AROUND_THE_CLOCK_V5`. It adds segment locks, a game-over fail rule, 2 board-order paths, a timed 1v1 run and 3 variants to Around the Clock (ATC). Rules source: `docs/game-rules/rulesets/around-the-clock.md`.

## Intent

Players can play every open ATC row from one setup form, alone or 1v1. An unchanged setup must play as today: 1 to 20, then bull, any ring, Easy, untimed.

The owner delegated every rules and design choice to the recommended option. Each choice below states its reason.

## Goals and non-goals

- Goal: the open `V2+` rows of the rules file.
- Goal: sessions stored under V1, V2, V3 and the V4 seat lift replay and resume unchanged.
- Non-goal: a change to the ATC routine step. It stays on `AROUND_THE_CLOCK_V2`.
- Non-goal: more than 2 seats, teams, online play.
- Anti-goal: an edit of a live schema, a new table or a new stored fact.

## Approaches

| Approach | Trade-off |
| --- | --- |
| **A. One `AROUND_THE_CLOCK_V5` with a `variant` field and flat settings (chosen)** | One key serves everything. The setup overlay merges over the existing presets, which already hold the V2 fields. |
| B. One ruleset version per variant | 4 keys, 4 rows in every registry, for one game. |
| C. A discriminated union per variant | Cleaner types, but strict union members refuse the V2 fields that the presets supply. A new preset per variant would be needed. |

## Configuration

| Field | Values | Default |
| --- | --- | --- |
| `variant` | `CLOCK`, `THREE_IN_A_BED`, `CHASE_THE_DRAGON`, `CAR_RALLY` | `CLOCK` |
| `path_direction` | `LOW_TO_HIGH`, `HIGH_TO_LOW`, `CLOCKWISE`, `COUNTER_CLOCKWISE` | `LOW_TO_HIGH` |
| `odds_first` | boolean | `false` |
| `segment_rule` | `ANY`, `OUTER_SINGLE`, `DOUBLES`, `TREBLES` | `ANY` |
| `difficulty` | `EASY`, `INTERMEDIATE`, `HARD`, `PRO` | `EASY` |
| `on_fail` | `STEP_BACK`, `GAME_OVER` | `STEP_BACK` |
| `lives` | `3` or null | null |
| `duration_type`, `duration_value` | as V2 (3 to 30 minutes) | `UNTIMED`, null |
| `bed_rule` | `WEDGE`, `STRICT` or null | null |
| `course` | list of `{number, hits}` or null | null |

Allowed combinations:

- A variant other than `CLOCK` holds every clock-only field at its default. Reason: each variant fixes its own path, hit rule and ending.
- `odds_first` needs a number-order direction. Odds and evens have no meaning in board order.
- `on_fail: GAME_OVER` needs Intermediate, Hard or Pro, and an untimed run. Easy has no failed visit. A timed run ends only on its clock.
- `lives` needs Easy and an untimed run, as in V3.
- `bed_rule` is set only for Three in a Bed; `course` only for Car Rally.
- `course` holds 5 to 20 segments. `number` is 1 to 20 or 25; `hits` is 1 or 2.
- `segment_rule: OUTER_SINGLE` needs `ANALYTICS` with `VISUAL_BOARD`, as today. Doubles and trebles also work on the keypad.
- Every combination is legal for 1 and for 2 seats. The server seat check does not read the configuration, so a seat-conditional rule would be unenforced.

## Rules decided

| Topic | Decision | Reason |
| --- | --- | --- |
| Doubles or trebles only | The path is the double or treble of each number. The bull takes either ring. | The shipped Outer single lock treats the bull the same way. |
| Game over | A failed visit ends that seat's run. 1v1: the first seat at the bull wins, else the seat still in wins. | The shipped Nine Lives ending. |
| Timed 1v1 | One shared clock. After expiry the round is finished, so both seats have equal visits. More targets cleared (laps × path length + position) wins; equal is a tie. | One device alternates seats; a clock per seat would need a pause at each change. |
| Other paths | Clockwise and counter-clockwise round the board from 20, bull last. | These are the only common orders that existing settings cannot express. |
| Three in a Bed: strict | Inner and outer single are one ring. | The keypad cannot tell them apart, and the source says "all singles". |
| Three in a Bed: end | 1v1 plays the round out. One seat clear wins. Both clear: one tiebreak visit each at the bull; more darts in one bed wins; equal is a tie. | The tiebreak must end. A second sudden-death round has no bound. |
| Chase the Dragon: bull | The outer bull target takes only the outer bull; the last target only the inner bull. | The source says that only the current target counts. |
| Races: first-thrower edge | Accepted. No equalising visit. | The source has none, and shipped Nine Lives does the same. |
| Car Rally: course | The player sets a free list. Segments may repeat. The bull takes either ring. | Covers the source's courses; the bull follows the shipped clock. |
| Car Rally: end | The clearing dart ends the match. | The winner is the same when the round is played out. |
| Solo Dragon and Car Rally | Allowed, as darts to finish. | The engine needs nothing extra, and the player gets practice. |

"Three in a Bed" with outer singles only ("Big Singles Only") stays deferred: it needs a third bed rule tied to one input mode.

## Persistence

No schema change. Every option keeps 1 `EXERCISE_BLOCK` stage per seat (`PER_SEAT`), 1 `turns` row per visit and 1 `darts` row per dart, in `RECREATIONAL` with `DETAILED_DARTS` or `ANALYTICS` with `VISUAL_BOARD`. `score` is the board score. The dart stores no intent, because the target is a fold of the darts over the configuration snapshot.

| Option | Derived from |
| --- | --- |
| Locks, paths, game over | darts and snapshot |
| Timed 1v1 | darts, snapshot and timer expiry (as V2) |
| Three in a Bed, tiebreak | darts; the tiebreak visit is the turn after the visit that cleared 20 |
| Chase the Dragon | darts and snapshot |
| Car Rally | darts and the `course` in the snapshot; hits kept on an obstacle are folded |
| First finisher of a race | the finishing dart ends the session, so only 1 seat has a complete path. Seats alternate in a fixed order, so this is also the seat with the fewest visits, the earlier seat on equal visits. |

## Screens

Setup reuses `ToggleSetting`, `StepperSetting`, `Select` and `Switch`. The Design System artifact was unreachable for the builder, so no frame was drawn or approved (D0599). The PR lists every changed control for the owner to check.

- Variant select first. Each variant shows only its own settings.
- Car Rally: a length stepper, then 1 row per segment with a number select and a "2 hits" switch.
- Play: the target label also reads `Outer bull`, `D7`, `T7`. Three in a Bed shows `Tiebreak` during the tiebreak.
- Results: a timed 1v1 match shows laps and last target for each seat.

## Bot

A DartBot match stays on `AROUND_THE_CLOCK_V1` with the default rules.
