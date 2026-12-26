# Heavy Scoring

Current version: V1 (shipped 2026-12-26)

## Features

Version and `Applies to` vocabulary: see `../../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Applies to | Reason |
| --- | --- | --- | --- |
| Single player | V1 | Single | |
| Steps run in order | V1 | All | |
| Step 1: Warm-Up, 10 minutes | V1 | All | |
| Step 2: Target Scoring, 10 minutes | V1 | All | |
| Step 3: SwitchBlade, 10 minutes | V1 | All | |
| Step 4: 65 or More, 10 minutes | V1 | All | |
| Step 5: Score Training (timed), 10 minutes | V1 | All | |
| Single-treble step | V2+ | All | Wanted, unscheduled: Big Trebles always covers T20, T19, T18 and T17; a T20-only step needs a new template of the same exercise |
| Training ends when step 5 ends | V1 | All | |

## Identity

- Focus: scoring. Grouping first, then switching, then volume.
- System routine, one of nine presets designed around a focus. All nine open
  with a 10-minute warm-up that records nothing.

## Objective

**Single:** one player runs every step; the steps are solo.

- Keep scoring visit after visit, also when tired.

## Steps

| # | Exercise type | Configuration | Duration | Why it is here |
| --- | --- | --- | --- | --- |
| 1 | `WARM_UP` — template "Warm-Up" | none | 10 minutes | Five areas of the board, two minutes each |
| 2 | `TARGET_SCORING` — template "Target Scoring" | none | 10 minutes | Builds a chain on one target; a miss wipes it, so it trains grouping |
| 3 | `SWITCHBLADE` — template "SwitchBlade" | none | 10 minutes | Two darts at T20, then the third at a changing target |
| 4 | `SCORE_THRESHOLD` — template "65 or More" | none | 10 minutes | Every visit has a pass mark, which trains steady scoring |
| 5 | `GAME` — template "Score Training (timed)" | none | 10 minutes | Free scoring when tired; compare it with Scoring Basics |

Seed: `database/seeds/20261226125941_preset_practice_routines.sql`. Every
template was already in the app; the routine sets the minutes and overrides
nothing else. The steps' rules live in `../exercises/warm-up.md`,
`../exercises/target-scoring.md`, `../exercises/switchblade.md`,
`../exercises/score-threshold.md` and `../../rulesets/score-training.md`.

## Total duration

- 10 + 10 + 10 + 10 + 10 = **50 minutes**.
- Satisfies `0 < duration <= 60 minutes` (§7). As a system routine it has no
  30-minute floor (D305); it meets one anyway.

## Config & presets

| Setting | Preset | On config screen |
| --- | --- | --- |
| Steps and order | As Steps | Shown, locked |
| Step durations | 10, 10, 10, 10, 10 minutes | Shown, locked |

## Ends when

- The last step ends. Abandoning part-way follows the routine player's shared
  behaviour; this routine adds nothing to it.

## Result

- The training summary, one block per step:
  - Step 1: no numbers.
  - Step 2: best chain, best chain per target, darts and hit rate.
  - Step 3: total, points per round, passes, darts and hit rate.
  - Step 4: beats, visits, beat rate and darts.
  - Step 5: points and average.
- The routine adds no number of its own.

## Later versions

### Variants

- **Single-treble step** — a step on T20 alone, in place of one of the drills.

### Other

- None.

## Glossary

| Term | Version | Meaning |
| --- | --- | --- |
| **Target Scoring** | V1 | Step 2 |
| **SwitchBlade** | V1 | Step 3 |
| **65 or More** | V1 | Step 4 |
| **Score Training (timed)** | V1 | Step 5 |
| **Single-treble step** | V2+ | A step on T20 alone |

## Open questions

- None. The owner approved the steps and minutes on 2026-12-26.
