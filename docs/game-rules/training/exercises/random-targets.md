# Random Targets

Current version: V1 (shipped 2026-12-26)
Entry points: routine step
Kernel: TRACK

## Features

Version and `Applies to` vocabulary: see `../../templates/GAME_RULESET_TEMPLATE.md`.

| Feature                                                                | Version | Applies to | Reason                                                                                                                         |
| ---------------------------------------------------------------------- | ------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Single player                                                          | V1      | Single     |                                                                                                                                |
| Three random targets per visit, one per dart                           | V1      | All        |                                                                                                                                |
| Every kind of bed: singles, doubles, trebles, outer bull, bullseye     | V1      | All        |                                                                                                                                |
| Trebles T7 and up                                                      | V1      | All        | T1 to T6 score 18 or less, which one single also scores; added 2026-12-28 as V1 configuration                                  |
| Three different numbers within a visit                                 | V1      | All        |                                                                                                                                |
| A dart hits only in its own bed                                        | V1      | All        |                                                                                                                                |
| New targets after every visit                                          | V1      | All        |                                                                                                                                |
| Time-bound run                                                         | V1      | All        |                                                                                                                                |
| Draw seed                                                              | V1      | All        |                                                                                                                                |
| Hits, Hit rate, Perfect visit and Right number readouts                | V1      | All        |                                                                                                                                |
| Bed filter                                                             | V2+     | All        | Wanted, unscheduled: leaving beds out (for example no doubles) is a configuration widening; the full board is usable alone     |
| Points per bed                                                         | V2+     | All        | Wanted, unscheduled: a weighted total is not needed to play or to compare runs; the hit rate does that                         |
| Head-to-head                                                           | V2+     | 1v1        | Wanted, unscheduled: exercise engines run a single solo seat (`app/src/modules/training/exercises/solo-participant.module.ts`) |
| Standalone entry                                                       | V2+     | All        | Wanted, unscheduled: no exercise has a standalone play page                                                                    |

## Identity

- A switching drill without a pattern: every visit gives three new targets
  anywhere on the board, such as T13, D6, S3. Trains finding and resetting to
  a target you did not expect. Source: the owner's request, 2026-12-25.
- Standard dartboard beds. The board score of a dart does not count.

## Tags

| Axis         | Tags                          |
| ------------ | ----------------------------- |
| Skill        | SWITCHING (primary), ACCURACY |
| Session role | CORE                          |
| Format       | SOLO, ONE_V_ONE               |
| Difficulty   | ADVANCED                      |
| Mechanic     | ACCUMULATION                  |
| Pressure     | NONE                          |

## Exercise type

- Type constant: `RANDOM_TARGETS`, seeded in
  `database/seeds/20261225231354_random_targets_exercise_type.sql`.
- Wraps no game.
- Behaviour no existing type provides: a drawn bed per dart. SwitchBlade
  (`switchblade.md`) also aims per dart but on a fixed path; Random Checkout
  (`random-checkout.md`) draws a start score, not targets.

## Objective

- Hit as many of the drawn targets as you can before the time runs out.
- A good run is a high **hit rate**.

## Config & presets

| Setting   | Preset         | On config screen           |
| --------- | -------------- | -------------------------- |
| Duration  | 10 minutes     | Routine step configuration |
| Targets   | 56 beds        | Shown, locked              |
| Trebles   | T7 and up      | Shown, locked              |
| Draw seed | minted per run | Not shown                  |

A routine step may override any of these
(`routine_steps.configuration`); the values here are the exercise type's own
defaults. The 10-minute preset is a draft value.

## How to practise

**Single:** one player per run.

**1v1:** both players get the same drawn targets; most hits wins (V2+).

### Visit

- Each visit draws three targets, shown before the first dart. Dart 1 aims at
  the first, dart 2 at the second, dart 3 at the third.
- **56 beds:** S1–S20, D1–D20, T7–T20, the outer bull (25) and the
  bullseye. Every bed still open in the visit is equally likely.
- **Trebles T7 and up:** T1 to T6 never come up. They score 18 or less, and a
  single that is easier to hit scores the same.
- **Three different numbers:** no number comes up twice in one visit. The
  outer bull and the bullseye count as the same number.
- A dart is a **hit** only in its own bed. A single counts in either single
  ring. T13 is not hit by S13, and the outer bull is not hit by the bullseye.
- A miss does not end the visit; the next dart aims at the next target.

### Progress

- After three darts, three new targets are drawn.
- **Perfect visit:** all three darts hit.
- **Right number:** the dart landed on its target's number, in any bed.

### Bound

- **Time-bound run** inside a routine (`EXERCISE_TEMPLATE.md` §Bound).
- A visit unfinished at timer expiry keeps its darts in the hit rate; it does
  not count as a visit.

## Later versions

### Variants

- **Bed filter** — the player leaves out singles, doubles, trebles or bulls.
- **Head-to-head** — two players, the same draws, most hits wins.

### Other

- **Points per bed** — a total that weighs a treble or double above a single.
- **Standalone entry** — see Features row.

## Capture

- **Capture / input mode:** analytics mode, `ANALYTICS` + `VISUAL_BOARD`
  capture pair, as the shipped exercises.
- **One dart's fact:** one `darts` row per throw, with the drawn bed as
  intended target and intended zone (`SINGLE` for a single, since a set
  target needs a set zone, `database/migrations/0007_constraints.sql:86`).
  `score` is the dart's **board** score.
- **Stage type:** one `EXERCISE_BLOCK` stage per run; one `turns` row per
  visit.
- **The draws cannot be folded from the darts** for the targets not yet
  thrown at. The run's `drawSeed` in the configuration snapshot is the stored
  fact, as in Random Checkout (D424); each visit's targets derive from it and
  from the snapshot's `lowestTreble`. A run stored without that key drew from
  all 62 beds.
- **Derived, never stored:** hits, hit rate, perfect visits, right number,
  rates per bed.
- No conventional score: the result is a hit rate.

## Glossary

| Term                 | Version | Meaning                                                                                  |
| -------------------- | ------- | ---------------------------------------------------------------------------------------- |
| **Draw seed**        | V1      | The per-run number every visit's targets are derived from                                |
| **Bed**              | V1      | One scoring area: a single, double or treble of a number, the outer bull or the bullseye |
| **T7 and up**        | V1      | The trebles that can come up; T1 to T6 are left out                                      |
| **Perfect visit**    | V1      | A visit in which all three darts hit                                                     |
| **Right number**     | V1      | A dart on its target's number, in any bed                                                |
| **Hit rate**         | V1      | Hits ÷ darts thrown                                                                      |
| **Bed filter**       | V2+     | Leaving kinds of bed out of the draw                                                     |
| **Points per bed**   | V2+     | A total that weighs harder beds higher                                                   |
| **Head-to-head**     | V2+     | Two players, same draws, most hits wins                                                  |
| **Standalone entry** | V2+     | Playing a run outside a routine                                                          |

## Open questions

- ~~Which targets can come up, and does a dart in the right number but the
  wrong bed count?~~ **Resolved (2026-12-25, user):** any of the 62 beds, three
  different numbers per visit, and only the exact bed is a hit; the summary
  shows the right number apart (D0669). Since 2026-12-28 T1 to T6 are left out
  (user, [pending:random-targets-trebles-from-t7]).
