# Thirty-Minute Session

Current version: V1 (shipped 2026-12-24)

## Features

Version and `Applies to` vocabulary: see `../../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Applies to | Reason |
| --- | --- | --- | --- |
| Single player | V1 | Single | |
| Steps run in order: warm-up, scoring, finishing, match play | V1 | All | |
| Step 1: Around the Clock — 1 dart, 5 minutes | V1 | All | |
| Step 2: Score Training (timed), 10 minutes | V1 | All | |
| Step 3: Bob's 27 (Easy, against the clock), 10 minutes | V1 | All | |
| Step 4: Speed 501, 5 minutes | V1 | All | |
| Doubles option for step 3 | V2+ | All | Wanted, unscheduled: 30 darts at a favourite double and 30 at each neighbour has no exercise type under `training/exercises/` |
| T20 count in step 2 | V2+ | All | Wanted, unscheduled: the source counts T20 hits over 60 darts; the step counts points against the clock |
| "Any segment" option in step 1 | V2+ | All | Wanted, unscheduled: the source accepts any hit; the shared template is outer single only |
| Training ends when step 4 ends | V1 | All | |

## Identity

- A balanced half hour for a player practising at home: loosen up, score,
  hit doubles, then match play against the clock. Source: Harrows Darts, "Darts practice
  routines to try at home", §Suggested 30-Minute Session Structure
  (https://www.harrowsdarts.com/blogs/guides/darts-practice-routines-to-try-at-home,
  read 2026-10-06).
- System routine.

## Objective

**Single:** one player runs every step; the steps are solo.

- Cover every part of the game in one short session, with a number to beat
  in each part.

## Steps

| # | Exercise type | Configuration | Duration |
| --- | --- | --- | --- |
| 1 | `GAME` — template "Around the Clock — 1 dart" (`database/seeds/0028_around_the_clock_routine_templates.sql`) | none | 5 minutes |
| 2 | `GAME` — template "Score Training (timed)" (`database/seeds/0022_routine_game_templates.sql`) | none | 10 minutes |
| 3 | `GAME` — template "Bob's 27 (timed)" (`database/seeds/20261224182554_thirty_minute_session_routine.sql`) | none | 10 minutes |
| 4 | `GAME` — template "Speed 501" (same seed) | none | 5 minutes |

Step rules live in the wrapped games: `../../rulesets/around-the-clock.md`,
`../../rulesets/score-training.md`, `../../rulesets/bobs-27.md`,
`../../rulesets/501.md`. Step 1 overrides only the template's 10-minute
default (seed `0028`); 5 minutes is inside Around the Clock's timed range of
3–30 (`around-the-clock.md` §Config & presets).

**Step 3** is the Easy mode, so a run cannot end early by dropping to 0 or
below. It is one run: it ends after the bull visit or when the 10 minutes are
up, whichever comes first. A visit open at the limit is played out.

**Step 4** is 501, straight in and double out, played leg after leg for 5
minutes. A visit open at the limit is played out; an unfinished leg does not
count.

## Total duration

- 5 + 10 + 10 + 5 = **30 minutes**.
- Satisfies `0 < duration <= 60 minutes` (§7). As a system routine it has no
  30-minute floor (D305); it would meet one anyway.

## Config & presets

| Setting | Preset | On config screen |
| --- | --- | --- |
| Steps and order | As Steps | Shown, locked |
| Step durations | 5, 10, 10, 5 minutes | Shown, locked |

## Ends when

- The last step ends. Abandoning part-way follows the routine player's shared
  behaviour; this routine adds nothing to it.

## Result

- The training summary, one card per step. Every number comes from the step:
  - Around the Clock: laps, target reached, accuracy.
  - Score Training: its points.
  - Bob's 27: final score, double reached, doubles hit.
  - Speed 501: legs completed, 3-dart average, best leg, checkout percentage.
- The routine adds no number of its own.

## Later versions

### Variants

- **Doubles option** — step 3 as 30 darts at the player's favourite double,
  then 30 at each of its two neighbours, counting hits (source §Doubles
  Practice).

### Other

- **T20 count** — a readout of T20 hits in step 2, beside the points.
- **Any segment** — a step 1 template in which every segment of the number
  counts.

## Glossary

| Term | Version | Meaning |
| --- | --- | --- |
| **Doubles option** | V2+ | 30 darts each at a favourite double and its two neighbours, in place of Bob's 27 |

## Open questions

- None. Resolved 2026-12-24: step 3 is one Easy run that ends after the bull or
  at 10 minutes (the owner's choice). Step 4 ends on the clock, as Speed 501
  does. Steps 1 and 2 use the shared templates as they are.
