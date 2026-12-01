# Exercise Progress Statistics — Design

Date: 2026-12-01. Status: draft for owner approval.

## Intent

The owner wants training to show progression over weeks and months on the
skills a routine trains — scoring, switching, doubles, checkout, bull,
accuracy. The first deliverable is an **all-time personal best per
exercise**. A PB must compare sessions of different lengths fairly, so
every PB is a **per-session rate** (per visit, per attempt, per throw),
never a session total — the same reasoning as Score Training's best
session average (D390). Step minimum durations keep short lucky sessions
from dominating; no extra sample floor is added (owner, 2026-12-01).

## Goals

- One PB per exercise, all time, with the date and session it was set.
- Per-bucket (week/month) numerator and denominator sums so a later spec
  can draw trends without a new data path.
- Pool an exercise's sessions across every routine (not per routine step,
  as the Routines tab does today).
- An extension point for per-settings PBs, added later without changing
  anything already built.

## Non-goals (this spec)

- The page, its layout and the trend charts — the next spec.
- Games that cannot be a routine step today.
- Warm-Up (throws no darts); Control (no shipped exercise).
- Per-settings PBs (option b below) — designed for, not built.

## Anti-goals

- A combined line per category. Rejected by the owner: drills score
  differently (Switching Chain and Target Scoring count the double as a
  miss), so pooled numbers across drills mean nothing.
- A PB that grows with session length (totals, longest chain, highest
  target) presented as the PB. Those are **records**, shown beside it.
- Any persisted statistic (root invariant: statistics live in views or
  folds only).

## Scope: steps and categories

Category = the exercise's primary Skill tag (`docs/game-rules/TAGS.md`).
Four game rulesets are routine-step eligible today (`ROUTINE_GAME_STEPS`):
`SCORE_TRAINING_V1`, `121_V2`, `TUOD_V1`, `AROUND_THE_CLOCK_V2`.

| Category | Step | Kind key |
| --- | --- | --- |
| Scoring | Score Training | `GAME:SCORE_TRAINING_V1` |
| Scoring | 65 or More | `SCORE_THRESHOLD` |
| Scoring | Hit Count | `HIT_COUNT` |
| Switching | Switching Standard | `SWITCHING:STANDARD` |
| Switching | Switching Chain | `SWITCHING:CHAIN` |
| Switching | SwitchBlade | `SWITCHBLADE` |
| Doubles | Double Pattern | `DOUBLE_PATTERN` |
| Doubles | Doubles Lock | `DOUBLES_LOCK` |
| Doubles | Doubles Snakes & Ladders | `DOUBLES_SNAKES_LADDERS` |
| Checkout | Bullseye Checkout | `BULLSEYE_CHECKOUT` |
| Checkout | Catch 40 | `CHECKOUT_SEQUENCE` |
| Checkout | Random Checkout | `RANDOM_CHECKOUT` |
| Checkout | 121 | `GAME:121_V2` |
| Checkout | Ten Up One Down | `GAME:TUOD_V1` |
| Bull | Bull Up | `BULL_UP` |
| Accuracy | Target Scoring | `TARGET_SCORING` |
| Accuracy | Halve-It | `HALVE_IT` |
| Accuracy | Around the Clock (1, 2, 3 darts) | `GAME:AROUND_THE_CLOCK_V2` |

Non-game kinds are the existing `DartExerciseKind` values
(`dartExerciseKindOf`). Game kinds are `GAME:<ruleset version key>`: the
PB pools the ruleset version the step pins, never other versions of that
game (`configSensitive` precedent, `10-Statistics/00-Overview.md` §2).

## Measures

A measure is `numerator ÷ denominator × scale` per session, with a
direction. Units are named in each row. "Visit" = up to 3 darts.

| Kind | PB measure | Numerator / denominator (unit) | Records (not PB) |
| --- | --- | --- | --- |
| Score Training | 3-dart average ↑ | counted points / darts × 3 | — |
| 65 or More | beat rate ↑ | beats / judged visits | — |
| Hit Count | hits per visit ↑ | named-bed hits / darts × 3 | — |
| Switching Standard | treble hit rate ↑ | trebles on the visit's target / darts (a new numerator: the Routines tab's `hits` counts any ring, and stays as is) | — |
| Switching Chain | hits per visit ↑ | hits / darts × 3 | best chain (hits) |
| SwitchBlade | points per visit ↑ | points / darts × 3 | — |
| Double Pattern | doubles hit per visit ↑ | double hits / darts × 3 | — |
| Doubles Lock | doubles hit per visit ↑ | double hits / darts × 3 | — |
| Doubles Snakes & Ladders | doubles hit per visit ↑ | hits / darts × 3 | fewest rounds to finish (rounds, finished runs only) |
| Bullseye Checkout | checkout rate ↑ | checkouts / judged attempts (1 visit each) | — |
| Catch 40 | points per attempt ↑ | points (0–3) / attempts (≤ 2 visits each) | most checkouts in a session |
| Random Checkout | checkout rate ↑ | checkouts / judged attempts (1 visit each) | highest checkout (score) |
| 121 | mean target held ↑ | sum of targets / attempts (≤ 3 visits each), from the first failed attempt on | highest target reached |
| Ten Up One Down | mean target held ↑ | sum of targets / attempts (1 visit each), from the first failed attempt on | highest target reached |
| Bull Up | bullseyes per throw ↑ | bullseyes / throws (1 dart each) | bull rate (either ring) / throws |
| Target Scoring | hits per visit ↑ | hits / darts × 3 | best chain (hits) |
| Halve-It | target hits per visit ↑ | hits / darts × 3 | highest total (points); halvings / visits |
| Around the Clock | darts on target per visit ↑ | hits / darts × 3, grouped by `segment_rule` (see below) | — (laps per visit is a later per-difficulty measure) |

**Around the Clock grouping (builder check, my call).** The three step
templates differ only in `difficulty` (INTERMEDIATE, HARD, PRO), all with
`segment_rule: OUTER_SINGLE`. Difficulty is pooled, as agreed. Standalone
sessions may use `segment_rule: ANY`, where any ring counts as a hit — a
different hit definition — so this measure's `settingsGroup` is the
`segment_rule`: one PB for OUTER_SINGLE, one for ANY. It is the only V1
measure with a non-null `settingsGroup`.

**Mean target held (ladders).** Both ladders self-balance (TUOD +10/−1
settles near one finish in eleven), so finish rate barely moves with
skill; ladder height does. Attempts before the first failed attempt are
the climb from the start score and are excluded. A session with no failed
attempt counts every attempt. A session whose measure has a zero
denominator supplies no PB candidate.

## Approaches

- **A. One server section folded by the engines — chosen (owner,
  2026-12-01).** Replays each session through its own engine, as
  `step-result` does; one registry defines every measure.
- B. SQL views per measure — rejected: chains, halving and the ladder
  cut-off would be a second copy of engine rules in SQL, against "engines
  produce facts" and the compute-site rule (`10-Statistics/00-Overview.md`
  §4).
- Persisting a per-session summary — ruled out by the root invariant.
- Client-side fold — ruled out: every dart ever thrown would download.

## Design

### Registry: `EXERCISE_MEASURES`

One `Record<ExerciseProgressKind, ExerciseMeasureSpec[]>`, beside
`STEP_METRIC_SPECS`. A spec holds: `measureKey`, `numerator`,
`denominator`, `scale` (1 or 3), `direction`, its records (field, merge
`max`/`min`, unit), and `settingsGroup: ((configuration) => string) |
null`. Every V1 spec has `settingsGroup: null` (pooled) except Around the
Clock's (`segment_rule`). Adding option
(b) — Switching Standard points per visit per scoring table — is one new
spec whose `settingsGroup` hashes the `scoring` object; nothing else
changes. A PB's identity is `(kind, measureKey, settingsGroupKey)`.

Non-game measures read the same engine state `stepMetrics` reads
(`step-metrics.module.ts`); where a measure shares a name with a
Routines-tab metric it uses the same field, so the two cannot disagree.
Switching Standard's treble hit rate is a distinct measure, named so. Game measures read the game
engine's replayed state; Score Training may instead use the rule-free
`counted_score`/`dart_count` it already exposes.

### Section: `exercise-progress`

- Site `server`, bucketable, `includesAbandoned: false`, owner-scoped.
- Scope: `kind` (required). Sessions with status COMPLETED only (both
  views also hold ABANDONED). Non-game kinds: every session in
  `v_stats_routine_step_facts` whose `exercise_ruleset_version_key` maps to
  the kind, across all routines and step keys. Game kinds: every session of
  the pinned ruleset version in `v_stats_session_facts`, both play contexts
  (§8).
- No new view or migration is expected: both views already carry the
  needed keys (0043, 0045). Fold rows come from `v_game_replay`, as for
  `step-result`.
- Per session: rebuild facts (`sessionFactsOf`), build the engine, read
  each measure's numerator and denominator and each record. Skipped
  sessions (no engine, engine throws, missing field) count in
  `skippedSessions`, never guessed — the `step-result` rule.
- Per bucket, per measure: `numerator` and `denominator` sums (for
  trends), `sessions`, and `best` = `{ value, sessionId, completedAt }` of
  the best session by the measure's direction; each record as `{ value,
  sessionId, completedAt }`.
- Bounded by `MAX_FOLD_DARTS` over the scope's dart count and fetched in
  client chunk windows (§4); chunks merge exactly: sums add, `best` and
  records pick by direction with `null` as identity.
- **PB** = the best `best` across an all-time, un-bucketed-by-month read,
  merged on the client from cached month chunks. Closed months are cached
  forever (§7), so each session folds once.
- **Cache scope (builder check, my call):** a new scope form
  `exercise:<kind>`, since the existing `game:`/`routine:` scopes cannot
  see each other's sessions. Its `dataVersion` is derived from the
  player's COMPLETED sessions of that kind (count and latest
  `completed_at`), so a new session in any routine or standalone context
  stales the open month. Adding a scope form is a cache-contract change:
  bump `STATS_SCHEMA_VERSION` if the stored key shape changes.

### API

The generic section route (`10-Statistics/00-Overview.md` §6) with
`sectionId = exercise-progress` and `kind`. A `kind` outside the registry
is `VALIDATION_FAILED`. Contract added to `06-API/04-Endpoint-Contracts.md`.

### Persistence check (root invariant)

Read side only. Input modes are the existing capture pairs
(`ANALYTICS` + `VISUAL_BOARD` for exercises; the games' own modes).
Stages, `turns` and `darts` are as stored today; nothing is written.

## Left to the builder

- Module and file names, the exact response type, the section version.
- Whether Score Training's measure folds the engine or reads
  `counted_score`/`dart_count` directly.
- Which engine state field supplies each numerator (add a field to an
  engine's state only with its own test, never a guess).
- Docs: `01-Section-Catalog.md` new section row and measure table,
  `00-Overview.md` §12 rollout entry, endpoint contract, decision record.
