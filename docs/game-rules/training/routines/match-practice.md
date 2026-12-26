# Match Practice

Current version: V1 (shipped 2026-12-26)

## Features

Version and `Applies to` vocabulary: see `../../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Applies to | Reason |
| --- | --- | --- | --- |
| Single player | V1 | Single | |
| Steps run in order | V1 | All | |
| Step 1: Twenties Warm-Up, 10 minutes | V1 | All | |
| Step 2: Cricket Numbers, 5 minutes | V1 | All | |
| Step 3: Score Training (timed), 10 minutes | V1 | All | |
| Step 4: Double Down, 10 minutes | V1 | All | |
| Step 5: Speed 501, 15 minutes | V1 | All | |
| Training ends when step 5 ends | V1 | All | |

## Identity

- Focus: mixed. The parts of a leg, then whole legs.
- System routine, one of nine presets designed around a focus. All nine open
  with a 10-minute warm-up that records nothing.

## Objective

**Single:** one player runs every step; the steps are solo.

- Play the parts of a leg well, then put them together.

## Steps

| # | Exercise type | Configuration | Duration | Why it is here |
| --- | --- | --- | --- | --- |
| 1 | `WARM_UP` — template "Twenties Warm-Up" | none | 10 minutes | Loosens the arm on the 20 |
| 2 | `CRICKET_NUMBERS` — template "Cricket Numbers" | none | 5 minutes | Moves the aim from 20 down to 15 and the bull |
| 3 | `GAME` — template "Score Training (timed)" | none | 10 minutes | The scoring part of a leg |
| 4 | `DOUBLE_DOWN` — template "Double Down" | none | 10 minutes | The finishing part, from 41 to 80 |
| 5 | `GAME` — template "Speed 501" | none | 15 minutes | Full legs; 15 minutes because an unfinished leg does not count |

Seed: `database/seeds/20261226125941_preset_practice_routines.sql`. Every
template was already in the app; the routine sets the minutes and overrides
nothing else. The steps' rules live in `../exercises/warm-up.md`,
`../exercises/cricket-numbers.md`, `../../rulesets/score-training.md`,
`../exercises/double-down.md` and `../../rulesets/501.md`.

## Total duration

- 10 + 5 + 10 + 10 + 15 = **50 minutes**.
- Satisfies `0 < duration <= 60 minutes` (§7). As a system routine it has no
  30-minute floor (D305); it meets one anyway.

## Config & presets

| Setting | Preset | On config screen |
| --- | --- | --- |
| Steps and order | As Steps | Shown, locked |
| Step durations | 10, 5, 10, 10, 15 minutes | Shown, locked |

## Ends when

- The last step ends. Abandoning part-way follows the routine player's shared
  behaviour; this routine adds nothing to it.

## Result

- The training summary, one block per step:
  - Step 1: no numbers.
  - Step 2: closed numbers, laps, marks per visit and darts.
  - Step 3: points and average.
  - Step 4: checkouts, attempts, checkout rate and darts.
  - Step 5: legs, average, best leg and checkout percentage.
- The routine adds no number of its own.

## Later versions

### Variants

- None planned.

### Other

- None.

## Glossary

| Term | Version | Meaning |
| --- | --- | --- |
| **Cricket Numbers** | V1 | Step 2 |
| **Score Training (timed)** | V1 | Step 3 |
| **Double Down** | V1 | Step 4 |
| **Speed 501** | V1 | Step 5 |

## Open questions

- None. The owner approved the steps and minutes on 2026-12-26.
