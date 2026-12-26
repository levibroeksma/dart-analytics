# Doubles Under Pressure

Current version: V1 (shipped 2026-12-26)

## Features

Version and `Applies to` vocabulary: see `../../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Applies to | Reason |
| --- | --- | --- | --- |
| Single player | V1 | Single | |
| Steps run in order | V1 | All | |
| Step 1: Warm-Up Advanced, 10 minutes | V1 | All | |
| Step 2: Halving Doubles, 5 minutes | V1 | All | |
| Step 3: Doubles Lock, 15 minutes | V1 | All | |
| Step 4: Bob's 27 (timed), 10 minutes | V1 | All | |
| Favourite-double step | V2+ | All | Wanted, unscheduled: Double Pattern and Doubles Lock choose the doubles themselves; a drill on one chosen double has no exercise type |
| Training ends when step 4 ends | V1 | All | |

## Identity

- Focus: doubles. A miss costs something in every drill.
- System routine, one of nine presets designed around a focus. All nine open
  with a 10-minute warm-up that records nothing.

## Objective

**Single:** one player runs every step; the steps are solo.

- Hit doubles when a miss costs something.

## Steps

| # | Exercise type | Configuration | Duration | Why it is here |
| --- | --- | --- | --- | --- |
| 1 | `WARM_UP` — template "Warm-Up Advanced" | none | 10 minutes | Single numbers instead of areas, so the aim is already narrow |
| 2 | `HALVING_DOUBLES` — template "Halving Doubles" | none | 5 minutes | One visit at each even double, following the split after a single |
| 3 | `DOUBLES_LOCK` — template "Doubles Lock" | none | 15 minutes | D20 down to D1; a blank visit drops back to the last locked double |
| 4 | `GAME` — template "Bob's 27 (timed)" | none | 10 minutes | One run over all doubles, with a final score to beat |

Seed: `database/seeds/20261226125941_preset_practice_routines.sql`. Every
template was already in the app; the routine sets the minutes and overrides
nothing else. The steps' rules live in `../exercises/warm-up.md`,
`../exercises/halving-doubles.md`, `../exercises/doubles-lock.md` and
`../../rulesets/bobs-27.md`.

## Total duration

- 10 + 5 + 15 + 10 = **40 minutes**.
- Satisfies `0 < duration <= 60 minutes` (§7). As a system routine it has no
  30-minute floor (D305); it meets one anyway.
- Step 2 can end early: Halving Doubles stops after its 10 visits.
- Step 4 can end early: Bob's 27 (timed) stops after its 21 visits.

## Config & presets

| Setting | Preset | On config screen |
| --- | --- | --- |
| Steps and order | As Steps | Shown, locked |
| Step durations | 10, 5, 15, 10 minutes | Shown, locked |

## Ends when

- The last step ends. Abandoning part-way follows the routine player's shared
  behaviour; this routine adds nothing to it.

## Result

- The training summary, one block per step:
  - Step 1: no numbers.
  - Step 2: points, doubles hit out of 10, whether the run finished, hit rate and
    darts.
  - Step 3: bonus, locks, passes, best pass, darts and hit rate.
  - Step 4: score, double reached and doubles hit.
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
| **Halving Doubles** | V1 | Step 2 |
| **Doubles Lock** | V1 | Step 3 |
| **Bob's 27 (timed)** | V1 | Step 4 |
| **Favourite-double step** | V2+ | A step on the one double the player picks |

## Open questions

- None. The owner approved the steps and minutes on 2026-12-26.
