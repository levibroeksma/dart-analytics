# Cricket Numbers

Current version: V1 (shipped 2026-12-24)
Entry points: routine step
Kernel: TRACK

## Features

Version and `Applies to` vocabulary: see `../../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Applies to | Reason |
| --- | --- | --- | --- |
| Single player | V1 | Single | |
| 20, 19, 18, 17, 16, 15 and the bull, in that order | V1 | All | |
| Three marks close a number | V1 | All | |
| Next dart goes at the next number, also inside a visit | V1 | All | |
| Extra marks do not carry over | V1 | All | |
| New lap after the bull | V1 | All | |
| Time-bound run | V1 | All | |
| Closed and laps readouts | V1 | All | |
| Marks per visit readout | V1 | All | |
| Seven-marks finish: one more visit on the 20 for at least seven marks | V2+ | All | Wanted, unscheduled: the source suggests it as an optional closer and gives it no place in the time; the numbers are playable without it |
| Fixed-lap bound | V2+ | All | Wanted, unscheduled: inside a routine the step is time-bound, so a lap bound matters only for standalone |
| Standalone entry | V2+ | All | Wanted, unscheduled: no exercise has a standalone play page |

## Identity

- Walk the cricket numbers once in order, then again until the time is up.
  Moves the aim down and around the board after a stretch on one treble.
  Source: Shot Darts, "Darts warm up routine", by Scotty Burnett
  (https://www.shotdarts.com/blog/darts-warm-up-routine, read 2026-12-24).
- Not a game of Cricket: there is no opponent, no points and no free choice
  of number. Solo Cricket (`../../rulesets/cricket.md`) closes the same
  numbers in any order.

## Tags

| Axis | Tags |
| --- | --- |
| Skill | SWITCHING (primary), SCORING, BULL |
| Session role | WARM_UP, CORE |
| Format | SOLO |
| Difficulty | BEGINNER |
| Mechanic | SEQUENTIAL |
| Pressure | NONE |

## Exercise type

- Type constant: `CRICKET_NUMBERS`, ruleset `CRICKET_NUMBERS_V1`.
- Wraps no game.
- Behaviour no existing type provides: marks weighted by ring that move the
  aim on at the third, one number at a time. A1 Routine counts hits per visit
  and rotates; Hit Count gives each target a fixed number of darts.

## Objective

- Close as many numbers as you can before the time runs out.
- A good run has a high number of **marks per visit**.

## Config & presets

| Setting | Preset | On config screen |
| --- | --- | --- |
| Duration | 5 minutes | Routine step configuration |
| Numbers | 20, 19, 18, 17, 16, 15, bull | Shown, locked |
| Marks to close | 3 marks | Shown, locked |

A routine step sets the duration. `CRICKET_NUMBERS_V1` takes an empty
configuration.

## How to practise

**Single:** one player per run.

### Visit

- Three darts. Each goes at the number in play.
- **Marks:** a single is 1 mark, a double 2, a treble 3. On the bull, the
  outer bull is 1 mark and the bullseye 2.
- A dart in any other number, or a miss, is 0 marks.

### Progress

- The third mark **closes** the number. The next dart goes at the next
  number, also when it is in the same visit.
- Marks past the third are dropped: a treble on a number with 2 marks closes
  it and gives the next number nothing.
- Closing the bull ends the **lap**; the next dart starts a new one at the 20.

### Bound

- **Time-bound run** (`EXERCISE_TEMPLATE.md` §Bound). Marks on the number
  still open at the end count in marks per visit.

## Later versions

### Variants

- **Seven-marks finish** — after the bull, one more visit on the 20 for at
  least seven marks.
- **Fixed-lap bound** — a run of a set number of laps.

### Other

- **Standalone entry.**

## Capture

- **Capture / input mode:** analytics mode, `ANALYTICS` + `VISUAL_BOARD`
  capture pair, as the shipped exercises.
- **One dart's fact:** one `darts` row per throw; intended target is the
  number in play (25 for the bull) and intended zone null, because any bed of
  the number counts; `score` is the board score.
- **Stage type:** one `EXERCISE_BLOCK` stage per run; one `turns` row per
  visit.
- **Derived, never stored:** marks, closed numbers, laps, marks per visit.
- No conventional score: the result is a count of closed numbers.

## Glossary

| Term | Version | Meaning |
| --- | --- | --- |
| **Three marks** | V1 | What closes a number. A mark is 1 for a single or the outer bull, 2 for a double or the bullseye, 3 for a treble |
| **Closed** | V1 | A number with three marks; the count runs over every lap |
| **New lap** | V1 | A lap is all seven numbers closed once |
| **Marks per visit** | V1 | Counted marks ÷ darts thrown × 3; dropped marks are not counted |
| **Seven-marks finish** | V2+ | A closing visit on the 20 for at least seven marks |

## Open questions

- ~~What moves the aim on: any hit or a mark count?~~ **Resolved
  (2026-12-24):** three marks, as in Cricket; approved by the owner.
