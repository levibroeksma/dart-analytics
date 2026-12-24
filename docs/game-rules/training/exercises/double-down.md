# Double Down

Current version: V1 (shipped 2026-12-24)
Entry points: routine step
Kernel: CHECKOUT

## Features

Version and `Applies to` vocabulary: see `../../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Applies to | Reason |
| --- | --- | --- | --- |
| Single player | V1 | Single | |
| Random outshot from 41 to 80 | V1 | All | |
| One visit of three darts per try | V1 | All | |
| Double-out: last dart a double or the bullseye | V1 | All | |
| Bust fails the try | V1 | All | |
| Unreachable remainder fails the try | V1 | All | |
| A failed try keeps the outshot | V1 | All | |
| A checkout draws a different outshot | V1 | All | |
| Free aim: no intended target recorded | V1 | All | |
| Time-bound run | V1 | All | |
| Draw seed | V1 | All | |
| Checkouts, tries and Checkout rate readouts | V1 | All | |
| Finish only on D16, D8, D4, D20 or D10 | V2+ | All | Wanted, unscheduled: the source prefers these doubles but does not rule others out; a tip names them instead |
| Configurable range | V2+ | All | Wanted, unscheduled: one fixed range is enough to play |
| Standalone entry | V2+ | All | Wanted, unscheduled: no exercise has a standalone play page |

## Identity

- One common outshot at a time, thrown again until it is checked out in one
  visit. Ends a warm-up having hit a few doubles. Source: Shot Darts, "Darts
  warm up routine", by Scotty Burnett
  (https://www.shotdarts.com/blog/darts-warm-up-routine, read 2026-12-24).
- Standard dartboard scoring and X01 double-out.

## Tags

| Axis | Tags |
| --- | --- |
| Skill | CHECKOUT (primary), DOUBLES |
| Session role | WARM_UP, FINISHER |
| Format | SOLO |
| Difficulty | INTERMEDIATE |
| Mechanic | COUNTDOWN |
| Pressure | NONE |

## Exercise type

- Type constant: `DOUBLE_DOWN`, ruleset `DOUBLE_DOWN_V1`.
- Wraps no game.
- Behaviour no existing type provides: a drawn outshot that stays until it is
  checked out. Random Checkout (`random-checkout.md`) draws a new score after
  every attempt.

## Objective

- Check out as many outshots as you can before the time runs out.
- A good run is a high **checkout rate**.

## Config & presets

| Setting | Preset | On config screen |
| --- | --- | --- |
| Duration | 5 minutes | Routine step configuration |
| Range | 41–80 | Shown, locked |
| Draw seed | minted per run | Not shown |

A routine step sets the duration. `DOUBLE_DOWN_V1` stores only the draw seed.

## How to practise

**Single:** one player per run.

### Visit

- Each **try** is one visit of up to three darts from the outshot.
- **Double-out:** checked out when the remaining score reaches exactly 0 and
  the last dart hit a double or the bullseye.
- **Bust:** remaining below 0, exactly 1, or 0 without a double-out. The try
  fails.
- **Unreachable:** the try also fails the moment the remaining score cannot be
  finished with the darts left in the visit, as in Random Checkout. The next
  dart starts a new try.

### Progress

- A failed try keeps the outshot; the next try starts from it again.
- A checkout draws the next outshot, uniform over 41 to 80 without the one
  just checked out.

### Bound

- **Time-bound run** (`EXERCISE_TEMPLATE.md` §Bound). A try still open at the
  end is not judged; its darts are still recorded.

## Later versions

### Variants

- **Preferred doubles only** — finish on D16, D8, D4, D20 or D10.
- **Configurable range.**

### Other

- **Standalone entry.**

## Capture

- **Capture / input mode:** analytics mode, `ANALYTICS` + `VISUAL_BOARD`
  capture pair, as the shipped exercises.
- **One dart's fact:** one `darts` row per throw; intended target and zone
  null; `score` is the board score.
- **Stage type:** one `EXERCISE_BLOCK` stage per run; one `turns` row per try.
- **The outshots cannot be folded from the darts.** The run's `drawSeed` in
  the configuration snapshot is the stored fact, minted by the server; each
  outshot is derived from it (D424).
- **Derived, never stored:** outshot, remaining, try number, checkouts,
  attempts, checkout rate.
- No conventional score: the result is a count of checkouts.

## Glossary

| Term | Version | Meaning |
| --- | --- | --- |
| **Random outshot** | V1 | The score a try starts from |
| **One visit of three darts per try** | V1 | One visit at the outshot; the summary counts judged tries as attempts |
| **Double-out** | V1 | Remaining reaches 0 with the last dart in a double or the bullseye |
| **Unreachable remainder** | V1 | The remaining score has no double-out within the darts left in the visit |
| **Checkout rate** | V1 | Checkouts ÷ judged tries |
| **Draw seed** | V1 | The per-run number every outshot is derived from |

## Open questions

- ~~Must the finish be on one of the source's five doubles?~~ **Resolved
  (2026-12-24):** any double; approved by the owner.
