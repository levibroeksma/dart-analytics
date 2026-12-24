# Alex Roy's Finishing Routine

Current version: V1 (shipped 2026-12-24)

## Features

Version and `Applies to` vocabulary: see `../../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Applies to | Reason |
| --- | --- | --- | --- |
| Single player | V1 | Single | |
| Steps run in order: doubles round, outshots 80–100, twenties challenge | V1 | All | |
| Step 1: Doubles round, 10 minutes | V1 | All | |
| Step 2: Outshots 80–100, no bull finish, 15 minutes | V1 | All | |
| Step 3: Twenties challenge, 30 minutes | V1 | All | |
| Beginner timing | Deferred | All | Blocked on: the source's beginner timing for step 2 (30–40 minutes) puts the total at 70–80 minutes, over the 60-minute cap (§7); it needs the multi-block training concept §7 leaves out of scope |
| Training ends when step 3 ends | V1 | All | |

## Identity

- A finishing-first session: a lap of the doubles, a run of outshots, then
  score-and-finish pressure. "Finishing is the way you win games." Source:
  Shot Darts, "Practise game 2", Alex Roy
  (https://www.shotdarts.com/blog/practise-game-2, read 2026-10-06).
- System routine.

## Objective

**Single:** one player runs every step; the steps are solo.

- Hit doubles under setup pressure as reliably as from a clean start.

## Steps

| # | Exercise type | Configuration | Duration |
| --- | --- | --- | --- |
| 1 | `GAME` — Doubles Training V3, timed (`../../rulesets/doubles-training.md`) | Hard, low → high, ending on the bull; a finished run starts again at D1 | 10 minutes |
| 2 | Catch 40 (`../exercises/catch-40.md`) | First outshot 80, last 100, no bull finish (a finish on the bullseye is a bust) | 15 minutes |
| 3 | Frustration (`../exercises/frustration.md`) | Targets D1 → D20 (no bullseye) | 30 minutes |

Step rules live in their files: `../../rulesets/doubles-training.md`,
`../exercises/catch-40.md`, `../exercises/frustration.md`. Step 3 is the
source's "twenties challenge" — 80 or more with two darts at the twenties,
then dart 3 at the double — which is Frustration's rule; the routine
overrides only its target list. Step 2 uses the source's advanced timing
(10–15 minutes).

## Total duration

- 10 + 15 + 30 = **55 minutes**.
- Satisfies `0 < duration <= 60 minutes` (§7). As a system routine it has no
  30-minute floor (D305); it would meet one anyway.

## Config & presets

| Setting | Preset | On config screen |
| --- | --- | --- |
| Steps and order | As Steps | Shown, locked |
| Step durations | 10, 15, 30 minutes | Shown, locked |

## Ends when

- The last step ends. Abandoning part-way follows the routine player's shared
  behaviour; this routine adds nothing to it.

## Result

- The training summary, one card per step: Doubles Training's completed
  runs, best run, target reached, darts and hit rate; Catch 40's points and
  checkouts; Frustration's attempts and targets cleared, out of 20. The routine adds no number of its own.

## Later versions

### Variants

- **Beginner timing** — step 2 at 30–40 minutes. Needs either a shorter
  step 3 or a second training block.

## Glossary

| Term | Version | Meaning |
| --- | --- | --- |
| **Twenties challenge** | V1 | The source's name for step 3: Frustration on D1–D20 |
| **Beginner timing** | Deferred | Step 2 at 30–40 minutes |

## Open questions

- Step 3: the source sets 30 minutes as a limit to clear D1–D20. Does the
  step end early once D20 is cleared, leaving the training short?
  **Resolved (2026-12-24):** yes, as every Frustration run does.
- Step 2: is "cannot finish on the bullseye" a Catch 40 setting worth adding?
  **Resolved (2026-12-24):** yes, an optional setting (`bullFinish: false`).
  The source gives no dart limit, so Catch 40's six darts stay.
- Step 1: is Easy mode close enough to "go around the doubles"?
  **Resolved (2026-12-24):** no, the step plays Hard: a double is left only
  when it is hit. A run finished within the time starts again at D1.
