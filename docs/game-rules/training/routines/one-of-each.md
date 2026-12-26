# One of Each

Current version: V1 (shipped 2026-12-26)

## Features

Version and `Applies to` vocabulary: see `../../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Applies to | Reason |
| --- | --- | --- | --- |
| Single player | V1 | Single | |
| Steps run in order | V1 | All | |
| Step 1: Warm-Up, 10 minutes | V1 | All | |
| Step 2: Big Trebles, 10 minutes | V1 | All | |
| Step 3: Doubles Training — Hard, 10 minutes | V1 | All | |
| Step 4: Random Checkout, 10 minutes | V1 | All | |
| Training ends when step 4 ends | V1 | All | |

## Identity

- Focus: mixed. One drill each for scoring, doubles and checkouts.
- System routine, one of nine presets designed around a focus. All nine open
  with a 10-minute warm-up that records nothing.

## Objective

**Single:** one player runs every step; the steps are solo.

- Keep scoring, doubles and checkouts all in practice in one short session.

## Steps

| # | Exercise type | Configuration | Duration | Why it is here |
| --- | --- | --- | --- | --- |
| 1 | `WARM_UP` — template "Warm-Up" | none | 10 minutes | Covers all sides of the board |
| 2 | `HIT_COUNT` — template "Big Trebles" | none | 10 minutes | Scoring |
| 3 | `GAME` — template "Doubles Training — Hard" | none | 10 minutes | Doubles |
| 4 | `RANDOM_CHECKOUT` — template "Random Checkout" | none | 10 minutes | Checkouts |

Seed: `database/seeds/20261226125941_preset_practice_routines.sql`. Every
template was already in the app; the routine sets the minutes and overrides
nothing else. The steps' rules live in `../exercises/warm-up.md`,
`../exercises/hit-count.md`, `../../rulesets/doubles-training.md` and
`../exercises/random-checkout.md`.

## Total duration

- 10 + 10 + 10 + 10 = **40 minutes**.
- Satisfies `0 < duration <= 60 minutes` (§7). As a system routine it has no
  30-minute floor (D305); it meets one anyway.

## Config & presets

| Setting | Preset | On config screen |
| --- | --- | --- |
| Steps and order | As Steps | Shown, locked |
| Step durations | 10, 10, 10, 10 minutes | Shown, locked |

## Ends when

- The last step ends. Abandoning part-way follows the routine player's shared
  behaviour; this routine adds nothing to it.

## Result

- The training summary, one block per step:
  - Step 1: no numbers.
  - Step 2: hits, hits per treble, passes, darts and hit rate.
  - Step 3: runs completed, best run, target reached, darts and hit rate.
  - Step 4: checkouts, attempts, checkout rate and darts.
- The routine adds no number of its own.

## Later versions

### Variants

- None planned.

### Other

- None.

## Glossary

| Term | Version | Meaning |
| --- | --- | --- |
| **Big Trebles** | V1 | Step 2 |
| **Doubles Training — Hard** | V1 | Step 3 |
| **Random Checkout** | V1 | Step 4 |

## Open questions

- None. The owner approved the steps and minutes on 2026-12-26.
