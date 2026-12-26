# Checkout Basics

Current version: V1 (shipped 2026-12-26)

## Features

Version and `Applies to` vocabulary: see `../../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Applies to | Reason |
| --- | --- | --- | --- |
| Single player | V1 | Single | |
| Steps run in order | V1 | All | |
| Step 1: Warm-Up, 10 minutes | V1 | All | |
| Step 2: Halving Doubles, 5 minutes | V1 | All | |
| Step 3: Double Down, 10 minutes | V1 | All | |
| Step 4: Finishing, 10 minutes | V1 | All | |
| Training ends when step 4 ends | V1 | All | |

## Identity

- Focus: checkouts. From a single double to finishes of 41 and up.
- System routine, one of nine presets designed around a focus. All nine open
  with a 10-minute warm-up that records nothing.

## Objective

**Single:** one player runs every step; the steps are solo.

- Take out the low finishes reliably.

## Steps

| # | Exercise type | Configuration | Duration | Why it is here |
| --- | --- | --- | --- | --- |
| 1 | `WARM_UP` — template "Warm-Up" | none | 10 minutes | Covers all sides of the board |
| 2 | `HALVING_DOUBLES` — template "Halving Doubles" | none | 5 minutes | The last dart of a checkout, practised first |
| 3 | `DOUBLE_DOWN` — template "Double Down" | none | 10 minutes | Finishes from 41 to 80; a missed one comes back until it is hit |
| 4 | `GAME` — template "Finishing" | none | 10 minutes | Ten Up One Down: starts at 41 and climbs with each checkout; the target reached is the result |

Seed: `database/seeds/20261226125941_preset_practice_routines.sql`. Every
template was already in the app; the routine sets the minutes and overrides
nothing else. The steps' rules live in `../exercises/warm-up.md`,
`../exercises/halving-doubles.md`, `../exercises/double-down.md` and
`../../rulesets/ten-up-one-down.md`.

## Total duration

- 10 + 5 + 10 + 10 = **35 minutes**.
- Satisfies `0 < duration <= 60 minutes` (§7). As a system routine it has no
  30-minute floor (D305); it meets one anyway.
- Step 2 can end early: Halving Doubles stops after its 10 visits.

## Config & presets

| Setting | Preset | On config screen |
| --- | --- | --- |
| Steps and order | As Steps | Shown, locked |
| Step durations | 10, 5, 10, 10 minutes | Shown, locked |

## Ends when

- The last step ends. Abandoning part-way follows the routine player's shared
  behaviour; this routine adds nothing to it.

## Result

- The training summary, one block per step:
  - Step 1: no numbers.
  - Step 2: points, doubles hit out of 10, whether the run finished, hit rate and
    darts.
  - Step 3: checkouts, attempts, checkout rate and darts.
  - Step 4: target reached and checkout percentage.
- The routine adds no number of its own.

## Later versions

### Variants

- None planned.

### Other

- None.

## Glossary

| Term | Version | Meaning |
| --- | --- | --- |
| **Halving Doubles** | V1 | Step 2 |
| **Double Down** | V1 | Step 3 |
| **Finishing** | V1 | Step 4 |

## Open questions

- None. The owner approved the steps and minutes on 2026-12-26.
