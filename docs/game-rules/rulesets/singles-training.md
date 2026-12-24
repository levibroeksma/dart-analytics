# Singles Training

Current version: V5 (shipped 2026-12-24)
Entry points: standalone, routine step
Game type: `SINGLES_TRAINING`
Kernel: TRACK

## Features

Version and `Applies to` vocabulary: see `../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Applies to | Reason |
| --- | --- | --- | --- |
| Single player | V1 | Single | |
| Multiplayer (1v1) | V1 | 1v1 | |
| Online multiplayer | V2+ | 1v1 | Wanted, unscheduled: every seat is local to one device — a remote seat needs a whole networked session layer that does not exist |
| Config screen (presets shown) | V1 | All | |
| Order: Low → high (1…20, bull) | V1 | All | |
| Order: High → low (bull…1) | V1 | All | |
| Order: Random (each target once) | V1 | All | |
| Training points: S=1, D=2, T=3 per dart on target | V1 | All | |
| Easy: score whatever you hit (misses allowed) | V1 | All | |
| Hard: at least 1 dart must hit the target | V2 | All | Shipped as `SinglesV2Config.difficulty = HARD`: V1 had no bust condition at all, so nothing made a visit cost anything |
| Extreme: at least 2 darts must hit | V2 | All | Shipped as `SinglesV2Config.difficulty = EXTREME`, alongside Hard and for the same reason |
| Accuracy mode: only outer single / either bull ring scores | V3 | All | Shipped as `SinglesV3Config`: it needs coordinate capture to tell an outer single from an inner one, which only arrived with ANALYTICS + VISUAL_BOARD |
| Professional: all 3 darts must hit | V4 | All | Shipped as `SinglesV4Config.difficulty = PROFESSIONAL`: the V3 schema admits 3 levels only, so a fourth needed a new ruleset version |
| Visit = 3 darts per target | V1 | All | |
| Track score / hit quality | V1 | All | |
| Standard dartboard layout (assumed) | V1 | All | |
| PAW (numbers 1–20 only, no bull round) | V4 | All | Shipped as `SinglesV4Config.target_set = NUMBERS_ONLY`: up to V3 `target_order` must hold exactly 21 targets |
| 180 Around the Clock: S=1, D=1, T=3 per dart, numbers 1–20 only | V4 | All | Shipped as `SinglesV4Config.scoring_mode = ONE_EIGHTY`: up to V3 `scoring_mode` admits `STANDARD`/`ACCURACY` only and the bull is always played |
| Timed: runs repeat until 3 to 30 minutes are up | V5 | Single | Shipped as `SinglesV5Config`: a routine step needs a native timed mode, and up to V4 a run ends at its last target |
| Best run: the most training points of any run | V5 | Single | A timed game holds several runs, so it needs one comparable number |
| Routine step | V5 | Single | Needs the timed mode above |
| 180 Around the Clock tiebreak round | Deferred | 1v1 | Blocked on: the round's target is "mutually agreed" in the source, a judgement the app cannot make; the variant reports a tie meanwhile |

## Identity

Section training: one target at a time, three darts each, scoring by ring quality (single / double / treble) rather than face value. Builds consistency around the board. Standard board layout is assumed; point values here are **training points**, not X01 points.

## Tags

### Standalone

| Axis | Tags |
| --- | --- |
| Skill | ACCURACY (primary) |
| Session role | WARM_UP, CORE |
| Format | SOLO, ONE_V_ONE |
| Difficulty | BEGINNER |
| Mechanic | SEQUENTIAL, FIXED_COUNT, ACCUMULATION |
| Pressure | NONE |
| Family | STANDARD |

### Routine step

| Axis | Tags |
| --- | --- |
| Skill | ACCURACY (primary) |
| Session role | WARM_UP, CORE |
| Format | SOLO |
| Difficulty | BEGINNER |
| Mechanic | SEQUENTIAL, FIXED_COUNT, ACCUMULATION |
| Pressure | NONE |

## Objective

- **Target:** throw three darts at the current section; earn training points for hits on that section.
- **Session (V1):** complete the full order (all numbers and bull once) and total the points.
- **1v1:** highest total training points wins; ties possible, no tiebreak in this version.

## Config & presets

Before play, a **config screen** shows the session presets. In V1 most values are visible but locked; order is the one editable knob.

| Setting    | V1 preset                                                       | On config screen (V1) |
| ---------- | --------------------------------------------------------------- | --------------------- |
| Players    | 1 seat, plus an optional guest or DartBot seat (every version)  | Editable              |
| Order      | Low → high, high → low, or randomized — player's choice         | Editable              |
| Difficulty | Easy (default), Hard, Extreme (V2), Professional (V4) — see Later versions | Editable (V2+) |
| Points     | Single = 1, Double = 2, Treble = 3 (only on the current target) | Shown, locked         |
| Scoring    | Standard (default), Accuracy (V3), 180 Around the Clock (V4)     | Editable (V3+)         |
| Targets    | 1–20 and bull (default), or 1–20 only (PAW, V4); fixed at 1–20 under 180 Around the Clock | Editable (V4)         |
| Duration   | Untimed (default), or 3 to 30 minutes for one player (V5)       | Editable (V5)         |

## How to play

### Visit

Each **target** gets one visit of **exactly three darts** (or up to three — all three are thrown for scoring). Then move to the next target in the order.

### Progress / scoring

Only darts that land in the **current** section score:

- **Single** of that number → **1** training point
- **Double** → **2**
- **Treble** → **3**

Anything else is a miss for that dart (0). Sum points across the whole run.

Bull: treat as its own target at the end of low→high (or start of high→low).

**Bull training points (V1, resolved):** **outer bull = 1 point, inner bull = 2 points** — the same single/double ladder as every other target, with no treble on the bull. Anything that is not a bull is a miss for that dart.

### Finishing

Session ends when every target in the order has been visited once.

### Bust

N/A.

### Ends when

Every target in the order has been visited once — all 21, the numbers 1–20 and
the bull, or the 20 numbers when the bull is not played (V4). Nothing else
bounds an untimed run: no clock, no visit budget. A timed game (V5) ends when
its minutes are up, see Timed below. From V2, a Hard or Extreme run can also
end early, the moment a visit fails its mandatory-hit requirement; from V4 a
Professional run can too.

**Single:** the one seat plays its own order to the end, or ends early on a
failed mandatory hit under Hard/Extreme/Professional.

**1v1:** both seats play their full order and neither is cut short; the match
ends once both are done, and the higher training-point total wins, with equal
totals a tie and no tiebreak. Under Hard/Extreme/Professional a failed mandatory
hit instead ends the match immediately and the other seat wins, whatever the points. Every
new untimed session is V4, 1v1 included, so every difficulty, target set and scoring
applies to a guest or DartBot seat (2026-12-24); V1, V2 and V3 sessions still
resume and replay under their own rules.

### Result

The total training points, with hit quality per target. In 1v1, the winning seat
beside both seats' totals, or a tie.

## Later versions

### Hard / Extreme / Professional difficulty

A difficulty toggle, **Easy** (default), **Hard**, **Extreme**, or **Professional** (V4), editable on the config screen alongside order:

- **Easy:** identical to V1 — score whatever ring is hit; misses just score 0 for that dart. No bust condition.
- **Hard:** a visit must land at least 1 of its 3 darts on the current section (single, double, or treble on a NUMBER target; outer or inner on BULL) — independent of the ring's point value. Failing at the visit's 3rd dart ends the run immediately: solo, the session ends as a loss; 1v1, the match ends immediately and the other player wins, regardless of either player's own progress or points (Bob's 27-style elimination).
- **Extreme:** same rule, but at least 2 of the visit's 3 darts must land on the current section.
- **Professional (V4):** same rule, but all 3 darts must land on the current section, any ring. The check stays at the visit's 3rd dart, so a visit whose 1st dart misses is still thrown in full.

Available under both Recreational and Analytical capture modes, same as V1.

### Accuracy mode

A scoring-mode toggle, **Standard** (default, identical to V1/V2's ring-quality scoring) or **Accuracy**, editable on the config screen alongside order and difficulty:

- **Standard:** identical to V1/V2 — single = 1, double = 2, treble = 3 on a NUMBER target; outer bull = 1, inner bull = 2.
- **Accuracy:** only the outer (large) single ring on a NUMBER target scores — 1 point. A miss, a double, a treble, the inner single, or a hit on the wrong target all score 0 for that dart. On the BULL, either ring (outer or inner) scores 1 point — the bull has no "outer single" equivalent, so the whole segment counts.

Accuracy mode is combinable with Hard/Extreme/Professional: the mandatory-hit bust check still counts a dart as "hit" whenever it lands anywhere in the current section (any ring), independent of whether that ring actually scores under Accuracy.

Accuracy mode requires `ANALYTICS` + `VISUAL_BOARD` capture (coordinate capture is the only way to distinguish an outer single from an inner one) — the per-dart keypad (`RECREATIONAL` + `DETAILED_DARTS`) only ever records a generic single hit, so the setup screen offers no Accuracy choice under keypad capture, and the toggle defaults to Standard. From V4 the keypad does show the toggle, with Standard and 180 Around the Clock (2026-12-24).

### Variants

- **Professional:** all 3 darts must hit; see the difficulty section above.
- **PAW** (Points Around the World): Singles Training over the numbers
  1–20 only — no bull round, so 20 visits and 60 darts. Single 1, double 2,
  treble 3 on the current number: at most 9 a number and 180 a run (186 with
  the bull). Source: dolfdarts.com, "PAW" (https://dolfdarts.com/games/paw,
  read 2026-10-12). Its Reverse PAW is High → low without the bull; its PAW
  with Bull is the 21-target run above, though the source scores the bull
  outer 1 or 2 and inner 3 against this file's outer 1, inner 2. The source is
  solo; seats follow Singles Training. PAW combines with every difficulty, every
  order and Accuracy, where a perfect run is 60 (2026-12-24): each of those
  rules reads the current number alone.
- **180 Around the Clock:** the same one-target-per-visit run with another points
  ladder and target set. Per dart on the current number: treble 3, single 1
  (outer or inner), double 1, anything else 0 — a double scores no more than a
  single, so the treble is the only bonus. Targets are the numbers 1–20 only, no
  bull: 20 visits, 60 darts, at most 9 a visit and 180 a run. Visits are thrown
  in full and a miss just scores 0, as Easy. In 1v1 the higher total wins and
  equal totals tie, as above; the source's extra tiebreak round is deferred.
  180 is one of the Scoring values, so it never combines with Accuracy: both
  redefine the points. It fixes the targets at 1–20. Order stays editable (the
  source plays 1 → 20, the default) and every difficulty applies; the
  mandatory-hit check counts any ring, as under Accuracy (2026-12-24).
  Seats stay as this file's — the source allows up to eight, but the cap is 2
  (`app/src/services/session-seats.service.ts#SEAT_CAPS`).
- **180 Around the Clock tiebreak round:** on equal totals, one more round at a
  single target number the two players agree on, scored as the variant. Deferred
  (see Features): the target is agreed, not derived.

### Timed

One player plays runs against the clock, for 3 to 30 minutes (V5, 2026-12-24).

- A run that ends starts the next one at the first target with 0 points. A run
  ends when its last target has been visited, or when a visit fails the
  mandatory hits of Hard, Extreme or Professional. The match does not end on
  either.
- Only a run that visited its last target counts as **completed**.
- When time is up between visits, the game ends. When time is up during a
  visit, that visit is thrown in full first.
- The result is the **best run**: the most training points of any run,
  including a failed run and the run that time stopped. Beside it are runs
  completed and the accuracy over every dart.
- Random order is drawn once; each run of the game repeats it.
- Every order, target set, difficulty and scoring value applies unchanged.
- A routine step always plays timed, with the step's minutes.

### Match structure

- Multiplayer / online multiplayer

## Glossary

| Term                | Version | Meaning                                                                         |
| ------------------- | ------- | ------------------------------------------------------------------------------- |
| **Training points** | V1      | S/D/T quality score on the current section (1/2/3), not face-value X01 scoring. On the bull: outer 1, inner 2. |
| **Low → high**      | V1      | 1, 2, … 20, bull.                                                               |
| **High → low**      | V1      | Bull, 20, 19, … 1.                                                              |
| **Random**          | V1      | All 21 targets (1–20 and bull) shuffled together per session; bull can land anywhere. |
| **PAW**             | V4      | Singles Training over 1–20 with no bull round; also called Points Around the World. |
| **180 Around the Clock** | V4 | Singles Training scored treble 3, single 1, double 1 on the numbers 1–20 only, no bull; a perfect run totals 180. |
| **Best run** | V5 | The most training points of any run of a timed game, finished or not. |
| **180 Around the Clock tiebreak round** | Deferred | One extra round at a mutually agreed target number when 180 Around the Clock totals are equal. |

## Capture

- **Capture / input mode:** RECREATIONAL + DETAILED_DARTS — every dart thrown is recorded.
- **One dart's fact:** intended = **nothing stored** — both the target number and the ring are null; single, double and treble on the current segment are all valid intentional outcomes, so recording either half of the pair would fabricate an intent the player never held (and a target number with no ring is rejected by `chk_dart_target_consistency` regardless). The intended target is recoverable from the visit index instead, since Singles plays one fixed target per visit. Hit = whatever landed; `score` = the **board** score of that dart (T1 = 3, S20 = 20, inner bull = 50) — never the 1/2/3 training points.
- **Stage type:** one `EXERCISE_BLOCK` for the whole run.
- **Derived, never stored:** training points. They follow from the hit segment and ring against the visit's target.
- **180 Around the Clock (V4):** dart facts are unchanged — intended stays
  nothing stored, `score` stays the board score. The intended target is still
  recovered from the visit index, over 20 visits rather than 21. Training points
  are derived with a fixed 1/1/3 ladder that the snapshot's `scoring_mode`
  selects; never stored.
- **PAW (V4):** dart facts are unchanged; the snapshot's `target_set` and
  `target_order` name the 20 targets.
- **Timed (V5):** dart facts and the one stage are unchanged. Where a run ended
  is derived by replaying the darts, never stored. The intended target is
  recovered from that replay, not from the visit index.

## Open questions

- Training-point values for outer vs inner bull resolved 2026-07-26 (outer 1, inner 2).
- **Blocked:** a dart fact with a target number and no intended ring is currently rejected by `chk_dart_target_consistency` (migration `0007`). Needs a decision before Singles Training sessions can be uploaded — see `docs/architecture/05-Database/06-Spec/04-Runtime-Layer.md` § darts.
- 180 Around the Clock tiebreak round: the source plays "a single additional
  round at a mutually agreed target number". Who proposes the number, and does
  a number already played count? Unstated. Until settled, the variant
  reports a tie.
- 180 Around the Clock, source sub-variations not recorded: a bull as a 21st
  visit (inner 3, outer 1) clashes with this file's bull ladder (outer 1, inner
  2); a 1–10 half board.
