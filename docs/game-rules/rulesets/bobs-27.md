# Bob's 27

Current version: V3 (shipped 2026-12-24)
Entry points: standalone, routine step
Game type: `BOBS27`
Kernel: TRACK

## Features

Version and `Applies to` vocabulary: see `../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Applies to | Reason |
| --- | --- | --- | --- |
| Single player | V1 | Single | |
| Multiplayer vs guest | V1 | 1v1 | |
| Vs DartBot | V1 | 1v1 | |
| Config screen (presets shown) | V1 | All | |
| Start score 27 | V1 | All | |
| Path D1…D20 then bull | V1 | All | |
| 3 darts per double | V1 | All | |
| Hit: add double’s value to score | V1 | All | |
| Full miss visit: subtract 1× double’s value | V1 | All | |
| Miss = anything except the double | V1 | All | |
| Traditional: ≤0 is game over | V1 | All | |
| Traditional: win if score > 0 after bull visit | V1 | All | |
| Easy / beginner: cannot die (negative allowed) | V2 | All | Scheduled for V2 (2026-10-23): `Bobs27Config` is a strict object with no mode key, so the mode arrives as a new ruleset version, `BOBS27_V2`, and V1 stays untouched |
| Easy: ends after bull visit regardless of score | V2 | All | Scheduled for V2 (2026-10-23): the other half of the Easy mode above, same ruleset version. The run has no win or loss; the result is the final score |
| Runs as a routine step (timed, Easy) | V3 | Single | Added 2026-12-24: a step is minutes, and V2 has no clock, so `BOBS27_V3` adds one. Only a routine step starts it; the setup screen keeps V1 and V2 |
| Standard dartboard (assumed) | V1 | All | |

## Identity

Popular doubles training game with a running score. Start at **27**, throw three darts at each double from 1 through 20, then the bull. Hits add the double’s value; a clean miss visit subtracts it. Standard dartboard is assumed.

## Tags

### Standalone

| Axis | Tags |
| --- | --- |
| Skill | DOUBLES (primary) |
| Session role | CORE, BENCHMARK |
| Format | SOLO, ONE_V_ONE |
| Difficulty | ADVANCED |
| Mechanic | SEQUENTIAL, FIXED_COUNT |
| Pressure | PENALTY |
| Family | STANDARD |

### Routine step

| Axis | Tags |
| --- | --- |
| Skill | DOUBLES (primary) |
| Session role | CORE |
| Format | SOLO |
| Difficulty | ADVANCED |
| Mechanic | SEQUENTIAL, FIXED_COUNT |
| Pressure | PENALTY |

## Objective

- **Traditional:** survive the path without hitting **0 or below**; after the bull visit, finish with a **positive** score to win.
- **Session (V1):** one full traditional run (D1…D20, bull).
- **1v1:** first to bust loses; the other seat wins (elimination); if neither busts, higher final score wins, equal is a tie. <!-- 2026-08-22 -->
- **Easy (V2):** play the whole path; nobody dies. The aim is the highest final score. **1v1:** higher final score wins, equal is a tie.

## Config & presets

Before play, a **config screen** shows the session presets.

| Setting     | V1 preset       | On config screen (V1) |
| ----------- | --------------- | --------------------- |
| Players     | 1 seat, or 2 (guest or DartBot) | Editable |
| Mode        | Traditional     | Shown, locked         |
| Mode (V2)   | Traditional or Easy; Traditional is the default | Editable |
| Duration (V3) | The step's minutes, 3 to 30 | Not shown: the routine sets it |
| Start score | 27              | Shown, locked         |
| Path        | D1 → D20 → bull | Shown, locked         |

## How to play — Traditional

### Visit

Three darts at the **current double**. A **miss** is anything that is not that double.

### Scoring

- Each **hit** on the double adds **that double’s board value** (2× its number) to the running score (e.g. D1 = +2 per hit, D20 = +40 per hit). Multiple hits in one visit each add that same board value — two hits at D20 add 80, three add 120. There is no further bonus for a multi-hit visit.
- If **all three darts miss**, subtract **one times** the double’s board value once (e.g. three misses at D1 → −2).

Examples:

```
Start 27, target D1
MISS, D1, MISS  →  27 + 2 = 29  (one hit)

Start 27, target D1
MISS, MISS, MISS  →  27 − 2 = 25
```

_(Rule: sum hit board values, or subtract 1× board value on a full-miss visit.)_

### Progress

After each visit, advance to the next double (1 → 2 → … → 20 → bull).

**Bull (V1, resolved):** only the **inner bull (double bull, 50)** counts as a hit. A dart in the **outer bull (25) is a miss**, exactly like any other non-target dart. The bull’s “double value” for both adding and subtracting is **50** — a hit adds 50, a three-dart miss visit subtracts 50.

### Finishing / dying

- If the score reaches **0 or below** at any point → **game over** (loss).
- After three darts at the bull, if the score is still **positive** → **win**.

### Bust

N/A as X01 bust; going to ≤0 ends the traditional game.

### Ends when

The path is finished — three darts at the bull, after D1 through D20 — or the
score reaches **0 or below**, whichever comes first. Nothing else bounds a run.

**Single:** the one seat plays its own path; dying ends the run as a loss,
surviving the bull visit with a positive score ends it as a win.

**1v1:** elimination — the first seat to reach 0 or below loses and the match
ends there, the other seat wins. If both seats clear the bull visit with a
positive score, the higher final score wins; equal scores are a tie with no
winner. A DartBot seat counts as the opponent seat.

### Result

The final score, the win or loss, and per target: hits and full-miss visits. In
1v1, the winning seat beside both seats' final scores.

## Later versions

### Variants — Easy / beginner

Player **cannot die**; score may go negative. Run still ends when the bull visit is complete.

Scoring, path, bull rule and the three-darts-per-double visit are exactly Traditional; only the death check is removed. A full miss visit subtracts as usual, so the running score can fall below zero and keep falling. <!-- 2026-10-23 -->

**Single:** the run completes after the bull visit with no win or loss. The result is the final score, which may be negative.

**1v1:** no seat is eliminated; both seats play the full path. The higher final score wins; equal scores are a tie with no winner. A DartBot seat counts as the opponent seat.

**Result (Easy):** the final score, and per target: hits and full-miss visits. No win or loss in single; in 1v1, the winning seat (or a tie) beside both seats' final scores.

### Variants — Easy against the clock

V3, the run a routine step plays. Every rule is Easy, plus a time limit.

**Single:** one run, one seat. It ends after the bull visit or when the clock
reaches the limit, whichever comes first. A visit open at the limit is played
out, with its miss penalty. With no dart thrown at the limit, the first visit
is still played. The result is the score and the double reached; there is no win
or loss, and a finished run does not start again. <!-- 2026-12-24 -->

### Match structure / other

- Guest and DartBot opponents both shipped under V1 (traditional only); the
  same seats under Easy follow whenever Easy ships.

## Glossary

| Term                | Version | Meaning                                                |
| ------------------- | ------- | ------------------------------------------------------ |
| **Hit**             | V1      | Dart in the required double; on the bull target, the inner bull only. |
| **Full miss visit** | V1      | All three darts miss → subtract 1× the double’s value. |
| **Traditional**     | V1      | ≤0 ends the game; positive after bull wins.            |
| **Easy**            | V2      | No death; finish the path even with a negative score.  |

## Capture

- **Capture / input mode:** RECREATIONAL + DETAILED_DARTS — every dart thrown is recorded.
- **One dart's fact:** intended = the current double (`DOUBLE` on its number; `INNER_BULL` on 25 for the bull target); hit = whatever landed; `score` = the **board** score of that dart (D20 = 40, T5 = 15, miss = 0) — never the game's point value.
- **Routine step (V3):** ANALYTICS + VISUAL_BOARD; each dart also stores its board position. The time limit is in the session's configuration, never in a dart.
- **Stage type:** one `EXERCISE_BLOCK` for the whole run.
- **Derived, never stored:** the running score, and the full-miss penalty. A visit's turn total is the sum of its darts' board scores and is never negative.

## Open questions

- None. Multi-hit math and bull scoring resolved 2026-07-26 (see Scoring and Progress); the
  per-hit value formula corrected from face value to board value 2026-08-12 (D207,
  `decisions/game-engine/`).
