# Knockout

Current version: V1 (shipped 2026-12-13)
Game type: `KNOCKOUT`
Entry points: standalone
Kernel: VISIT_POINTS

## Features

Version and `Applies to` vocabulary: see `../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Applies to | Reason |
| --- | --- | --- | --- |
| Multiplayer (3–4 seats) | V1 | 2+ | |
| More than four seats | Deferred | 2+ | Blocked on: a session seats at most four (`app/src/services/session-seats.service.ts#MAX_SEATS`); the source calls 4–8 best |
| Config screen (presets shown) | V1 | All | |
| Visit = 3 darts, scored as the board total | V1 | All | |
| Opening visit: sets the first target, no strike | V1 | All | |
| Weak-hand opener | V2+ | All | Wanted, unscheduled: the app cannot tell which hand threw, so it can only be an on-screen instruction; V1 plays the source's No Weak-Hand Opener variant |
| Survive: total at or above the target; it becomes the new target | V1 | All | |
| Strike: total below the target; target unchanged | V1 | All | |
| Out at three strikes | V1 | All | |
| Last seat standing wins | V1 | All | |
| Sudden Death Knockout | V2+ | 2+ | Wanted, unscheduled: a second elimination rule — lowest score each round is out — V1 does not need |
| Progressive Knockout | V2+ | 2+ | Wanted, unscheduled: a target that rises a fixed step per round; its starting target is an open question |
| Legs | V2+ | 2+ | Wanted, unscheduled: two rule switches V1 does not need — the target is the visit just before, even a failed one, and a tie costs a strike |
| Under the Hat (beat the target strictly; five lives; every visit sets the target) | V2+ | 2+ | Wanted, unscheduled: a second survive/target rule set — V1 plays one, and this one changes the tie, the life count and when the target moves |
| Standard dartboard scoring (assumed) | V1 | All | |

## Identity

- Beat the last score or take a strike: each visit must match or beat the
  score the previous survivor set; three strikes and you are out. Source:
  dolfdarts.com, "Knockout" (https://dolfdarts.com/games/knockout, read
  2026-10-07).
- Standard dartboard scoring: a visit is the sum of its three darts' board
  scores.

## Tags

| Axis | Tags |
| --- | --- |
| Skill | SCORING (primary) |
| Session role | RECREATIONAL |
| Format | MULTIPLAYER |
| Difficulty | INTERMEDIATE |
| Mechanic | ELIMINATION |
| Pressure | PENALTY |
| Family | PUB |

## Objective

**2+:** be the last seat with fewer than three strikes. "Knockout requires a
minimum of 3 players"; a session seats at most four.

## Config & presets

| Setting | Preset | On config screen |
| --- | --- | --- |
| Players | 3 seats (min 3, max 4) | Editable |
| Strikes to go out | 3 | Shown, locked |
| Opener | Seat 1, normal throw | Shown, locked |
| Rule set | Knockout; Under the Hat (V2+) | Editable (V2+) |

Seat order is fixed at setup, as 501 (`501.md` §Features); seat 1 opens.

## How to play

### Visit

Three darts; the visit's total is the sum of their board scores.

### Opening visit

The first seat's first visit sets the opening **target**. It cannot take a
strike. The source has the opener throw with the non-dominant hand; V1 plays
its No Weak-Hand Opener variant — "the first player simply throws normally".

### Each later visit

- **Survive:** total equal to or above the target. "Their total now becomes
  the new target."
- **Strike:** total below the target. "The target remains unchanged (it stays
  at the score set by the last player who successfully met or beat it)."
- **Out** at three strikes: the seat takes no more turns. Its last visit was
  below the target, so going out never moves the target.
- Play passes to the next seat still in.

### Ends when

One seat is left; it wins. Nothing else bounds the game.

### Result

Winner, the order seats went out, each seat's strikes and visit average.

## Later versions

### Variants

- **Weak-hand opener** — the source's default: the opening visit is thrown
  with the non-dominant hand.
- **Sudden Death Knockout** — no strikes; "the player with the lowest score in
  each complete round is immediately eliminated."
- **Progressive Knockout** — the target rises a fixed step each round ("for
  example, … 10 points per round regardless of what players actually score");
  a visit below it takes a strike.
- **Legs** — strikes are called legs; three, and you are out. The target is
  always the visit just before, "not the highest score of the round", and a
  failed visit still becomes the next target. A visit must strictly beat it: a
  tie costs a leg. Two rule switches from V1 (target source, tie rule); the
  source's Match-or-Beat variant puts V1's tie rule back.
- **Under the Hat** — Knockout with three changes. A visit must beat the
  target strictly: equal to it is a miss. A miss costs one of five lives
  instead of one of three strikes. And every visit, hit or miss, sets the
  next target — a miss does not leave it unchanged. The opening visit still
  sets the first target with nothing to beat. A seat is out at zero lives. Its
  last visit still sets the target, as the source says every visit does (see
  Open questions). Source: dolfdarts.com, "Under the Hat"
  (https://dolfdarts.com/games/under-the-hat, read 2026-10-12), a DARTSLIVE
  board game; only its manual-scoring rules are taken, with lives kept on
  the scoreboard as the source itself suggests for steel tip. The source's
  doubles format (teams) waits on teams: a session allows one seat per side
  (`app/src/services/session-seats.service.ts#Only one seat per side`).

**2+:** the source seats two to four players, so a two-seat game is allowed
here, unlike Knockout V1's three (see Open questions); a session seats at most
four (`app/src/services/session-seats.service.ts#MAX_SEATS`).

### Match structure

- More than four seats, once a session can hold them.

## Capture

The capture shape V1 ships with.

- **Capture / input mode:** RECREATIONAL + QUICK_SCORE (visit totals) or
  VISUAL_BOARD (one dart row each) — the pair Score Training offers
  (`score-training.md` §Capture). Only the visit total decides anything.
- **One dart's fact:** QUICK_SCORE: none; the unit of capture is the visit.
  VISUAL_BOARD: intended = **nothing stored** (free aim); hit = where it
  landed; `score` = the dart's **board** score.
- **Stage type:** one shared stage for the game — each visit is judged
  against a target another seat set, as 501's `SHARED` leg
  (`app/src/modules/game/five-oh-one.engine.module.ts:428`).
- **Derived, never stored:** the current target, strikes per seat, who is
  out, the winner.

## Glossary

| Term | Version | Meaning |
| --- | --- | --- |
| **Opening visit** | V1 | The first visit; its total is the first target |
| **Survive** | V1 | Match or beat the target; your total becomes the target |
| **Strike** | V1 | A visit below the target |
| **Out** | V1 | Three strikes; no more turns |
| **Weak-hand opener** | V2+ | Opening visit thrown with the non-dominant hand |
| **Sudden Death Knockout** | V2+ | Lowest score each round is out |
| **Progressive Knockout** | V2+ | Target rises a fixed step per round |
| **Legs** | V2+ | Target is the visit just before, failed or not; a tie costs a leg |
| **Under the Hat** | V2+ | Knockout where a visit must beat the target strictly, a miss costs one of five lives, and every visit sets the next target |

## Open questions

- ~~Does the opener also throw a normal visit in round 1?~~ Resolved for V1
  (2026-12-13): no — the opening visit is seat 1's turn, and seat 2 throws
  against it.
- Progressive Knockout: what is the starting target?
- ~~Two seats: the source says minimum three. Allow a 1v1 game anyway?~~
  Resolved (owner, 2026-12-13): no — V1 keeps the source's minimum of three,
  with a setup that seats up to three guests.
- Legs: the source says the first thrower each round "has no target to beat",
  yet also that every turn is judged against "the immediately preceding
  player's" total. When a round opens, does the first thrower face the last
  thrower of the round before, or throw free?
- Under the Hat: when a seat's fifth miss puts it out, does that last visit
  set the target? The source says every visit does and lists elimination
  separately; Knockout V1 says going out never moves the target. Read here as:
  it sets the target.
