# Doubles Basics

Current version: V1 (shipped 2026-12-26)

## Features

Version and `Applies to` vocabulary: see `../../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Applies to | Reason |
| --- | --- | --- | --- |
| Single player | V1 | Single | |
| Steps run in order | V1 | All | |
| Step 1: Warm-Up, 10 minutes | V1 | All | |
| Step 2: Double Pattern, 10 minutes | V1 | All | |
| Step 3: Doubles Training — Hard, 10 minutes | V1 | All | |
| Favourite-double step | V2+ | All | Wanted, unscheduled: Double Pattern and Doubles Lock choose the doubles themselves; a drill on one chosen double has no exercise type |
| Training ends when step 3 ends | V1 | All | |

## Identity

- Focus: doubles. The doubles used most, then the whole board.
- System routine, one of nine presets designed around a focus. All nine open
  with a 10-minute warm-up that records nothing.

## Objective

**Single:** one player runs every step; the steps are solo.

- Hit the common doubles more often and know every double on the board.

## Steps

| # | Exercise type | Configuration | Duration | Why it is here |
| --- | --- | --- | --- | --- |
| 1 | `WARM_UP` — template "Warm-Up" | none | 10 minutes | Covers all sides of the board before aiming at the thin ring |
| 2 | `DOUBLE_PATTERN` — template "Double Pattern" | none | 10 minutes | Follows D20, D10, D5 and two similar patterns, as a leg does |
| 3 | `GAME` — template "Doubles Training — Hard" | none | 10 minutes | D1 upwards, staying on each double until it is hit |

Seed: `database/seeds/20261226125941_preset_practice_routines.sql`. Every
template was already in the app; the routine sets the minutes and overrides
nothing else. The steps' rules live in `../exercises/warm-up.md`,
`../exercises/double-pattern.md` and `../../rulesets/doubles-training.md`.

## Total duration

- 10 + 10 + 10 = **30 minutes**.
- Satisfies `0 < duration <= 60 minutes` (§7). As a system routine it has no
  30-minute floor (D305); it meets one anyway.

## Config & presets

| Setting | Preset | On config screen |
| --- | --- | --- |
| Steps and order | As Steps | Shown, locked |
| Step durations | 10, 10, 10 minutes | Shown, locked |

## Ends when

- The last step ends. Abandoning part-way follows the routine player's shared
  behaviour; this routine adds nothing to it.

## Result

- The training summary, one block per step:
  - Step 1: no numbers.
  - Step 2: doubles hit, darts and hit rate.
  - Step 3: runs completed, best run, target reached, darts and hit rate.
- The routine adds no number of its own.

## Later versions

### Variants

- **Favourite-double step** — a step on the one double the player picks, in
  place of one of the drills.

### Other

- None.

## Glossary

| Term | Version | Meaning |
| --- | --- | --- |
| **Double Pattern** | V1 | Step 2 |
| **Doubles Training — Hard** | V1 | Step 3 |
| **Favourite-double step** | V2+ | A step on the one double the player picks |

## Open questions

- None. The owner approved the steps and minutes on 2026-12-26.
