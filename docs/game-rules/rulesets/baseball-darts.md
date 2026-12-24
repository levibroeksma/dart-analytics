# Baseball Darts

Current version: V3 (shipped 2026-12-24)
Entry points: standalone, routine step
Game type: `BASEBALL`
Kernel: TRACK

## Features

Version and `Applies to` vocabulary: see `../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Applies to | Reason |
| --- | --- | --- | --- |
| Single player | V1 | Single | |
| Multiplayer (1v1): most runs wins | V2 | 1v1 | Scheduled for V2 (2026-10-26): a second seat adds the compare-runs result and a `SEAT_CAPS` entry for `BASEBALL_V1` (`app/src/services/session-seats.service.ts#SEAT_CAPS`). It ships in place: the config and snapshot do not change, so there is no new ruleset version. Equal runs after inning 9 is a tie |
| More than two seats | Deferred | 2+ | Blocked on: the seat model supports one opponent (1v1) per ruleset (`app/src/services/session-seats.service.ts#SEAT_CAPS`); the source allows up to eight |
| Config screen (presets shown) | V1 | All | |
| Innings: nine, inning n targets number n | V1 | All | |
| One visit per inning | V1 | All | |
| Runs: single 1, double 2, treble 3 on the inning's number | V1 | All | |
| Any other number, or the bull, scores no runs | V1 | All | |
| Run ends after inning 9 | V1 | All | |
| Timed: games of nine innings repeat until the clock ends; the best finished game counts | V3 | Single | Owner, 2026-12-24: a finished run starts a new one until the step's time is up. Ruleset `BASEBALL_V2`; nine innings stays on `BASEBALL_V1`, so the two totals never share a personal best |
| Routine step | V3 | Single | The timed mode is the native clock a step needs (`../training/exercises/game.md`) |
| Extra innings | V2+ | 2+ | Wanted, unscheduled: Multiplayer (V2) now yields ties, but V2 ends a tie as a tie; extra innings need a path past inning 9 and an answer to the inning-21 question (Open questions) |
| Bullseye Tiebreaker | V2+ | 2+ | Wanted, unscheduled: V2 ends a tie as a tie; the tiebreaker needs a bull-only phase after inning 9 that the nine-number path has no place for |
| 7th Inning Stretch | V2+ | All | Wanted, unscheduled: a scoring switch V1 does not need |
| Bullseye Baseball | V2+ | All | Wanted, unscheduled: a scoring gate V1 does not need; V1 already scores no runs on the bull, so the gate only adds the unlock rule |
| Team Play | Deferred | 2+ | Blocked on: a session allows one seat per side; 2v2 is rejected (`app/src/services/session-seats.service.ts#Only one seat per side`) |
| Standard dartboard scoring (assumed) | V1 | All | |

## Identity

- Nine innings, one number each: inning 1 is the 1, inning 9 the 9. Each dart
  in the inning's number scores runs by its ring. Source: dolfdarts.com,
  "Baseball Darts" (https://dolfdarts.com/games/baseball-darts, read
  2026-10-07).
- Close to Shanghai — round n targets number n — but runs count the ring, not
  the board score, and there is no instant win (`shanghai.md` §Capture).
- No bases or outs; runs only.

## Tags

### Standalone

| Axis | Tags |
| --- | --- |
| Skill | ACCURACY (primary) |
| Session role | WARM_UP, RECREATIONAL |
| Format | SOLO, ONE_V_ONE, MULTIPLAYER, TEAMS |
| Difficulty | BEGINNER |
| Mechanic | SIMULATION, SEQUENTIAL, ACCUMULATION, FIXED_COUNT |
| Pressure | NONE |
| Family | NOVELTY |

### Routine step

| Axis | Tags |
| --- | --- |
| Skill | ACCURACY (primary) |
| Session role | WARM_UP, CORE |
| Format | SOLO |
| Difficulty | BEGINNER |
| Mechanic | SEQUENTIAL, ACCUMULATION |
| Pressure | NONE |

## Objective

**Single:** score as many runs as possible over nine innings. The maximum is
81 (three trebles every inning). Timed (V3): the best finished game before
time runs out.

**1v1:** most runs after nine innings wins; equal runs is a tie (V2).

**2+:** a tie goes to extra innings or a bull tiebreaker (V2+).

## Config & presets

| Setting | Preset | On config screen |
| --- | --- | --- |
| Players | 1 seat; 1v1 (V2) | Shown |
| Duration | Nine innings; Time, 3 to 30 minutes, 10 by default (V3) | Shown with 1 seat |
| Innings | 9 | Shown, locked |
| Scoring | Runs by ring | Shown, locked |

## How to play

### Visit

Three darts at the inning's number; one visit per inning.

### Runs

- Single of the inning's number: 1 run. Double: 2. Treble: 3.
- "A dart landing on any other number — including the bullseye — scores zero
  runs."

### Ends when

**Single:** after inning 9.

**Single, timed (V3):** inning 9 starts the next game at inning 1 with no
runs. When time runs out, the visit at the board is played out and the session
ends. With no dart thrown, one visit is played.

**1v1:** after both seats close inning 9; seats alternate visits within an
inning. Most runs wins; equal runs is a tie, with no tiebreak (V2).

### Result

Total runs, and runs per inning.

**Single, timed (V3):** the best finished game, games completed, and the runs,
runs per inning and accuracy of every game. An unfinished game counts in the
totals, never as a completed or best game.

**1v1:** the winning seat beside both seats' runs, or a tie (V2).

## Later versions

### Variants

- **7th Inning Stretch** — "All runs scored during the 7th inning are
  doubled."
- **Bullseye Baseball** — runs in an inning count only if at least one of its
  three darts hit the bull (outer or inner); with no bull the inning scores 0,
  however well the number was hit. The bull dart scores no runs itself, so the
  maximum is 6 an inning. Source: dolfdarts.com, "Bullseye Baseball"
  (https://dolfdarts.com/games/bullseye-baseball, read 2026-10-12), which names
  it a variant of Baseball Darts. The gate reads the visit's darts, so
  Capture is unchanged.

### Match structure

- Multiplayer: 2–4 seats; "every player completes their turn before the group
  advances to the next inning." V2 plays two seats (1v1); more is Deferred.
- **Extra innings** — on a tie after nine, inning 10 targets 10, inning 11
  targets 11, and so on, "until one player or team holds the lead at the
  conclusion of a complete extra inning."
- **Bullseye Tiebreaker** — tied players throw three darts at the bull
  instead: outer bull 1 run, inner bull 2.
- **Team Play** — teammates pool runs into one total.

## Capture

V1's capture shape, as built (2026-10-18), taken from Shanghai's. Ruleset
`BASEBALL_V1` (seed `0041`).

- **Capture / input mode:** RECREATIONAL + DETAILED_DARTS and
  ANALYTICS + VISUAL_BOARD — runs are read off the ring, so QUICK_SCORE cannot
  carry this game.
- **One dart's fact:** intended = **nothing stored** — single, double and
  treble of the inning's number are all legitimate aims, and the number is
  recoverable from the visit index (`shanghai.md` §Capture). Hit = whatever
  landed; `score` = the dart's **board** score — never its runs.
- **Stage type:** one `EXERCISE_BLOCK` per seat for the whole game
  (`PER_SEAT`), as Shanghai. An inning is a turn, not a stage.
- **Timed (V3):** ruleset `BASEBALL_V2` (seed `20261224183516`), config
  `duration_type` `MINUTES` and `duration_value`. The same facts: turn n
  (from 0) is inning n mod 9 + 1 of game n ÷ 9 + 1, rounded down. The same
  seed adds one routine step template, 10 minutes by default; the step's
  minutes replace it.
- **Derived, never stored:** runs per dart, per inning and in total.

## Glossary

| Term | Version | Meaning |
| --- | --- | --- |
| **Innings** | V1 | Nine visits, inning n at number n |
| **Timed** | V3 | Games of nine innings repeat until the clock ends; the best finished game counts |
| **Runs** | V1 | 1, 2 or 3 per dart in the inning's number, by ring |
| **Bullseye Baseball** | V2+ | Runs count only if a dart in the inning hit the bull |
| **Extra innings** | V2+ | Innings 10, 11, … to break a tie |
| **Bullseye Tiebreaker** | V2+ | Three darts at the bull to break a tie |
| **7th Inning Stretch** | V2+ | Inning 7 runs doubled |
| **Team Play** | Deferred | Teammates pooling runs |

## Open questions

- Extra innings past 20: what does inning 21 target?
- Bullseye Baseball: do darts thrown before the bull dart score? The source
  says the bull "unlocks" the "remaining" darts, but also that an inning
  with no bull scores 0. One reading counts only darts after the first bull;
  the other counts the whole inning once any dart hit the bull.
- ~~Keep Baseball Darts as its own ruleset, or add it as a Shanghai variant
  (nine rounds, runs by ring, no instant win)?~~ **Resolved (2026-10-17,
  user):** its own ruleset, bound to the Track kernel.
- Bullseye Baseball: the source seats two to eight players. The `All`
  applicability (a solo run scoring as Baseball Darts' V1 does) is this file's
  reading, not the source's; confirm before scheduling.
