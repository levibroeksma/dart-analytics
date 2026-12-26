# Full Session

Current version: V1 (shipped 2026-12-26)

## Features

Version and `Applies to` vocabulary: see `../../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Applies to | Reason |
| --- | --- | --- | --- |
| Single player | V1 | Single | |
| Steps run in order | V1 | All | |
| Step 1: Warm-Up, 10 minutes | V1 | All | |
| Step 2: Chain, 10 minutes | V1 | All | |
| Step 3: 65 or More, 10 minutes | V1 | All | |
| Step 4: Bob's 27 (timed), 10 minutes | V1 | All | |
| Step 5: Finishing, 10 minutes | V1 | All | |
| Step 6: Speed 501, 10 minutes | V1 | All | |
| Training ends when step 6 ends | V1 | All | |

## Identity

- Focus: mixed. Touches every part of the game, including switching.
- System routine, one of nine presets designed around a focus. All nine open
  with a 10-minute warm-up that records nothing.

## Objective

**Single:** one player runs every step; the steps are solo.

- Work on every part of the game in one long session.

## Steps

| # | Exercise type | Configuration | Duration | Why it is here |
| --- | --- | --- | --- | --- |
| 1 | `WARM_UP` — template "Warm-Up" | none | 10 minutes | Covers all sides of the board |
| 2 | `SWITCHING` — template "Chain" | none | 10 minutes | Switches between 20, 19 and 18; a miss restarts the chain |
| 3 | `SCORE_THRESHOLD` — template "65 or More" | none | 10 minutes | Scoring with a pass mark |
| 4 | `GAME` — template "Bob's 27 (timed)" | none | 10 minutes | All doubles, with a final score |
| 5 | `GAME` — template "Finishing" | none | 10 minutes | Ten Up One Down: checkouts from 41 upwards |
| 6 | `GAME` — template "Speed 501" | none | 10 minutes | Brings it together in full legs |

Seed: `database/seeds/20261226125941_preset_practice_routines.sql`. Every
template was already in the app; the routine sets the minutes and overrides
nothing else. The steps' rules live in `../exercises/warm-up.md`,
`../exercises/switching.md`, `../exercises/score-threshold.md`,
`../../rulesets/bobs-27.md`, `../../rulesets/ten-up-one-down.md` and
`../../rulesets/501.md`.

## Total duration

- 10 + 10 + 10 + 10 + 10 + 10 = **60 minutes**.
- Satisfies `0 < duration <= 60 minutes` (§7). As a system routine it has no
  30-minute floor (D305); it meets one anyway.
- Step 4 can end early: Bob's 27 (timed) stops after its 21 visits.

## Config & presets

| Setting | Preset | On config screen |
| --- | --- | --- |
| Steps and order | As Steps | Shown, locked |
| Step durations | 10, 10, 10, 10, 10, 10 minutes | Shown, locked |

## Ends when

- The last step ends. Abandoning part-way follows the routine player's shared
  behaviour; this routine adds nothing to it.

## Result

- The training summary, one block per step:
  - Step 1: no numbers.
  - Step 2: best chain, sequences, darts and hit rate.
  - Step 3: beats, visits, beat rate and darts.
  - Step 4: score, double reached and doubles hit.
  - Step 5: target reached and checkout percentage.
  - Step 6: legs, average, best leg and checkout percentage.
- The routine adds no number of its own.

## Later versions

### Variants

- None planned.

### Other

- None.

## Glossary

| Term | Version | Meaning |
| --- | --- | --- |
| **Chain** | V1 | Step 2 |
| **65 or More** | V1 | Step 3 |
| **Bob's 27 (timed)** | V1 | Step 4 |
| **Finishing** | V1 | Step 5 |
| **Speed 501** | V1 | Step 6 |

## Open questions

- None. The owner approved the steps and minutes on 2026-12-26.
