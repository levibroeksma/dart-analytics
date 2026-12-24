# Score Training V2 — design

This spec is for the builder of ruleset version `SCORE_TRAINING_V2`. It adds five scoring variants and a target score to Score Training. Rules source: `docs/game-rules/rulesets/score-training.md`.

## Intent

Players want more than one way to train scoring. An unchanged setup must play as today: the full board, highest total, no target.

The owner delegated every rules and design choice to the recommended option. Each choice below states its reason.

## Goals and non-goals

- Goal: the six open `V2+` rows of the rules file.
- Goal: sessions stored under `SCORE_TRAINING_V1` resume, replay and play again unchanged.
- Goal: variant sessions do not change existing scoring statistics.
- Non-goal: online play, 3 or 4 seats, a change to the routine step (it stays on V1).
- Anti-goal: a stored game-point value, or a schema change.

## Approaches

| Approach | Trade-off |
| --- | --- |
| **A. One `SCORE_TRAINING_V2` with a `variant` key, on the existing engine spec (chosen)** | One key and one engine. The fold picks the scoring rule from the config. |
| B. One ruleset version per variant | Separate capability rows give each its own input modes, but six keys, seeds and validators describe one game. |
| C. Separate boolean options that combine | Allows Big Bull with Streak, but most pairs have no source rule and every pair needs its own maximum, bot aim and tests. |

## Rules decided

| Question | Choice | Reason |
| --- | --- | --- |
| Do variants combine? | No, one variant per session | No source describes a combination. |
| Duration modes | Rounds and Time for Standard, Big Bull and Multiple Count-Up; Rounds only for the rest | Eagle's Eye, Streak and Up Down are defined by a visit count. |
| Eagle's Eye visits | 8 by default, adjustable 1–100 | 8 is the source's standard. |
| Streak visits | Fixed at 20 | The source fixes it, and results stay comparable. |
| Odd N in Up Down | Refused; the setup rounds up to even | An odd N ends on an extra Plus visit, and the source asks for an even number. |
| Dartless visits in Big Bull, Multiple Count-Up and Eagle's Eye | Refused by engine and server | A bare total has no zones and no dart order, so it cannot be scored. |
| Eagle's Eye with Quick Score | Not offered | A typed bull total is game points. Storing it would break "stored scores are board scores". |
| Ties, all variants | A tie stays a tie | V1's rule. It also makes the question about an overlapping second-best streak moot. |
| Streak with 2 seats | Allowed | Each seat's best window is independent, and the source describes head-to-head play. |
| Up Down solo | Not offered | The source starts at 2 players. |
| DartBot on a Minus visit | Aims at the single 1 | It is the lowest-scoring bed that is still a throw at the board. |
| DartBot in Big Bull and Eagle's Eye | Aims at the bull | It is the bed these variants pay for. |
| Target score: seats | Solo only | Two seats already have a winner. |
| Target score: variants | Every solo variant | It compares the session's result with one number. |
| Does reaching the target end the session? | No | The final score stays comparable with sessions without a target. |
| Pass | Result is equal to or above the target when the session ends | "Reach" includes the number itself. |
| Separate miss track | No; a miss stays a dart that scores 0 | The board already stores a miss as its own zone, so a second record adds nothing. |

A Streak in progress shows the best window so far; with fewer than 5 visits, the window is the visits thrown.

## Config

`ScoreTrainingV2Config`, strict. It has the four V1 keys plus two required keys, so a snapshot always states its rules:

| Key | Values |
| --- | --- |
| `variant` | `STANDARD` (the setup default), `BIG_BULL`, `MULTIPLE_COUNT_UP`, `EAGLES_EYE`, `STREAK`, `UP_DOWN` |
| `target_score` | `null` (the setup default) or a whole number from 1 to 36,000 |

36,000 is 100 visits at 360, the highest score any variant allows. A refinement refuses Time for the Rounds-only variants, a Streak that is not 20 visits, an odd Up Down, and an Up Down with a target.

## Persistence

- Capture: Quick Score or Visual Board for Standard, Streak and Up Down; Visual Board only for the other three.
- Stage type and rows are V1's. `darts.score` and `turns.total_score` hold board scores in every variant.
- Points are derived in the fold: zone for Big Bull and Eagle's Eye, dart `sequence` for Multiple Count-Up, the seat's visit number for Up Down.

## Statistics

`turns.total_score` stays a true board sum, but a visit aimed at the bull or aimed low is not a scoring visit. Existing scoring and dart sections therefore leave out Score Training sessions whose variant is Big Bull, Multiple Count-Up, Eagle's Eye or Up Down. Streak counts, because its visits are normal scoring visits. The filter reads `configuration` from `v_stats_session_facts`, as the Home pin on 501 does. There is no migration. The session history lists every session.

## Setup and play

- New sessions always use `SCORE_TRAINING_V2`.
- Setup adds a VARIANT select with a caption, and for solo a Target score switch with a number field. All controls exist already.
- A board-only variant starts under Analytics with the visual board whatever the player's settings, as Prisoner does. The caption says so.
- Start is blocked for Up Down without an opponent.
- Play shows the derived score, average and previous visit. The 60+ to 180 bands and the darts count keep reading board scores.
- Results name the variant's score and show whether the target was reached.
- Play again resends every option and keeps the version of the session.

D0599 asks for owner-approved frames in the Design System artifact before the plan. That artifact is not reachable from this account. The frames were not made, and the PR says so.

## Testing

- Schema: each accepted and refused value, and the refinement contract.
- Engine: each variant's points, live open visits, undo, replay, refusal of dartless visits, the best window at both ends, signs per seat.
- One log folded under V1 and under default V2 gives the same state. The V1 golden log is unchanged.
- Server: mode pairs per variant, dartless turns, the visit limit.
- Setup, play, results, session progress and statistics filters.

## Risks

- The server seat check sees only the version key and seats. A crafted request can start a solo Up Down or a target with 2 seats. The first ends with a net total, and the second ignores the target. Timed V1 has the same gap.
