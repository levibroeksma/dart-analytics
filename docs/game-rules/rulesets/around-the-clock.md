# Around the Clock

Current version: V5 (shipped 2026-12-24)
Entry points: standalone, routine step
Game type: `AROUND_THE_CLOCK`
Kernel: TRACK

## Features

Version and `Applies to` vocabulary: see `../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Applies to | Reason |
| --- | --- | --- | --- |
| Single player | V1 | Single | |
| Multiplayer (1v1) | V1 | 1v1 | |
| Config screen (presets shown) | V1 | All | |
| Clock path: low → high (1…20, then bull) | V1 | All | |
| Clock path: high → low | V2 | All | Scheduled for V2 (2026-09-23): the training drill needs it, and `AroundTheClockConfig` is an empty `.strict()` object, so the toggle arrives as a new ruleset version |
| Clock path: Odds first (1, 3 … 19, then 2, 4 … 20, then bull) | V2 | All | Scheduled for V2 (2026-09-23), with high → low and for the same reason: the fixed 1…20 path cannot express it |
| Other directions / paths | V5 | All | Scheduled for V5 (2026-12-24): clockwise and counter-clockwise round the board from 20, bull last — the only common orders the existing direction and odds-first settings cannot express |
| Any segment counts (single/double/treble of the number) | V1 | All | |
| Outer single only (segment lock) | V2 | All | Scheduled for V2 (2026-09-23): the training drill counts only the outer single. Needs ANALYTICS + VISUAL_BOARD — keypad capture records an unbanded `SINGLE` (`app/src/modules/game/types.ts:391-393`) |
| Doubles-only / trebles-only path | V5 | All | Scheduled for V5 (2026-12-24): two more values of the segment rule; both work on keypad capture, which records doubles and trebles |
| Bull once (single or double bull) | V1 | All | |
| Easy: advance on any hit in the visit | V1 | All | |
| Intermediate: at least 1 dart on target per visit | V2 | All | Scheduled for V2 (2026-09-23): no difficulty key exists in V1; the fail behaviour is now settled as a step back |
| Hard: at least 2 of 3 darts on target | V2 | All | Scheduled for V2 with Intermediate, same reason |
| Pro: all 3 darts on target | V2 | All | Scheduled for V2 with Intermediate, same reason |
| Step back one target on a failed visit | V2 | All | Scheduled for V2 (2026-09-23): the fail behaviour the harder modes take — answers the open question below |
| Nine Lives: three lives, a visit with no hit costs one, out at zero | V3 | Single | Scheduled for V3 (2026-10-21): Nine Lives ships as this setting, not its own ruleset (`nine-lives.md` §Open questions). Path settings combine with it; difficulty stays Easy and the run is untimed, so it is not a routine step |
| Nine Lives in 1v1: first to the bull wins, else last standing | V4 | 1v1 | Scheduled for V4 (2026-10-26): lifts the `AROUND_THE_CLOCK_V3` seat cap from one to two in place, with no new ruleset version; the match ends at the first bull or when one seat is out, replacing the fewest-darts finish for this setting only (`nine-lives.md` §Ends when) |
| Fail / lose the game on missed visit (harder modes) | V5 | All | Scheduled for V5 (2026-12-24): an on-fail choice beside Step back; needs Intermediate, Hard or Pro and an untimed run, because Easy has no failed visit and a timed run ends only on its clock |
| Timed run (3–30 minutes) | V2 | Single | Scheduled for V2 (2026-09-23): the drill asks how far you get in a set time; V1 has no clock (see Ends when) |
| Timed run in 1v1 | V5 | 1v1 | Scheduled for V5 (2026-12-24): one shared clock, because one device alternates seats and a clock per seat would need a pause at each change |
| Clock restart when time remains | V2 | Single | Scheduled for V2 (2026-09-23), with the timed run: finishing the path early must not end a timed run |
| Runs as a routine step (timed) | V2 | Single | Scheduled for V2 (2026-09-23): the point of this version is use in training routines, via the `GAME` exercise type |
| Car Rally (player-set course, two-hit obstacles) | V5 | All | Scheduled for V5 (2026-12-24): the course is a list of number and hits in the configuration snapshot. Also playable alone, as darts to finish. The source's Team Relay stays out: this ruleset seats 2 and has no teams |
| Three in a Bed (all 3 darts in one bed to advance) | V5 | All | Scheduled for V5 (2026-12-24): a stay-put fail, a wedge or strict bed, a 1…20 path with no bull, and one tiebreak visit at the bull |
| Three in a Bed on outer singles only (the source's Big Singles Only) | Deferred | All | Blocked on a third bed rule that only ANALYTICS + VISUAL_BOARD can record; the wedge and strict beds work on both inputs |
| Track turns to completion | V1 | All | |
| Track hit ratio | V1 | All | |
| Track what was hit per target (S/D/T) | V1 | All | |
| Visit = up to 3 darts | V1 | All | |
| Standard dartboard scoring (assumed) | V1 | All | |
| Entry type per dart (e.g. target = 1, d1=miss, d2=s1, d3=s2) | V1 | All | |
| Chase the Dragon: trebles 10–20, outer bull, inner bull; first seat to finish wins | V5 | All | Scheduled for V5 (2026-12-24): a fixed path of 13 targets, each taking only its own ring. Also playable alone, as darts to finish |

## Identity

Traditional pub game that also works as training: hit every segment “around” the board in order. Standard dartboard scoring is assumed. Directions and difficulty can be configured.

## Tags

### Standalone

| Axis | Tags |
| --- | --- |
| Skill | ACCURACY (primary) |
| Session role | WARM_UP, RECREATIONAL |
| Format | SOLO, ONE_V_ONE |
| Difficulty | BEGINNER |
| Mechanic | SEQUENTIAL |
| Pressure | NONE |
| Family | STANDARD |

### Routine step

| Axis | Tags |
| --- | --- |
| Skill | ACCURACY (primary) |
| Session role | WARM_UP, CORE |
| Format | SOLO |
| Difficulty | INTERMEDIATE (1 dart), ADVANCED (2 darts), EXPERT (3 darts) |
| Mechanic | SEQUENTIAL |
| Pressure | SETBACK |

## Objective

- **Run:** hit every required target in sequence until the path is complete (typically **1 → 20 → bull**).
- **Session (V1):** complete one full clock. Optional later modes can fail the player for missing a visit’s hit requirement.
- **1v1:** both seats finish their own circuit; fewest darts wins (score-compare, ties possible). <!-- 2026-08-22 -->

## Config & presets

Before play, a **config screen** shows the session presets. In V1 most values are visible but locked; later versions unlock harder modes and path variants.

| Setting      | V1 preset                                             | On config screen (V1) |
| ------------ | ----------------------------------------------------- | --------------------- |
| Players      | 1 seat, or 2 (you + one guest)                        | Editable              |
| Path         | Low → high (1…20, bull)                               | Shown, locked         |
| Segment rule | Any (single, double, or treble of the current number) | Shown, locked         |
| Bull         | Hit once (single or double bull)                      | Shown, locked         |
| Difficulty   | Easy — any hit on the current target advances         | Shown, locked         |

From V2 (single player only for the timed settings), the player picks:

| Setting (V2)  | Preset                                                        | On config screen |
| ------------- | ------------------------------------------------------------- | ---------------- |
| Path          | Low → high (default), high → low, odds first; odds first combines with high → low | Editable |
| Segment rule  | Any (default) or outer single only                            | Editable         |
| Difficulty    | Easy (default), Intermediate, Hard or Pro                     | Editable         |
| Duration      | Untimed (default) or timed: **10** minutes (min **3**, max **30**) | Editable (Single; 1v1 from V5) |
| Nine Lives (V3) | Off (default) or on; on fixes Easy, untimed, three lives | Editable (Single; 1v1 from V4) |
| Game (V5) | Clock (default), Three in a Bed, Chase the Dragon or Car Rally; the last three replace every clock setting above | Editable |
| Path (V5) | Adds clockwise and counter-clockwise from 20; odds first does not combine with them | Editable |
| Segment rule (V5) | Adds doubles only and trebles only | Editable |
| On fail (V5) | Step back (default) or game over; Intermediate, Hard and Pro, untimed only | Editable |
| Bed (V5) | Wedge (default) or strict; Three in a Bed only | Editable |
| Course (V5) | 5 to 20 segments, each 1–20 or bull, one hit or two; Car Rally only | Editable |

As a routine step the duration is the step's allocation and replaces this setting.

## How to play

### Visit

A **visit** is up to **three darts**. After the visit, play continues to the next visit (single-player: just the next throw).

### Progress

Start on **1**. Any dart in the **1** segment (single, double, or treble) counts as a hit and advances to **2**, then **3**, and so on through **20**. After 20, the player must hit the **bull** once (outer or inner). That completes the clock.

Misses do not move the player backward in V1 easy mode; the player simply stays on the current number until it is hit.

### Finishing

The run ends when the bull has been hit once after 1–20 are cleared.

### Bust

N/A — there is no X01-style bust. Harder modes (later) can fail a visit or the whole game instead.

### Ends when

The circuit is complete: 1 through 20 cleared in order, then the bull hit once.
The bull hit ends the visit and the session immediately — the remaining darts of
that visit are not thrown. Nothing else bounds a session: no clock, no visit
budget.

**Single:** the one seat plays until its own circuit is complete.

**1v1:** each seat runs its own circuit, and neither is cut short — the match
ends once both are complete. Fewest darts wins; equal darts is a tie, with no
tiebreak.

**Timed run (V2):** the run ends when the clock reaches 0, and nothing else;
the visit in progress finishes first. Completing the path does not end it — see
Clock restart.
**1v1 (V5):** both seats share one clock. At 0 the round in progress is
finished, so both seats have equal visits.

**Game over (V5):** a seat's run ends on its first failed visit. **1v1:** the
first seat to hit the bull wins at once, else the seat still in wins — the Nine
Lives ending.

**Three in a Bed (V5):** the run ends when 20 is cleared. **1v1:** the round is
finished; one seat clear of 20 wins, and two seats clear play one tiebreak visit
each at the bull.

**Chase the Dragon and Car Rally (V5):** the dart that clears the last target
ends the game. **1v1:** that seat wins; there is no equalising visit.

### Result

Darts thrown to complete the circuit, the hit ratio, and what was hit on each
target (single / double / treble). In 1v1, the winning seat beside both seats'
dart counts, or a tie.

**Single:** a timed run (V2) shows how far the player got — laps completed and
the target stood on when the clock hit 0 — beside darts thrown and the hit
ratio.

**1v1:** a timed run (V5) is won on targets cleared, laps included; equal
targets is a tie. The Three in a Bed tiebreak (V5) is won on darts in one bed;
equal is a tie. Chase the Dragon, Car Rally and game over (V5) cannot tie.

## Later versions

### Variants

- **Directions:** high → low; other configurable paths
- **Clockwise and counter-clockwise (V5):** round the board from 20 — 20, 1, 18
  … 5, or 20, 5, 12 … 1 — then bull. Odds first does not combine with them.
- **Clock path: high → low (V2):** 20 → 1, then bull.
- **Odds first (V2):** 1, 3 … 19, then 2, 4 … 20, then bull. With high → low:
  19, 17 … 1, then 20, 18 … 2, then bull.
- **Outer single only (V2):** on a number, only the outer single (between the
  treble and the double) counts; inner single, double and treble are misses. On
  the bull, either ring counts — the same bull rule as Singles Training's
  Accuracy mode (`singles-training.md`).
- **Step back (V2):** under Intermediate, Hard or Pro, all three darts are thrown
  at the current target and the visit then resolves once: enough hits → advance
  one target; too few → step back one target. On the first target of the path a
  failed visit stays put; the player never drops below it, restart or not. From
  the bull a step back returns to the path's last number. Easy is unchanged —
  it has no failed visit, so it never steps back.
- **Timed run (V2):** the session lasts a set number of minutes (3–30, default
  10); the result is how far the player got, not darts to finish.
- **Clock restart (V2):** in a timed run, hitting the bull with time left starts
  the path again from its first target (1 low → high, 20 high → low, 1 or 19 odds
  first) and counts one lap; the lap-closing dart ends that visit. An untimed
  run still ends on the bull.
- **Segment locks (V5):** doubles-only or trebles-only (same difficulty ladder).
  Only that ring of the current number counts; on the bull, either ring counts,
  as under Outer single only.
- **Difficulty:**
  - **Intermediate:** at least **1** dart of the visit must hit the current target (or the player fails that requirement)
  - **Hard:** at least **2 of 3** darts on the current target
  - **Pro:** all **3** darts on the current target
- **Game over (V5):** under Intermediate, Hard or Pro, a failed visit ends that
  seat's run unfinished instead of stepping back. Untimed only.
- **Car Rally (V5):** a race along a **course** the players agree before play —
  an ordered list of 5 to 20 board segments, free of choice; a segment may repeat
  and the bull takes either ring. A **normal** segment clears on one hit; an **obstacle**, marked before
  play, needs two hits, and a single hit is kept between visits. Any ring of the
  number is a hit; a dart on any other segment is a miss. Darts resolve one at a
  time as in Easy, so one visit can clear several segments; there is no bust and
  no step back. The dart that clears the last segment ends the visit and the
  game.
  **1v1:** the first seat to clear the course wins at once — no tie is
  possible, unlike the shipped clock's fewest-darts-after-both-finish. A seat
  never skips ahead: only the current segment counts.
  **Single:** the result is darts to clear the course.
- **Three in a Bed (V5):** walk 1 → 20 (no bull). To clear a number, all three
  darts of the visit must land in the same **bed** of it; all three are always
  thrown. Fewer than three in the bed fails the visit and the player **stays**
  on that number — no step back (unlike V2's Step back). A dart on another
  number, or a miss, is not in any bed. Bed, picked before play:
  **relaxed wedge** — any ring of the number (the same test as Pro with Any
  segment); **strict** — all three in the same ring (all singles, all doubles or
  all trebles; inner and outer single count as one ring). The source's "Big
  Singles Only" is strict with the existing Outer single only lock (V2; needs
  ANALYTICS + VISUAL_BOARD, `app/src/modules/game/types.ts:391-393`) and is
  deferred. Clearing
  20 ends that seat's circuit.
  **Single:** the session ends when 20 is cleared; the result is darts and
  visits taken.
  **1v1:** the round is played out so both seats have equal visits; seats that
  clear 20 in the same round play one tiebreak visit each at the bull. More darts
  in one bed wins, counted by the picked bed rule; equal is a tie.
- **Chase the Dragon (V5):** a race over thirteen fixed targets — the treble of
  10, 11 … 20 in order, then the outer bull, then the inner bull. Only the
  current target counts: the single or double of the number, or the other bull
  ring, is a miss. A hit advances at once and the visit's remaining darts go at
  the next target, as in Easy, so one visit can clear up to three. No points, no
  bust, no step back. **1v1:** the first seat to hit the inner bull wins on that
  dart and the match ends there, darts unthrown and the other seat's visits
  unequalised; this replaces the fewest-darts finish for this variant only.
  **Single:** the result is darts to finish. The source allows up to eight
  seats, the cap is 2
  (`app/src/services/session-seats.service.ts#SEAT_CAPS`).
- **Nine Lives (V3):** the player starts with three lives. A visit with no
  hit on the current target costs one life; a visit with any hit costs none,
  even when its later darts miss the new target. At zero lives the run ends
  unfinished. Path, odds first and outer single only combine with it;
  difficulty is Easy and the run is untimed. Rules: `nine-lives.md`.
  **Single:** the only seat count in V3.
  **1v1 (V4):** seats alternate visits; the first seat to hit the bull wins
  at once, else the last seat with a life left wins. This replaces the
  fewest-darts finish for this setting only. Rules: `nine-lives.md`.

### Match structure

- Multiplayer races / shared clock sessions
- **Timed run in 1v1** (V5): both seats share one clock; the round in progress is
  finished and more targets cleared wins.

### Other

- **Tracks:** turns to completion; hit ratio; per-target hit type (single / double / treble)

## Glossary

| Term                                 | Version  | Meaning                                                           |
| ------------------------------------ | -------- | ----------------------------------------------------------------- |
| **Clock path**                       | V1       | Ordered list of targets (default 1…20, bull).                     |
| **Any segment**                      | V1       | Single, double, or treble of the current number counts.           |
| **Doubles-only / trebles-only**      | V5       | Only that ring of the current number counts.                      |
| **Easy**                             | V1       | Any dart of the visit that hits the current target advances it.   |
| **Intermediate**                     | V2       | At least 1 dart of the visit must hit the current target.         |
| **Hard**                             | V2       | At least 2 of the visit's 3 darts must hit the current target.    |
| **Pro**                              | V2       | All 3 darts of the visit must hit the current target.             |
| **Clock path: high → low**           | V2       | 20 → 1, then bull.                                                |
| **Odds first**                       | V2       | Odd numbers, then even, then bull; combines with high → low.      |
| **Outer single only**                | V2       | Only the outer single of the number counts; either bull ring on bull. |
| **Step back**                        | V2       | A failed Intermediate/Hard/Pro visit moves back one target, never below the first. |
| **Timed run**                        | V2       | Session bounded by 3–30 minutes; result is how far the player got. |
| **Timed run in 1v1**                 | V5       | A timed run with two seats on one device.                         |
| **Clock restart**                    | V2       | In a timed run, the bull with time left restarts the path; one lap. |
| **Runs as a routine step**           | V2       | Played as a `GAME` exercise step; the routine sets the duration.  |
| **Car Rally**                        | V5       | Race along a player-set course; obstacle segments need two hits; first to clear it wins. |
| **Three in a Bed**                   | V5       | Clear a number only when all 3 darts of the visit share a bed; a failed visit stays put. |
| **Nine Lives**                       | V3       | Three lives; a visit with no hit costs one; out at zero. Single in V3; 1v1 in V4. |
| **Other directions / paths**         | V5       | Clockwise or counter-clockwise round the board from 20, then bull. |
| **Fail / lose the game**             | V5       | A failed Intermediate/Hard/Pro visit ends the seat's run.         |
| **Big Singles Only**                 | Deferred | Strict Three in a Bed on the outer single alone.                  |
| **Chase the Dragon**                 | V5       | Trebles 10–20, outer bull, inner bull in order; first seat to finish wins at once. |

## Capture

- **Capture / input mode:** RECREATIONAL + DETAILED_DARTS — every dart thrown is
  recorded. Also implemented: ANALYTICS + VISUAL_BOARD, the same darts with real
  landing coordinates.
- **One dart's fact:** intended = **nothing stored** — both the target number and
  the ring are null. Any ring of the current number advances the clock, so all
  three are valid intentional outcomes and recording one would fabricate an
  intent the player never held; the intended target is recoverable from the
  circuit position instead. Hit = whatever landed; `score` = the **board** score
  of that dart (S1 = 1, T20 = 60, inner bull = 50, miss = 0).
- **Stage type:** one `EXERCISE_BLOCK` per seat for the whole circuit — stage
  ownership is `PER_SEAT`, so a 1v1 match holds one block per seat, never a
  shared one. No stage opens per target.
- **Derived, never stored:** the current target, turns to completion, the hit
  ratio, and the per-target hit type — all folded from the dart facts against
  the fixed 1…20 + bull path.
- **V2:** the path, segment rule, difficulty and duration come from the
  configuration snapshot; darts stay facts as above. Current target, laps and
  step-backs are folded from the darts against the configured path. Only timer
  expiry cannot be derived from darts — it enters the engine the way Ten Up One
  Down's does (`TuodState.timerExpired`, `app/src/modules/game/types.ts`).
  Outer single only needs ANALYTICS + VISUAL_BOARD: keypad capture records an
  unbanded `SINGLE` and cannot tell an outer single from an inner one.
- **V5:** every new setting, the bed rule and the course come from the
  configuration snapshot. The current target, hits kept on an obstacle, a game
  over, the bed count and the tiebreak are folded from the darts; no new stage,
  turn or dart field exists. The tiebreak visit is the turn after the visit that
  cleared 20.
- **Chase the Dragon and Car Rally (V5):** no intent is stored, as above: the
  current target is folded from the darts against the path. The dart that clears
  the last target ends the session, so only one seat has a complete path and
  that seat is the winner. Stage type unchanged: one `EXERCISE_BLOCK` per seat.

## Open questions

- ~~Exact fail behaviour for Intermediate/Hard/Pro (retry visit vs game over) when those modes ship.~~
  **Resolved (2026-09-23):** step back one target — see Step back. Losing the
  game on a failed visit ships in V5 as a choice beside it.
- ~~Timed run in 1v1: one shared clock or a clock per seat, on a single device?~~
  **Resolved (2026-12-24):** one shared clock; the round in progress is finished.
- ~~Car Rally: does the bull, as a course segment, take either ring as in the
  shipped clock? The source lists "Bull" in its example course with no ring rule.~~
  **Resolved (2026-12-24):** either ring, as in the shipped clock.
- ~~Car Rally: are courses presets or free lists — may a segment repeat, and what
  length bounds apply? The source says only "agree a course", typically 10–20
  segments.~~ **Resolved (2026-12-24):** a free list of 5 to 20 segments; a
  segment may repeat.
- ~~Car Rally: is the round played out after the first seat clears the course? The
  source's same-round sentence reads either way; the winner is the same (the
  earlier finisher), only the darts recorded differ.~~ **Resolved (2026-12-24):**
  no; the clearing dart ends the match.
- ~~Three in a Bed: when the tiebreak round does not separate the seats (none or
  all land three in the bed), what happens next? The source says only "a single
  sudden-death round on a mutually agreed target".~~ **Resolved (2026-12-24):**
  the target is the bull, more darts in one bed wins, and equal is a tie, so the
  match always ends.
- ~~Three in a Bed: do inner and outer single count as one ring under Strict? The
  source's objective speaks of "the single 14 segment", its Strict variation of
  "all singles".~~ **Resolved (2026-12-24):** one ring; keypad capture cannot
  tell them apart.
- ~~Chase the Dragon: the source says only the current target counts, so a dart in
  the inner bull while the outer bull is needed reads as a miss here. Is that
  intended, or does the inner bull also clear the outer?~~ **Resolved
  (2026-12-24):** it is a miss.
- ~~Chase the Dragon: the seat that throws first has an edge in a race and the
  source offers no equalising visit. Accept it, or add one?~~ **Resolved
  (2026-12-24):** accepted, as in Nine Lives.
- ~~Chase the Dragon: "first to finish" needs cross-seat order, but this file's
  stage ownership is `PER_SEAT` and `turns.sequence_number` is unique per stage
  and participant (`database/migrations/0011_ordering_and_uniqueness.sql:28`).
  How is the first finisher derived? Proposed reading: seat order is fixed and
  visits alternate, so the first finisher is the seat that completes in the
  fewest visits, the earlier seat winning on equal visits — the same per-seat
  turn count `activeSeat` already folds.~~ **Resolved (2026-12-24):** the
  finishing dart ends the session, so only the winner has a complete path; the
  proposed reading gives the same seat.
- ~~Chase the Dragon is solo-unplayable as written (it is a race); a solo
  darts-to-complete run is not recorded.~~ **Resolved (2026-12-24):** a solo run
  counts darts to finish.
- Chase the Dragon: the source's sub-variations (trebles 1–20, trebles 15–20,
  doubles) are not recorded here.
