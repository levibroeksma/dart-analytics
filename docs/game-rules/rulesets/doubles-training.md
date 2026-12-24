# Doubles Training

Current version: V3 (shipped 2026-12-24)
Entry points: standalone, routine step
Game type: `DOUBLES_TRAINING`
Kernel: TRACK

## Features

Version and `Applies to` vocabulary: see `../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Applies to | Reason |
| --- | --- | --- | --- |
| Single player | V1 | Single | |
| Multiplayer (1v1) | V1 | 1v1 | |
| Config screen (presets shown) | V1 | All | |
| Easy mode (advance after visit even on miss) | V1 | All | |
| Hard mode (stay until hit) | V2 | All | V1's `DoublesTrainingConfig.mode` admits only `EASY`, so the mode needs its own ruleset version |
| Challenge mode (miss all 3 → step back; D1 miss → game over) | V2 | All | Same single-value `mode` enum in V1 as Hard mode; it also adds a step-back rule |
| Timed run (3–30 minutes; Easy and Hard) | V3 | Single | A clock needs its own ruleset version: V1 and V2 configs admit no duration |
| Order: Low → high (ending on bull) | V1 | All | |
| Order: High → low (bull leads) | V1 | All | |
| Order: Random (all 21 targets shuffled) | V1 | All | |
| 3 darts per double | V1 | All | |
| Hit ends visit early | V1 | All | |
| Track overall hit/miss ratio | V1 | All | |
| Track per-target hit/miss ratio | V1 | All | |
| Track which dart hit (1st / 2nd / 3rd) | V1 | All | |
| Standard dartboard (assumed) | V1 | All | |

## Identity

Doubles practice: work through each double (and bull) with three darts per target. Modes range from “keep moving” easy practice to stay-until-hit and step-back challenge. Standard dartboard is assumed; only the **double** (or bull as double-bull / bull target) counts as a hit.

## Tags

### Standalone

| Axis | Tags |
| --- | --- |
| Skill | DOUBLES (primary) |
| Session role | CORE, BENCHMARK |
| Format | SOLO, ONE_V_ONE |
| Difficulty | ADVANCED |
| Mechanic | SEQUENTIAL, FIXED_COUNT |
| Pressure | NONE |
| Family | STANDARD |

### Routine step

| Axis | Tags |
| --- | --- |
| Skill | DOUBLES (primary) |
| Session role | CORE, BENCHMARK |
| Format | SOLO |
| Difficulty | ADVANCED |
| Mechanic | SEQUENTIAL, FIXED_COUNT |
| Pressure | NONE |

## Objective

- **Target:** hit the current double within the visit rules for the active mode.
- **Session (V1 easy):** visit every double once in order (1…20, then bull), whether or not you hit.
- **Session (V2 Hard, Challenge):** hit all 21 targets in the chosen order. Under Challenge the run can also end early in a game over.
- **1v1:** most doubles hit across all 21 targets wins; ties possible, no tiebreak in this version.
- **1v1 (V2 Hard, Challenge):** first to hit the last target wins. Under Challenge the last seat standing also wins.

## Config & presets

Before play, a **config screen** shows the session presets.

| Setting | V1 preset                   | On config screen (V1) |
| ------- | --------------------------- | --------------------- |
| Players | 1 seat, or 2 (guest or DartBot) | Editable          |
| Mode    | Easy                        | Shown, locked         |
| Mode (V2) | Easy, Hard or Challenge; Easy is the default | Editable |
| Order   | Low → high, high → low, or randomized — player's choice | Editable |
| Duration (V3) | Untimed, or 3 to 30 minutes; 10 when timed | Editable for one player in Easy or Hard |

## How to play — Easy mode

### Visit

Three darts at the current double. A **miss** is anything that is not that double.

**Bull (V1, resolved):** the bull target means the **inner bull (double bull, 50) only** — it is the double of the bull, so it is the only hit. The **outer bull (25) is a miss**, consistent with Bob's 27.

If the player **hits** the double on the first or second dart, the visit **ends immediately** — collect darts and move to the next target.

If all three miss, still **move on** to the next double.

### Progress

Order: **D1 → D2 → … → D20 → bull** by default (low → high). High → low
reverses it with bull leading — **bull → D20 → … → D1** — matching Singles
Training's convention rather than "ending on bull." Randomized shuffles all
21 targets (the 20 doubles and bull) together; bull can land anywhere.
Complete the path once, in whichever order the player chose at setup.

### Finishing

Session ends after the bull visit.

### Bust

N/A.

### Ends when

The path is complete: all 21 targets — the 20 doubles and the bull — visited
once, in whichever order was chosen at setup. Nothing else bounds a run: no
clock, no visit budget, and under Easy a miss never repeats a target.

**Single:** the one seat plays its own path to the end.

**1v1:** each seat plays its own full path and neither is cut short; the match
ends once both are done. Most doubles hit wins; equal counts is a tie, with no
tiebreak. A DartBot seat counts as the opponent seat.

### Result

Doubles hit out of 21, the overall hit/miss ratio, the per-target ratio, and
which dart of each visit scored the hit. In 1v1, the winning seat beside both
seats' hit counts, or a tie.

## Later versions

### Variants — Hard mode

Same three darts per target and early end on hit, but the player **stays on the double until it is hit**. Missed visits repeat the same target.

**Ends when (Hard):** the last target of the chosen order is hit. A visit with 3 misses never moves the target, so a run has no visit limit.

**Single:** the run completes on the hit at the last target.

**1v1:** first to hit the last target wins and the match ends at once. A tie cannot happen. A DartBot seat counts as the opponent seat.

### Variants — Challenge mode

Same as hard for hits, but if the player **misses with all three darts**, they **move back** one double. On **D1**, missing all three is **game over**.

**D1 in the other orders:** D1 stands for the first target of the chosen order. That is the bull for high → low, and the first shuffled target for random. "Move back" means the previous target in that same order.

**Ends when (Challenge):** the last target of the chosen order is hit, or a visit at the first target has 3 misses.

**Single:** the hit at the last target completes the run. 3 misses at the first target end it as a game over.

**1v1:** first to hit the last target wins. If one seat is game over, the other seat wins and the match ends at once. A tie cannot happen. A DartBot seat counts as the opponent seat.

### Variants — Timed

One player, Easy or Hard, 3 to 30 minutes. The rules of a visit do not change.

**Run:** one walk through all 21 targets. When a run is complete, the next run starts at once at the first target of the same order. A random order is not shuffled again.

**Ends when (Timed):** the time is up. A visit in progress is played out first.

Challenge has no timed version, because a game over would end the run before the clock. A second player also makes the session untimed.

As a routine step, the step's minutes are the duration.

### Result — Timed

Runs completed, the best run, the target reached, hits, misses, accuracy, and which dart of each visit scored the hit. The best run is the one with the fewest darts in Hard, and the one with the most hits in Easy, where every run visits each target once.

### Result — Hard and Challenge

Targets hit, missed visits, accuracy, and which dart of each visit scored the hit. A target can be visited more than once, so every visit counts in the per-target ratio. Under Challenge the result also shows a game over.

### Other — Tracks

- Overall hit/miss ratio
- Per-target hit/miss ratio
- Which dart of the visit scored the hit (1st / 2nd / 3rd)

## Glossary

| Term          | Version | Meaning                                                |
| ------------- | ------- | ------------------------------------------------------ |
| **Easy**      | V1      | One visit per double; advance even after three misses. |
| **Hard**      | V2      | Remain on a double until hit.                          |
| **Challenge** | V2      | Three misses → previous double; D1 wipe → game over.   |
| **Timed run** | V3      | A session with a countdown. Each walk through all 21 targets is one run. |
| **Hit**       | V1      | Dart in the required double; on the bull target, the inner bull only. |
| **Low → high**  | V1    | D1, D2, … D20, bull.                                   |
| **High → low**  | V1    | Bull, D20, D19, … D1.                                  |
| **Random**      | V1    | All 21 targets (the 20 doubles and bull) shuffled together per session; bull can land anywhere. |

## Capture

- **Capture / input mode:** RECREATIONAL + DETAILED_DARTS — only the darts actually thrown are recorded, so a visit ended early by a hit stores one or two darts, not three.
- **One dart's fact:** intended = the current double (`DOUBLE` on its number; `INNER_BULL` on 25 for the bull target); hit = whatever landed; `score` = the **board** score of that dart (D1 = 2, S5 = 5, miss = 0).
- **Stage type:** one `EXERCISE_BLOCK` for the whole run.
- **Derived, never stored:** overall and per-target hit/miss ratios, and which dart of the visit scored the hit — all readable from the dart facts.

## Open questions

- None. Bull identity resolved 2026-07-26 (inner bull only; see Visit).
