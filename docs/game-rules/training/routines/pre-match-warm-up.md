# Pre-Match Warm-Up

Current version: V1 (shipped 2026-12-24)

## Features

Version and `Applies to` vocabulary: see `../../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Applies to | Reason |
| --- | --- | --- | --- |
| Single player | V1 | Single | |
| Steps run in order: twenties, cricket numbers, double down | V1 | All | |
| Step 1: the twenties, a Warm-Up section with nothing recorded, 10 minutes | V1 | All | |
| Step 2: Cricket Numbers, 5 minutes | V1 | All | |
| Step 3: Double Down, 5 minutes | V1 | All | |
| Training ends when step 3 ends | V1 | All | |
| System routine | V1 | All | |
| Editable step durations | V2+ | All | Wanted, unscheduled: a system routine is not player-owned; a player builds their own from the same exercise templates |

## Identity

- A short warm-up before league play, a tournament or a longer session:
  loosen the arm on the twenties, pick off the cricket numbers, then a few
  common outshots. Source: Shot Darts, "Darts warm up routine", by Scotty
  Burnett (https://www.shotdarts.com/blog/darts-warm-up-routine, read
  2026-12-24).
- System routine.

## Objective

**Single:** one player runs every step; the steps are solo.

- Arrive at a match loose and dialled in, having already hit a double.

## Steps

| # | Exercise type | Configuration | Duration |
| --- | --- | --- | --- |
| 1 | `WARM_UP` — template "Twenties Warm-Up" | one section, the 20 | 10 minutes |
| 2 | `CRICKET_NUMBERS` — template "Cricket Numbers" | none | 5 minutes |
| 3 | `DOUBLE_DOWN` — template "Double Down" | none | 5 minutes |

Seed: `database/seeds/20261224183849_pre_match_warm_up_routine.sql`. The
steps' rules live in `../exercises/warm-up.md`,
`../exercises/cricket-numbers.md` and `../exercises/double-down.md`; the
routine overrides none of them.

Step 1 takes no dart input. The source asks the player to mind extension and
follow-through here rather than where the dart lands, so its darts stay out of
the statistics.

## Total duration

- 10 + 5 + 5 = **20 minutes**. The source calls the whole warm-up about 15
  minutes and gives step 3 "the remaining time"; step 3 gets 5 minutes of its
  own instead.
- Satisfies `0 < duration <= 60 minutes` (§7). As a system routine it has no
  30-minute floor (D305).

## Config & presets

| Setting | Preset | On config screen |
| --- | --- | --- |
| Steps and order | As Steps | Shown, locked |
| Step durations | 10, 5, 5 minutes | Shown, locked |

## Ends when

- The last step ends. Abandoning part-way follows the routine player's shared
  behaviour; this routine adds nothing to it.

## Result

- The training summary, one block per step: step 1 has no numbers, step 2
  shows closed numbers, laps, marks per visit and darts, step 3 checkouts,
  attempts, checkout rate and darts. The routine adds no number of its own.

## Later versions

### Variants

- None named by the source.

### Other

- **Editable step durations** — see Features row.
- The source's optional closer, one visit on the 20 for at least seven marks,
  is a later version of `../exercises/cricket-numbers.md`.

## Glossary

| Term | Version | Meaning |
| --- | --- | --- |
| **Cricket Numbers** | V1 | Step 2: 20 down to 15 and the bull, three marks each |
| **Double Down** | V1 | Step 3: one outshot at a time, kept until checked out in one visit |

## Open questions

- ~~Step 3's duration?~~ **Resolved (2026-12-24):** 5 minutes.
- ~~Step 2: what advances the aim?~~ **Resolved (2026-12-24):** three marks.
- ~~Step 1: recorded Score Training or an unrecorded warm-up?~~ **Resolved
  (2026-12-24):** unrecorded; chosen by the owner.
