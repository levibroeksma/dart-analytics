# Gotcha

Current version: V2 (shipped 2026-12-27)
Entry points: standalone
Game type: `GOTCHA`
Kernel: VISIT_POINTS

## Features

Version and `Applies to` vocabulary: see `../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Applies to | Reason |
| --- | --- | --- | --- |
| Multiplayer (2 seats) | V1 | 2+ | |
| Three or four seats | Deferred | 2+ | Blocked on: setup seats one guest or bot (`app/src/lib/game/guest-list.ts:19`) and the play screen draws two seats (`app/src/components/layout/games/SplitScoreboard.astro:3`); the engine already takes four |
| More than four seats | Deferred | 2+ | Blocked on: a session seats at most four (`app/src/services/session-seats.service.ts#MAX_SEATS`) |
| Config screen (presets shown) | V1 | All | |
| Count up from 0 to exactly 301 | V1 | All | |
| Visit = 3 darts, judged on its total | V1 | All | |
| Bust: a visit that would pass 301 is void | V1 | All | |
| Kill: a visit ending on an opponent's total resets that opponent to 0 | V1 | All | |
| One visit can kill several opponents | V1 | All | |
| A bust kills nobody | V1 | All | |
| Win: first to exactly 301 | V1 | All | |
| Adjustable Target | V2 | All | Shipped 2026-12-27 ([pending:score-race-settings]): the target is a setting: 101, 301 or 501 |
| Double-Out | V2 | All | Shipped 2026-12-27 ([pending:score-race-settings]): the finish is a setting |
| Freeze | V2 | 2+ | Shipped 2026-12-27 ([pending:score-race-settings]): what a kill costs is a setting |
| No-Bust | V2+ | All | Wanted, unscheduled: a second overshoot rule V1 does not need |
| First thrower by a throw at the bull | Deferred | 2+ | Blocked on: darts thrown at a target belonging to no leg are a separate capture problem (`501.md` §Features, multiplayer note) |
| Standard dartboard scoring (assumed) | V1 | All | |

## Identity

- 301 counted **up**, with a sting: end your visit on an opponent's total and
  they go back to zero. Source: dolfdarts.com, "Gotcha"
  (https://dolfdarts.com/games/gotcha, read 2026-10-07).
- Standard dartboard scoring. No double-out by default.

## Tags

| Axis | Tags |
| --- | --- |
| Skill | CONTROL (primary), SCORING |
| Session role | RECREATIONAL |
| Format | ONE_V_ONE, MULTIPLAYER |
| Difficulty | INTERMEDIATE |
| Mechanic | ACCUMULATION |
| Pressure | NONE |
| Family | PUB |

## Objective

**2+:** be the first seat to a running total of exactly 301.

## Config & presets

| Setting | Preset | On config screen |
| --- | --- | --- |
| Players | 2 seats (min 2; the engine takes up to 4) | Editable |
| Target | 301 | Editable: 101, 301 or 501 (V2) |
| Finish | Any dart | Editable: any dart or a double (V2) |
| Kill | Back to 0 | Editable: back to 0 or skip a turn (V2) |

Seat order is fixed at setup, as 501 (`501.md` §Features); seat 1 throws
first.

## How to play

### Visit

Three darts. The visit is judged on its **total**: "The combined total of all
three darts is added to the throwing player's running score."

### Bust

"If a player's three-dart total for the turn would cause their running score
to exceed the target of 301, the entire turn is void." The score reverts to
what it was before the visit.

### Kill

- "If, after adding the current turn's points, your running total exactly
  matches any opponent's running total, that opponent's score is immediately
  reset to 0."
- Only the end-of-visit total counts, not a dart mid-visit.
- One visit can **kill** several opponents at once.
- A bust is void, so it kills nobody.
- Two seats can never stand on the same total above 0: the visit that would
  put them there kills. So a kill always hits exactly one opponent in
  practice, and a visit that leaves its thrower on 0 kills nobody (an
  opponent on 0 has nothing to lose).

### Settings

- **Adjustable Target** — 101 or 501 instead of 301; all else the same.
- **Double-Out** — "The winning dart must land in a double segment (or the
  inner bullseye)." Landing on the target without one is a bust, and so is
  leaving 1, which no double takes out. A keypad visit total carries no darts,
  so a total that lands on the target is taken as finished on a double.
- **Freeze** ("Skip a turn") — a killed opponent keeps their total and misses
  their next turn instead of going back to 0. The killer may then stand on the
  same total. Two kills before the turn comes round cost two turns.

### Ends when

A seat's running total is exactly 301 at the end of a visit; it wins at
once. The visit is judged on its total, so a visit that touches 301 on dart 2
and passes it on dart 3 is a bust (resolved by Levi, 2026-12-12).

### Result

Winner, each seat's final total, kills made and suffered, busts.

## Later versions

### Variants

- **No-Bust** — an overshooting visit leaves the score unchanged, with no
  other penalty.

### Match structure

- The source decides the first thrower by a throw at the bull; deferred, as
  501's.

## Capture

Gotcha V1 ships with this capture shape.

- **Capture / input mode:** RECREATIONAL + QUICK_SCORE (visit totals) or
  VISUAL_BOARD (one dart row each), as Score Training (`score-training.md`
  §Capture). Bust and kill are decided by the visit total alone.
- **One dart's fact:** QUICK_SCORE: none; the unit of capture is the visit.
  VISUAL_BOARD: intended = **nothing stored** (free aim); hit = where it
  landed; `score` = the dart's **board** score.
- **Stage type:** one shared stage for the game — a kill changes another
  seat's total, as 501's `SHARED` leg
  (`app/src/modules/game/five-oh-one.engine.module.ts:428`).
- **Derived, never stored:** running totals — a fold over visit totals in
  throw order, with busts voided and kills resetting — plus kills, busts and
  the winner.

## Glossary

| Term | Version | Meaning |
| --- | --- | --- |
| **Bust** | V1 | A visit that would pass the target; void |
| **Kill** | V1 | Ending a visit on an opponent's total, resetting them to 0 |
| **Adjustable Target** | V2 | A target other than 301 |
| **Double-Out** | V2 | Winning dart in a double or the inner bull |
| **Freeze** | V2 | A killed opponent skips a turn instead |
| **No-Bust** | V2+ | Overshoot leaves the score unchanged |

## Open questions

- A solo mode: with no one to kill it is a race to exactly 301, close to Nine
  Dart Century (`../training/exercises/nine-dart-century.md`). Wanted?
