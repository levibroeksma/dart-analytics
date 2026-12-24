# Shanghai

Current version: V4 (shipped 2026-12-24)
Entry points: standalone, routine step
Game type: `SHANGHAI`
Kernel: TRACK

## Features

Version and `Applies to` vocabulary: see `../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Applies to | Reason |
| --- | --- | --- | --- |
| Single player | V1 | Single | |
| Multiplayer (1v1) | V1 | 1v1 | |
| Config screen (presets shown) | V1 | All | |
| Rounds 1–7 | V3 | All | Scheduled for V3 as a Round range preset: the shipped range is fixed at 1–20 (`ShanghaiConfig` is an empty `.strict()` object; seed `0008`), so a shorter range is a schema change — a new ruleset version, not an edit to V1/V2 (D245) |
| Rounds 1–20 | V1 | All | |
| Round range presets (1–10, 11–20, 13–20) | V3 | All | Scheduled for V3 beside Rounds 1–7: same fixed-range gap, and 11–20 and 13–20 also need a start offset, since the active number is no longer the visit index plus one |
| Custom round range (free start/end) | V2+ | All | Wanted, unscheduled: V3 ships presets only (decided 2026-10-25) — a free start/end needs a two-field control and start ≤ end validation the presets avoid |
| Only active number scores | Dropped | All | Not a separate feature: only the Active number has ever scored — it is the V1 rule (see Progress / scoring), not an option that could be turned off |
| Active number: single / double / treble count | V1 | All | |
| Shanghai instant win (S+D+T in one visit) | V1 | All | |
| Highest total wins if no Shanghai | V1 | All | |
| Score-only mode (disable instant-win) | V3 | All | Scheduled for V3: no config key expresses it — `ShanghaiV2Config` carries `difficulty` and nothing else, so V3 adds a flag |
| Visit = 3 darts per round | V1 | All | |
| Track per-round score | V1 | All | |
| Target Needed difficulty (Normal/Hard) | V2 | All | Shipped as `ShanghaiV2Config.difficulty`: V1 scoring left a round with no target hit indistinguishable from a cautious one, so there was nothing to punish aimless rounds |
| Timed mode (3–30 minutes, runs restart, best run counts) | V4 | Single | Scheduled for V4: a run has a fixed length, so without a clock Shanghai cannot fill a routine step's minutes |
| Playable as a routine step | V4 | Single | Needs the timed mode |
| Timed mode in 1v1 | Dropped | 1v1 | Two seats on one clock have no fair turn order: whoever throws faster gets fewer of the shared minutes |
| Standard dartboard scoring (assumed) | V1 | All | |

## Identity

Round-by-round target game: each round has one **active number** (1, then 2, then 3, …). Score only on that number; chase the high total — or win instantly with a **Shanghai** (single, double, and treble of the active number in one three-dart visit). Standard dartboard scoring is assumed. (Empty source file — rules filled from common Shanghai practice.)

## Tags

### Standalone

| Axis | Tags |
| --- | --- |
| Skill | ACCURACY (primary), SCORING |
| Session role | CORE, RECREATIONAL |
| Format | SOLO, ONE_V_ONE |
| Difficulty | INTERMEDIATE |
| Mechanic | SEQUENTIAL, ACCUMULATION, FIXED_COUNT |
| Pressure | NONE |
| Family | PUB |

### Routine step

| Axis | Tags |
| --- | --- |
| Skill | ACCURACY (primary), SCORING |
| Session role | CORE |
| Format | SOLO |
| Difficulty | INTERMEDIATE |
| Mechanic | SEQUENTIAL, ACCUMULATION |
| Pressure | NONE |

## Objective

- **Round:** with three darts, score as much as possible on the active number only.
- **Session:** complete the round range (**1–20** in V1/V2; a preset in V3). Highest cumulative score wins, unless someone hits a **Shanghai** for an instant win.
- **1v1:** a Shanghai ends the match immediately for whoever hits it; otherwise both seats play all 20 rounds and the higher score wins (ties possible). <!-- 2026-08-22 -->

- **Timed (V4):** play the round range as often as the minutes allow. The highest finished run is the result.

## Config & presets

Before play, a **config screen** shows the session presets.

| Setting              | V1 preset                              | On config screen (V1) |
| -------------------- | -------------------------------------- | --------------------- |
| Players              | 1 seat, or 2 (guest or DartBot)        | Editable              |
| Rounds               | **1–20**                               | Shown, locked         |
| Shanghai instant win | On                                     | Shown, locked         |
| Scoring              | Only active number (S/D/T face values) | Shown, locked         |

## How to play

### Visit

Each round, the player throws **three darts** at the **active number** for that round (round 1 → number 1, round 2 → number 2, …).

### Progress / scoring

Only darts in the active number’s single, double, or treble score:

- Single → face value
- Double → 2× face value
- Treble → 3× face value

Anything else (wrong number, bull, miss) scores **0** for that dart. Add the visit total to the running score, then advance to the next number.

### Shanghai (instant win)

If one visit contains the **single, double, and treble** of the active number (**any order**), that is a **Shanghai** — the player **wins immediately**, regardless of totals.

### Finishing

If no Shanghai occurs, after the last round the **highest total** wins (solo: personal best / complete the run).

### Bust

N/A.

### Ends when

The last round of the range is played out — round 20 in V1/V2, the range's last
round in V3 — or a **Shanghai** lands, which ends it immediately. Nothing else bounds an
untimed session: no clock, no visit budget.

**Timed (V4):** the clock alone ends the session. A visit in hand when time runs
out is played to its third dart.

**Single:** the one seat plays all 20 rounds, or ends early on a Shanghai.

**1v1:** a Shanghai ends the match immediately for whoever hits it, and the
other seat gets no further rounds. Otherwise both seats play all 20 rounds and
the higher total wins; equal totals is a tie, with no tiebreak. A DartBot seat
counts as the opponent seat.

### Result

The total score, the per-round scores, and whether the session ended on a
Shanghai. In 1v1, the winning seat beside both seats' totals, or a tie.

**Timed (V4):** the number of finished runs, the best finished run, the score of
the run the clock cut short, and accuracy. The cut run never counts as the best
run, whatever its score.

## Later versions

### Target Needed

A difficulty toggle, **Normal** (default) or **Hard**:

- **Normal:** identical to V1 — only hits on the round's own number score; anything else scores 0 for that dart.
- **Hard:** a round must land at least one dart in the round's own single, double, or treble. A round with zero target hits halves the player's running total score (round-half-up) instead of merely adding 0. A round with at least one target hit is never penalized, whatever it scores.

Available under both Recreational and Analytical capture modes, same as V1.

### Variants

- **Round range preset** (V3): the player picks one of **1–7**, **1–10**, **11–20**, **13–20** or the existing **1–20**. The active number of the *n*th round (from 1) is the range start plus *n* − 1, and the session ends after the range's last round. Applies to every seat; a 1v1 match plays the same range for both seats. <!-- 2026-10-25 -->
- Custom round range (free start/end): any start ≤ end within 1–20 — `V2+`, not scheduled.
- **Score-only** mode (V3): a Shanghai no longer wins instantly. The visit scores like any other, every seat plays the whole range, and the highest total wins. In 1v1 equal totals is a tie, as in V1. Composes with Normal/Hard and with every range preset. <!-- 2026-10-25 -->
- **Timed** mode (V4): one player sets 3 to 30 minutes (10 by default). After the last round of the range a new run starts at the range start with a score of 0, until time is up. Always score-only: a Shanghai scores its visit and play goes on, so every run has the same length and best runs compare. Composes with Normal/Hard and with every range preset; a Hard halving only touches the current run. A second seat plays untimed. <!-- 2026-12-24 -->
- Multiplayer: all players take each round; first Shanghai in throwing order wins that path; else highest total

### Match structure

- First to N Shanghai wins; best of N full boards

## Glossary

| Term              | Version | Meaning                                                                                  |
| ----------------- | ------- | ---------------------------------------------------------------------------------------- |
| **Active number** | V1      | The only scoring segment for the current round.                                          |
| **Shanghai**      | V1      | Single + double + treble of the active number in one visit → instant win (when enabled). |
| **Normal**        | V2      | Target Needed off: a round with no target hit simply scores 0.                            |
| **Hard**          | V2      | Target Needed on: a round with no target hit halves the running total (round-half-up).    |
| **Round range preset** | V3 | One of 1–7, 1–10, 11–20, 13–20 or 1–20: the first and last active number of the session. |
| **Score-only**    | V3      | Instant win off: a Shanghai is an ordinary visit and the highest total after the last round wins. |
| **Timed**         | V4      | A clock of 3 to 30 minutes ends the session. Until then runs restart: a run is one pass over the round range, scored from 0. The best run is the highest score of a finished run; there is none before the first run is finished. |

## Capture

- **Capture / input mode:** RECREATIONAL + DETAILED_DARTS — every dart thrown is
  recorded. Also implemented: ANALYTICS + VISUAL_BOARD, the same darts with real
  landing coordinates.
- **One dart's fact:** intended = **nothing stored** — both the target number
  and the ring are null. Single, double and treble of the round's number are all
  legitimate aims (and all three in one visit is the Shanghai), so recording one
  ring would fabricate an intent the player never held; the round's number is
  recoverable from the visit index instead (V3: from the visit index plus the
  session's range start; V4 timed: the visit index wraps at the range length,
  as each run starts the range over). Hit = whatever landed; `score` = the
  **board** score of that dart (S7 = 7, T7 = 21, miss or wrong number = that
  dart's own board score, which the game then ignores) — never the round's
  Shanghai points.
- **Stage type:** one `EXERCISE_BLOCK` per seat for the whole session — stage
  ownership is `PER_SEAT`, so a 1v1 match holds one block per seat. A round is a
  turn inside that block, not a stage of its own.
- **Derived, never stored:** the running total, the per-round scores, whether
  a visit was a Shanghai and, in a timed game, the runs and the best run — folded from the dart facts against the round's own
  number.
- **Stored at visit end:** `turns.total_score` holds the visit's counted change
  to the running total, so a Hard-mode halving is a negative visit total and a
  seat's turn totals sum to its score (D376). In a timed game they sum to every
  run's score together.

## Open questions

- ~~Default round length for product (7 vs 20).~~ **Resolved:** 20 — the shipped
  ruleset fixes the range at 1–20 with nothing configurable (`ShanghaiConfig` is
  an empty `.strict()` object; seed `0008`).
- Multiplayer tie if two Shanghais in the same round (usually first in order).
