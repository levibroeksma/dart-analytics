# Scoring Basics

Current version: V1 (shipped 2026-12-26)

## Features

Version and `Applies to` vocabulary: see `../../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Applies to | Reason |
| --- | --- | --- | --- |
| Single player | V1 | Single | |
| Steps run in order | V1 | All | |
| Step 1: Twenties Warm-Up, 10 minutes | V1 | All | |
| Step 2: Big Trebles, 10 minutes | V1 | All | |
| Step 3: Score Training (timed), 10 minutes | V1 | All | |
| Single-treble step | V2+ | All | Wanted, unscheduled: Big Trebles always covers T20, T19, T18 and T17; a T20-only step needs a new template of the same exercise |
| Training ends when step 3 ends | V1 | All | |

## Identity

- Focus: scoring. A short session on the trebles, with one total to beat.
- System routine, one of nine presets designed around a focus. All nine open
  with a 10-minute warm-up that records nothing.

## Objective

**Single:** one player runs every step; the steps are solo.

- Hit the trebles more often and turn them into points.

## Steps

| # | Exercise type | Configuration | Duration | Why it is here |
| --- | --- | --- | --- | --- |
| 1 | `WARM_UP` — template "Twenties Warm-Up" | none | 10 minutes | Loosens the arm on the 20, where the session ends |
| 2 | `HIT_COUNT` — template "Big Trebles" | none | 10 minutes | Nine darts each at T20, T19, T18 and T17, counting only trebles |
| 3 | `GAME` — template "Score Training (timed)" | none | 10 minutes | Turns the trebles into points; the total is the number to beat |

Seed: `database/seeds/20261226125941_preset_practice_routines.sql`. Every
template was already in the app; the routine sets the minutes and overrides
nothing else. The steps' rules live in `../exercises/warm-up.md`,
`../exercises/hit-count.md` and `../../rulesets/score-training.md`.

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
  - Step 2: hits, hits per treble, passes, darts and hit rate.
  - Step 3: points and average.
- The routine adds no number of its own.

## Later versions

### Variants

- **Single-treble step** — a step on T20 alone, in place of one of the drills.

### Other

- None.

## Glossary

| Term | Version | Meaning |
| --- | --- | --- |
| **Big Trebles** | V1 | Step 2 |
| **Score Training (timed)** | V1 | Step 3 |
| **Single-treble step** | V2+ | A step on T20 alone |

## Open questions

- None. The owner approved the steps and minutes on 2026-12-26.
