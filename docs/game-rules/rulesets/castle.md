# Castle

Current version: V2 (shipped 2026-12-27)
Entry points: standalone
Game type: `CASTLE`
Kernel: ELIMINATION

## Features

Version and `Applies to` vocabulary: see `../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Applies to | Reason |
| --- | --- | --- | --- |
| Multiplayer (2 seats, 1v1) | V1 | 2+ | |
| Three and four seats | Deferred | 2+ | Blocked on: setup seats one guest (`app/src/lib/game/guest-list.ts`) and the play screen draws two seats, as Killer; the session already takes four (`SEAT_CAPS`) |
| More than four seats | Deferred | 2+ | Blocked on: a session seats at most four (`app/src/services/session-seats.service.ts#MAX_SEATS`); the source's listing allows up to 8 and its text up to 20 |
| Config screen (presets shown) | V1 | All | |
| Seat numbers: one per seat, 1–20, no two alike, set at setup | V1 | All | |
| Visit = 3 darts, each free to build or attack | V1 | All | |
| Build: a dart in your own number adds bricks (single 1, double 2, treble 3) | V1 | All | |
| Castle capped at 15 bricks; the excess is ignored | V1 | All | |
| Attack: a dart in another seat's number removes bricks (single 1, double 2, treble 3) | V1 | All | |
| Castle floored at 0 bricks; a seat at 0 stays in | V1 | All | |
| Darts in no seat's number, the bulls and misses do nothing | V1 | All | |
| First seat to 15 bricks wins at once; the rest of its visit is not thrown | V1 | All | |
| Standard dartboard scoring (assumed) | V1 | All | |
| Short Castle | V2 | All | Shipped 2026-12-27 (D0686): the bricks to win are a setting: 10, 15 or 20 |
| Grand Castle | V2 | All | Shipped 2026-12-27 (D0686): the bricks to win are a setting: 10, 15 or 20 |
| Bullseye Finish | V2 | All | Shipped 2026-12-27 (D0686): the finish is a setting, off by default |
| Team Castle | Deferred | 2+ | Blocked on: a session allows one seat per side; teams are rejected (`app/src/services/session-seats.service.ts#Only one seat per side`) |
| Best of N match | V2+ | 2+ | Wanted, unscheduled: match structure above a single game is not needed to play one |
| Number by a weak-hand throw | Deferred | 2+ | Blocked on: the app cannot tell which hand threw, and a throw at a target that belongs to no leg yet is a separate capture problem (`501.md` §Features, multiplayer note); V1 sets numbers on the config screen |

## Identity

- Every seat owns a number and a castle of up to 15 bricks. Your own number
  builds your castle, other seats' numbers tear theirs down, and the first
  castle to reach 15 wins. Source: dolfdarts.com, "Castle"
  (https://dolfdarts.com/games/castle, read 2026-10-12).
- Standard dartboard scoring decides how many bricks a dart is worth: single
  1, double 2, treble 3. Face value plays no part.

## Tags

| Axis | Tags |
| --- | --- |
| Skill | ACCURACY (primary) |
| Session role | RECREATIONAL |
| Format | ONE_V_ONE, MULTIPLAYER, TEAMS |
| Difficulty | BEGINNER |
| Mechanic | ACCUMULATION |
| Pressure | NONE |
| Family | PUB |

## Objective

**2+:** be the first seat with a castle of 15 bricks.

## Config & presets

| Setting | Preset | On config screen |
| --- | --- | --- |
| Players | 2 seats (1v1) | Rules card |
| Seat numbers | Chosen per seat, 1–20, no two alike | Editable |
| Bricks to win | 15 | Editable: 10, 15 or 20 (V2) |
| Finish on the bull | Off | Editable: off or on (V2) |

Seat order is fixed at setup, as 501 (`501.md` §Features); seat 1 throws
first. The source picks numbers by a closest-to-bull throw, a random draw, or
claiming the number a dart hit; V1 sets them on the config screen instead.
`SEAT_CAPS` allows four seats and `SEAT_FLOORS` two
(`app/src/services/session-seats.service.ts`); the V1 screens seat exactly one
guest, as Killer.

## How to play

### Visit

Three darts, always all three unless the game ends first. Each dart is judged
on its own, in the order thrown, and may be spent on building or on attacking:
there is no need to commit the visit to one.

### Building

A dart in your own number adds bricks: single 1, double 2, treble 3. A castle
holds at most 15, so bricks beyond 15 are lost.

### Attacking

A dart in another seat's number removes bricks from that seat's castle by the
same values. Any seat is a target, more than one in a visit. A castle never
drops below 0, so a double on a castle with 1 brick removes 1 brick, and a
dart on a castle with 0 bricks does nothing. A seat with 0 bricks is not out;
it keeps throwing and can rebuild.

### Nothing happens

A dart in a number that no seat owns, in either bull, or off the board, changes
no castle.

### Settings

- **Short Castle** and **Grand Castle** — the target is 10 or 20 bricks. The
  castle's cap moves with it: bricks beyond the target are lost.
- **Bullseye Finish** ("Finish on the bull") — a full castle does not win. The
  seat must then hit either bull while its castle is full, in the same visit or
  a later one. Until then the castle can be knocked down, and the seat must
  rebuild it first. A bull does nothing for a castle that is not full.

### Ends when

A seat's castle reaches 15 bricks. The game ends on that dart; any darts left
in the visit are not thrown. The 15th brick may come from any ring, and only a
seat's own dart can complete its own castle. Nothing else bounds the game.

### Result

The winner, each seat's final bricks, bricks built and bricks removed from
others, and the visits it took.

## Later versions

### Variants

- **Team Castle** — teams share one castle; teammates' darts build it and
  opponents' darts shrink it.
- **Number by a weak-hand throw** — seat numbers are claimed by throwing one
  dart with the non-dominant hand, closest to the bull choosing first.

### Match structure

- **Best of N match** — the source suggests best of 3 or 5 games.
- More than four seats, once a session can hold them.

## Capture

Castle V1 runs on the ELIMINATION kernel
(`app/src/modules/game/castle.engine.module.ts`): it is a shared-board game
where a dart changes another seat, which is that kernel's shape, while
VISIT_POINTS folds each seat on its own. Lives stay fixed (no seat is ever
out); the bricks live in each seat's `ext`, and the kernel's decided winner is
the seat on 15.

- **Capture / input mode:** RECREATIONAL + DETAILED_DARTS and ANALYTICS +
  VISUAL_BOARD. Which number and ring each dart hit decides everything, so
  QUICK_SCORE (visit totals) cannot carry this game.
- **One dart's fact:** intended = **nothing stored** — building or attacking
  any seat is a legitimate aim, chosen per dart. Hit = number and zone where
  it landed. `score` = the dart's **board** score; bricks are never stored.
- **Seat numbers** are setup configuration, copied into the session's
  configuration snapshot with the seat list.
- **Stage type:** one shared `EXERCISE_BLOCK` for the game, stage ownership
  `SHARED`, as Killer: a dart changes another seat's castle. The dart engine
  shell opens it at the first dart and no second one opens; the 15th brick
  completes the game. One `turns` row per visit, one `darts` row per dart.
- **Derived, never stored:** every castle's bricks (a fold of the dart log in
  order, capped at 15 and floored at 0), bricks built and removed per seat,
  the winner.

## Glossary

| Term | Version | Meaning |
| --- | --- | --- |
| **Seat numbers** | V1 | The number each seat owns; it builds that seat's castle and is its target for others |
| **Build** | V1 | A dart in your own number; adds bricks |
| **Attack** | V1 | A dart in another seat's number; removes bricks |
| **Short Castle** | V2 | Target of 10 bricks |
| **Grand Castle** | V2 | Target of 20 bricks |
| **Bullseye Finish** | V2 | After 15 bricks, a bull is needed to win |
| **Team Castle** | Deferred | Teams share one castle |
| **Best of N match** | V2+ | A match of several games |
| **Number by a weak-hand throw** | Deferred | Seat numbers claimed by a non-dominant-hand throw |

## Open questions

- Player count: the source's listing says 2–8, its text 2–20. The session
  caps at four either way; the V1 screens seat two.
- Does a bull count as a number that builds or attacks? The source speaks only
  of assigned numbers 1–20, so a bull never does; with Bullseye Finish (V2) it
  only crowns a full castle.
- A seat at 0 bricks: the source never calls it out. V1 reads it as still
  playing, since a castle "cannot be reduced below zero" and the win is
  reaching 15, not outlasting the rest.
- Seat numbers: V1 shipped them player-chosen on the config screen (the
  proposal above); is one of the source's draw methods wanted later?
