# Checkout Climb

Current version: V1 (shipped 2026-12-26)

## Features

Version and `Applies to` vocabulary: see `../../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Applies to | Reason |
| --- | --- | --- | --- |
| Single player | V1 | Single | |
| Steps run in order | V1 | All | |
| Step 1: Warm-Up Advanced, 10 minutes | V1 | All | |
| Step 2: Catch 40: 80–100, 15 minutes | V1 | All | |
| Step 3: Hubbe, 15 minutes | V1 | All | |
| Step 4: 121 (timed), 10 minutes | V1 | All | |
| Step 5: Random Checkout, 10 minutes | V1 | All | |
| Training ends when step 5 ends | V1 | All | |

## Identity

- Focus: checkouts. The finishes get higher, then arrive in random order.
- System routine, one of nine presets designed around a focus. All nine open
  with a 10-minute warm-up that records nothing.

## Objective

**Single:** one player runs every step; the steps are solo.

- Finish from higher scores and find the route quickly.

## Steps

| # | Exercise type | Configuration | Duration | Why it is here |
| --- | --- | --- | --- | --- |
| 1 | `WARM_UP` — template "Warm-Up Advanced" | none | 10 minutes | Single numbers, ready for exact setup shots |
| 2 | `CHECKOUT_SEQUENCE` — template "Catch 40: 80–100" | none | 15 minutes | Two visits per finish, without bullseye finishes |
| 3 | `CHECKOUT_TIERS` — template "Hubbe" | none | 15 minutes | Finishes from 101 to 130, with points for a good setup |
| 4 | `GAME` — template "121 (timed)" | none | 10 minutes | Climbs from 121 under a clock |
| 5 | `RANDOM_CHECKOUT` — template "Random Checkout" | none | 10 minutes | Any score from 40 to 170, so the route has to be found each visit |

Seed: `database/seeds/20261226125941_preset_practice_routines.sql`. Every
template was already in the app; the routine sets the minutes and overrides
nothing else. The steps' rules live in `../exercises/warm-up.md`,
`../exercises/catch-40.md`, `../exercises/hubbe.md`, `../../rulesets/121.md`
and `../exercises/random-checkout.md`.

## Total duration

- 10 + 15 + 15 + 10 + 10 = **60 minutes**.
- Satisfies `0 < duration <= 60 minutes` (§7). As a system routine it has no
  30-minute floor (D305); it meets one anyway.
- Step 2 can end early: Catch 40: 80–100 stops after its 21 outshots, 42 visits
  at most.
- Step 3 can end early: Hubbe stops after its 30 visits.

## Config & presets

| Setting | Preset | On config screen |
| --- | --- | --- |
| Steps and order | As Steps | Shown, locked |
| Step durations | 10, 15, 15, 10, 10 minutes | Shown, locked |

## Ends when

- The last step ends. Abandoning part-way follows the routine player's shared
  behaviour; this routine adds nothing to it.

## Result

- The training summary, one block per step:
  - Step 1: no numbers.
  - Step 2: points, checkouts, attempts, checkout rate and darts.
  - Step 3: points, whether 130 was reached, checkouts, attempts, checkout rate
    and darts.
  - Step 4: target reached and checkout percentage.
  - Step 5: checkouts, attempts, checkout rate and darts.
- The routine adds no number of its own.

## Later versions

### Variants

- None planned.

### Other

- None.

## Glossary

| Term | Version | Meaning |
| --- | --- | --- |
| **Catch 40: 80–100** | V1 | Step 2 |
| **Hubbe** | V1 | Step 3 |
| **121 (timed)** | V1 | Step 4 |
| **Random Checkout** | V1 | Step 5 |

## Open questions

- None. The owner approved the steps and minutes on 2026-12-26.
