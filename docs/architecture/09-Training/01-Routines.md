<!--
status: canonical
scope: architecture/training-routines
read-when: training routines, exercises, exercise engines, configurable/adaptive training
updated: 2026-10-13
-->

# Training, Exercise and Exercise Engine Architecture

> Scope: Training routines, exercises, exercise engines, configurable training, adaptive training
> Applies to: Domain model, frontend runtime architecture, configuration model, future analytics/coaching
> Relationship: Extends the existing GameEngine, ruleset, configuration snapshot and runtime-session architecture

---

## 1. Purpose

This document defines the architectural model for introducing structured training routines and exercises into Dart Analytics.

The design must support:

* predefined training routines supplied by the application;
* reusable exercise types;
* configurable exercise instances within routines;
* existing game engines being used as exercises;
* exercises that do not require a game engine;
* stateful `ExerciseEngine` implementations;
* detailed analytics-mode dart input;
* future user-created routines;
* future adaptive routines based on player weaknesses;
* future algorithmic or AI-assisted coaching;
* immutable historical training data;
* continued expansion without redesigning existing game engines.

The design extends the existing architecture rather than introducing a separate architectural paradigm.

The core principle is:

> **Definitions describe, configuration specializes, orchestration composes, engines execute, facts measure, analytics interprets, and coaching influences future configuration.**

---

# 2. Architectural Context

The existing application already distinguishes between:

* definitions/templates;
* configuration;
* runtime sessions;
* stateful game engines;
* rulesets;
* immutable historical facts;
* derived analytics.

The training architecture follows the same philosophy.

The existing `GameEngine` remains responsible for game-specific execution and state. An `ExerciseEngine` is introduced as a parallel first-class execution abstraction for training-specific behaviour.

An exercise may optionally use a `GameEngine`, but an exercise is not intrinsically a game.

The dependency direction is:

```text
Training
    ↓
ExerciseEngine
    ↓
optional GameEngine
```

A `GameEngine` must remain independent of the exercise system.

---

# 3. Domain Terminology

## 3.1 Routine

A **Routine** is a reusable definition of a complete training.

A routine:

* contains an ordered set of exercises;
* defines the intended structure of a training;
* contains exercise configurations;
* determines the duration of each exercise;
* has a total duration derived from its exercises.

A routine is not itself the runtime execution.

Examples:

```text
45 Minute Accuracy
    Warm-up       10m
    Switching     10m
    Double Work   10m
    501           15m
```

---

## 3.2 Training

A **Training** is the runtime execution of a routine.

It is responsible for orchestration at the highest training level.

Training owns:

* the active exercise;
* exercise ordering;
* exercise transitions;
* training lifecycle;
* overall elapsed time;
* progression through the routine;
* creation/activation of exercise runtime instances.

Training does not implement exercise-specific rules.

Conceptually:

```text
Routine Definition
        ↓
     Training
        ↓
Exercise Session 1
Exercise Session 2
Exercise Session 3
...
```

The distinction is therefore:

```text
Routine  = what should happen
Training = what actually happened
```

---

## 3.3 Exercise

An **Exercise** is a focused subsection of a training.

An exercise has a specific training objective and is executed for a fixed duration.

An exercise is not necessarily a game.

Examples include:

* warm-up;
* switching between trebles;
* double patterns;
* accuracy exercises;
* checkout exercises;
* game-based exercises;
* future specialised training exercises.

Every exercise is time-bound when used in a training.

---

## 3.4 Exercise Type

An **Exercise Type** identifies the kind of exercise being used.

Examples:

```text
WARM_UP
SWITCHING
DOUBLE_PATTERN
TARGET_SCORING
SCORE_THRESHOLD
BULLSEYE_CHECKOUT
BULL_UP
CHECKOUT_SEQUENCE
RANDOM_CHECKOUT
GAME
CHECKOUT
ACCURACY
```

The exercise type determines which `ExerciseEngine` and ruleset are responsible for execution.

The type does not determine every contextual property of an exercise occurrence.

For example, `SWITCHING` can be configured differently in different routines.

A type may also ship **more than one ruleset version**, each a distinct playable
config with its own engine, validator, adapter and panel. `SWITCHING` does:
`SWITCHING_V1` is its Standard config and `SWITCHING_CHAIN_V1` its Chain config
(§17). The mode rides on the ruleset version key and never on the step
configuration, which is what keeps Standard's stored configuration — and
therefore its `step_key` fingerprint and its statistics trend — unchanged by a
second config arriving beside it. Everything that used to resolve a behaviour
from the bare exercise type now resolves it from the type and the ruleset
version together: the step adapter (`stepAdapterKey`) and the statistics kind
(`DartExerciseKind`, `10-Statistics/01-Section-Catalog.md` §3.1) (2026-10-20).

---

## 3.5 Exercise Configuration

An **Exercise Configuration** describes how an exercise type is used in a particular routine.

Configuration may contain:

* duration;
* targets;
* target sequences;
* patterns;
* game selection;
* game configuration;
* exercise-specific parameters;
* future exercise-specific options.

Example:

```text
Exercise Type:
    SWITCHING

Configuration:
    duration: 10 minutes
    targets:
        T20
        T19
        T18
```

The same exercise type can therefore be used differently:

```text
Routine A
    SWITCHING
    duration: 10m
    targets: T20 → T19 → T18

Routine B
    SWITCHING
    duration: 15m
    targets: T19 → T18 → T17
```

The exercise type and engine are reusable; the configuration is contextual.

---

# 4. Routine Composition

A routine is an ordered composition of configured exercises.

```text
Routine
    │
    ├── Routine Exercise
    │      ├── Exercise Type
    │      ├── Configuration
    │      └── Duration
    │
    ├── Routine Exercise
    │      ├── Exercise Type
    │      ├── Configuration
    │      └── Duration
    │
    └── Routine Exercise
           ├── Exercise Type
           ├── Configuration
           └── Duration
```

The routine does not contain exercise implementation logic.

It only composes exercises.

This allows the routine system to remain unaware of whether an exercise is:

* game-backed;
* target-based;
* sequence-based;
* time-driven;
* or implemented through another future execution model.

---

# 5. Exercise Duration

Every exercise used in a routine has a duration.

Duration is part of the routine-specific exercise configuration rather than necessarily being an immutable property of the reusable exercise type.

An exercise type may provide:

* a default duration;
* minimum duration;
* maximum duration;
* recommended duration;

but the actual routine exercise configuration determines the duration for that routine.

Example:

```text
Exercise Type:
    DOUBLE_PATTERN

Routine A:
    duration = 5 minutes

Routine B:
    duration = 10 minutes

Routine C:
    duration = 15 minutes
```

This allows exercises to remain reusable without forcing every routine to allocate the same amount of time.

---

# 6. Routine Duration

Routine duration is derived from its exercise durations.

```text
Routine Duration
    = sum(all exercise durations)
```

The routine should not maintain an independently editable duration that can conflict with its exercises.

For example, this is invalid:

```text
Routine duration = 45m

Exercises:
10m + 10m + 10m + 20m = 50m
```

The effective routine duration is always determined by its composition.

---

# 7. Maximum Routine Duration

A routine represents one focused training block.

The initial architecture establishes:

> **A routine may not exceed 60 minutes of active training time.**

This is an intentional product and architectural constraint intended to preserve focus and training quality.

A routine therefore satisfies:

```text
0 < routine.duration <= 60 minutes
```

The first version should not silently extend routines beyond this limit through automatic breaks.

If longer training experiences become necessary in the future, they should be modelled explicitly as multiple training blocks separated by a break rather than making a routine itself exceed its maximum.

This leaves room for a future higher-level concept such as:

```text
Training Plan
    │
    ├── Training Block
    │      ≤ 60m
    │
    ├── Break
    │      10–15m
    │
    └── Training Block
           ≤ 60m
```

Such a concept is intentionally outside the current scope.

### User-Created Routine Floor (shipped, migration `0038`)

A player-authored routine additionally satisfies a floor:

```text
30 minutes <= user routine.duration <= 60 minutes
```

The floor applies only when `routine_templates.is_system_template = FALSE`. It
does not apply to system routines — the design case was the seeded 5-minute
standalone "Warm-Up" routine, since removed by seed `0031` (D363); the Warm-Up
exercise template remains a step inside Balanced Training. Scoping the floor to
user-authored routines keeps system routines free of it without a special case. See D305 and
`docs/superpowers/specs/2026-09-17-configurable-training-routines-roadmap-design.md`
§3.2-3.3 for the design; the enforcement mechanism — deferred constraint
triggers on both `routine_steps` and `routine_templates` — is
`database/migrations/0038_custom_routines.sql` (D336). The routine builder
(`app/src/lib/training/routines/routine-builder.data.ts`,
`app/src/modules/training/routines/routine-duration.module.ts`) and
`routine.service.ts` pre-check the same floor client- and server-side before
the trigger gets the final word at commit; migration `0038` is committed but
applied to no database (D336), so today only the pre-checks run in practice.
<!-- 2026-09-19 -->

### Schedule vs. Training Plan (shipped, migration `0041`)

A weekly **schedule** (`training_schedules`/`training_schedule_days`,
migration `0041`) is not the multi-block "Training Plan" this section
reserves above — it assigns one existing, unmodified ≤60-minute routine (or
rest) to each ISO weekday. A schedule composes across a week; it never
extends a single training block past its 60-minute ceiling, and a scheduled
day is still exactly one routine. See `05-Database/06-Spec/02-Template-Layer.md`
and D342. <!-- 2026-09-20 -->

---

# 8. Training Orchestration

Training owns the highest level of runtime progression.

Its responsibilities include:

```text
Training
    │
    ├── current exercise
    ├── completed exercises
    ├── upcoming exercises
    ├── overall elapsed time
    ├── exercise transitions
    └── lifecycle
```

Training does not know how an individual exercise evaluates darts.

For example:

```text
Training
    "Exercise 2 is active."
```

The active `ExerciseEngine` determines what happens inside Exercise 2.

This creates a strict separation:

```text
Training
    = orchestration

ExerciseEngine
    = exercise execution
```

---

# 9. ExerciseEngine

`ExerciseEngine` is a first-class stateful domain engine.

It is conceptually parallel to the existing `GameEngine`.

An `ExerciseEngine` owns:

* exercise state;
* exercise ruleset;
* resolved exercise configuration;
* progress;
* exercise-specific transitions;
* evaluation of relevant input;
* completion state;
* exercise facts/events.

The engine must be deterministic with respect to its inputs, configuration and ruleset.

Conceptually:

```text
ExerciseEngine
    │
    ├── Ruleset
    ├── Configuration
    ├── State
    ├── Input
    └── Facts
```

This follows the same architectural philosophy as `GameEngine`.

---

# 10. ExerciseEngine vs GameEngine

`GameEngine` and `ExerciseEngine` have different responsibilities.

## GameEngine

Answers:

> How does this game behave?

Examples:

* 501;
* TUOD;
* singles training;
* score training.

It owns game-specific state transitions and rules.

## ExerciseEngine

Answers:

> How does this training exercise behave?

Examples:

* switching;
* double patterns;
* warm-up;
* accuracy exercises.

It owns exercise-specific state transitions and evaluation.

A game may be used by an exercise, but the game engine does not know that it is being used by an exercise.

The relationship is:

```text
ExerciseEngine
      │
      │ optional dependency
      ▼
GameEngine
```

Never:

```text
GameEngine
      │
      ▼
ExerciseEngine
```

This preserves the independence and reusability of existing game engines.

---

# 11. Game-Based Exercises

A game can be used as an exercise.

For example:

```text
Exercise Type:
    GAME

Configuration:
    game:
        type: 501
        ...
    duration:
        15 minutes
```

The conceptual execution path becomes:

```text
Training
    ↓
ExerciseEngine
    ↓
GameEngine
    ↓
Game Ruleset
```

The exercise remains responsible for the exercise lifecycle and duration, while the game engine remains responsible for game mechanics.

**Delegation boundary (implemented, migration `0040`; 2026-09-20):** a GAME step's own duration *is* the game's native timed-mode clock — not a separate step timer running alongside it — so the step's `ExerciseEngine` layer never wraps or races the `GameEngine`'s own expiry; the game ends the way its standalone timer would, and that end is the step's end. The server resolves this per step from a small eligibility table (`ROUTINE_GAME_STEPS`, `app/src/services/routines/game-step.ts`, collected from the files in `games/` beside it), keyed by the game ruleset version the step's template pins (`exercise_templates.game_ruleset_version_id`, §7's Template Layer chapter); the client mirrors it with its own adapter table (`STEP_ADAPTERS`, `app/src/lib/training/routines/adapters/step-adapter.registry.ts`, `07-Frontend/04-Modules-And-OOP.md`). The client may never import server code, so the two halves are never a shared import; `game-step.registry.test.ts` keeps them and the play page's panels equal.

**One file per game (2026-12-24, D0661):** a routine game is three new files and one test, and edits no shared list: `app/src/lib/training/routines/games/<game>.game-step.ts` (labels, play factory, summary rows), `app/src/services/routines/games/<game>.game-step.ts` (minute bounds), `app/src/components/layout/training/routines/games/<Game>Step.astro` (its panel, for panel key `GAME:<ruleset version>`) and `app/tests/lib/training/routines/games/<game>.game-step.test.ts`. `import.meta.glob` collects each folder.

A game is routine-eligible only when all of the following hold at once:

- it has a native timed mode, so a step's minutes translate into that mode's own duration keys rather than a bolt-on clock;
- its ruleset version declares both `ANALYTICS` and `VISUAL_BOARD` in `RULESET_CAPABILITIES` (§13);
- the ruleset version has its file in each of the three `games/` folders.

The eligible games are the files in those folders; no document lists them. `501_V3` is eligible with a time limit only (Speed 501): the step writes its minutes as the limit. `121_V1` (TARGET-only, no timed mode) is not eligible. A template pins exactly one eligible ruleset version; the pin is copied onto the session's configuration snapshot at Training start, the same as every other template value (§18) — it is never resolved independently on the session.

---

# 12. Non-Game Exercises

An exercise does not require a game engine.

For example:

```text
Warm-up
    ↓
ExerciseEngine
    ↓
Warm-up Ruleset
```

No scoring or game state is required.

This is intentional.

The architecture must not force all training activities into a game abstraction merely because darts are involved.

---

# 13. Analytics-Mode Input

Exercise engines operate in analytics mode whenever an exercise requires dart input.

A dart observation may include:

```text
Dart Observation
    ├── target / segment
    ├── coordinates
    ├── multiplier
    ├── sequence information
    ├── timestamp
    └── other measured properties
```

The `ExerciseEngine` interprets these observations according to its ruleset.

The engine does not need to assume that every exercise produces a conventional score.

---

# 14. Exercise Evaluation

An exercise defines how observed player actions contribute to exercise progress.

For example, a switching exercise may define:

```text
Target:
    T20

Observed:
    T20 → 2 points
    S20 → 1 point
    D20 → 0 points
    outside → 0 points
```

The same dart observation can therefore have different meanings in different domains.

For example:

```text
T20 in 501
    = 60 game points

T20 in Switching
    = 2 exercise points
```

The `GameEngine` must not be responsible for exercise-specific scoring.

The `ExerciseEngine` evaluates the observation according to its own ruleset.

---

# 15. Exercise Facts

Exercise engines should produce facts rather than assuming that every exercise produces a score.

Possible facts include:

```text
ExerciseStarted
ExerciseCompleted
TargetChanged
TargetHit
TargetMissed
SequenceAdvanced
SequenceCompleted
PhaseChanged
EvaluationRecorded
```

The exact fact model is exercise-specific and should be defined by the relevant ruleset.

Facts should contain sufficient information for later analytics without embedding coaching decisions.

---

# 16. Warm-Up Exercise

The warm-up is a deliberate example of a non-analytical exercise.

A warm-up may consist of five timed sections:

```text
1. Upper:
   5 / 20 / 1

2. Lower:
   19 / 3 / 17

3. Right:
   13 / 6 / 10

4. Left:
   8 / 11 / 14

5. Bull:
   single / double
```

The purpose is to loosen the wrist and arm and prepare the player.

It does not require dart input.

The engine primarily tracks:

```text
current phase
phase duration
elapsed time
completion
```

At section transitions, the engine may emit an event such as:

```text
ExerciseSectionChanged
```

The frontend can respond by playing the configured ping sound.

**Implemented** (`WARM_UP_V1`, `app/src/modules/training/exercises/warm-up.engine.module.ts`): each phase's configuration carries a `weight`, not a fixed `durationSeconds` — the engine splits the routine step's own total duration proportionally to weight at construction time, so the same template serves both this routine (5 phases, 5 minutes) and Balanced Training's Warm-Up step (same 5 phases, 10 minutes) without a second template. Its step session still carries no capture pair (D277) and records no dart, but its `EXERCISE_SECTION` stages — one per phase entered — upload through the same `POST /api/sessions/:id/events/batch` route as any dart-carrying step: `appendBatch` admits a turn-less batch unconditionally, since a batch with no turn has no dart to validate and needs no capture pair (D281, 2026-09-15).

**Ready gate** (2026-10-13, D454): a routine shows one "Are you ready?" gate — a card listing every step with its duration — once per page load, before its first step, on a fresh start and on a resume alike. The slide that confirms it (`confirmRoutineReady()`) is the gesture that unlocks audio for every later cue; Warm-Up no longer has a gate of its own and its timer starts with its step (replaces the per-step gate of D270).

**Warm-Up Advanced** (seed `0026`, D359, 2026-09-23): a second `WARM_UP` system template on the same `WARM_UP_V1` ruleset, sections narrowed to one number each — 20, 3, 6, 11 — then the bull, so the highlight outlines a single slice. Offered by the routine builder via `v_exercise_template_catalog`; no routine seeded. Rules: `docs/game-rules/training/exercises/warm-up.md`.

**Twenties Warm-Up** (2026-12-24): a third `WARM_UP` system template on `WARM_UP_V1`, one section on the 20. It is step 1 of the **Pre-Match Warm-Up** system routine (20 minutes: Twenties Warm-Up 10, Cricket Numbers 5, Double Down 5), seeded together in `database/seeds/20261224183849_pre_match_warm_up_routine.sql`. Rules: `docs/game-rules/training/routines/pre-match-warm-up.md` (D0656).

The warm-up should not invent artificial performance metrics simply to conform to analytics exercises.

---

# 17. Stateful Exercise Examples

## Switching

Configuration:

```text
duration: 10m

sequence:
    T20
    T19
    T18

evaluation:
    treble: 2
    single: 1
    double: 0
    outside: 0
```

Runtime state may include:

```text
current target
sequence position
darts thrown
exercise score
progress
```

Switching ships two configs under the one exercise type: **Standard**
(`SWITCHING_V1`), the configurable-scoring cycle this section describes, and
**Chain** (`SWITCHING_CHAIN_V1`), a three-target chain with locked scoring.
The rules of both belong in Switching's own game-rules document, not here;
what follows is only how each is built.

**Implemented — Standard** (`SWITCHING_V1`, `app/src/modules/training/exercises/switching.engine.module.ts`): `targets: number[]` (board numbers, e.g. `[20, 19, 18]`) and `scoring: { single, double, treble }` replace this section's `T20`/`evaluation` notation one-for-one. There is no `outside` config key — a dart landing on any number other than the visit's own current target always scores 0, by omission rather than by a configured value. Its play screen renders total points as the primary readout with target/darts/remaining-time stat rows and a three-dart visit preview, the same shape a board-input game uses (D275, 2026-09-14). Each dart is stored with the visit's current target as `intended_target_number` and `TREBLE` as `intended_zone_key` — the sequence's own aim, and what `chk_dart_target_consistency` requires once a target is set (D276, 2026-09-14). Targets run `1`–`20` only: the bull has no treble, so it cannot carry that aim, and a configuration naming `25` is rejected by `switchingValidator` rather than scored 0 in silence (D297, 2026-09-17). Its step session is created under the `ANALYTICS` + `VISUAL_BOARD` capture pair with no game pair, and uploads its darts through `POST /api/sessions/:id/events/batch` like any board-input game (D277, 2026-09-14).

**Implemented — Chain** (`SWITCHING_CHAIN_V1`, `app/src/modules/training/exercises/switching-chain.engine.module.ts`): a second `exercise_ruleset_versions` row under the same `SWITCHING` exercise type, not a type of its own — Standard's own row, template and `default_configuration` are untouched by it. Its configuration is `targets` alone: exactly three, distinct, `1`–`20` or `25`. Unlike Standard (D297) the bull is a legal target, so a dart's intended zone is `TREBLE` on a number and `INNER_BULL` on `25`. Scoring is locked in the engine and shared with Target Scoring (`targetScoringPoints`), so there is no `scoring` key to configure. State carries the live chain, the best chain (a chain live at timer expiry counts), the best chain a miss has ended as the "to beat" mark, and completed passes through the sequence. It folds through the Track kernel via `trackExerciseSpec`, with `resetOnMiss(3)` as its per-dart rule and `closeAfter(3)` closing each three-dart visit; the sequence carries across visit boundaries. Capture pair, upload path and routine-step-only scope match Standard (D277). It reaches its own panel because `stepAdapterKey` resolves `SWITCHING_CHAIN_V1` to the `SWITCHING_CHAIN` adapter (§3.4), and its own statistics because `dartExerciseKindOf` resolves it to the `SWITCHING:CHAIN` kind (2026-10-20).

---

## Double Patterns

Configuration:

```text
duration: 10m

patterns:
    D20 → D10 → D5
    D16 → D8 → D4
    D12 → D6 → D3
```

The engine tracks the current pattern and evaluates each observed dart against the intended target.

**Implemented** (`DOUBLE_PATTERN_V1`, `app/src/modules/training/exercises/double-pattern.engine.module.ts`): `patterns: number[][]` (e.g. `[[20, 10, 5], [16, 8, 4], [12, 6, 3]]`) replaces the `D20 → D10 → D5` notation — each element is a board number whose double counts. One turn is one pattern, whatever its own length: a turn stays open until it holds as many darts as the pattern it was created for, so patterns of unequal length still group their darts correctly. One point per hit double; nothing else scores. Its play screen uses the same shape as Switching's, labelling the current target `D20` and counting only a hit double as a preview hit (D275, 2026-09-14).

---

## Target Scoring

Configuration:

```text
duration: 10m

targets:
    20
    19
    18
    Bull
```

Each dart that hits the current target adds to a running chain — single 1, treble 3 on a number (the double is a miss), outer bull 1, bullseye 3 on the bull. A miss resets the chain; a miss that ends a chain holding a hit moves to the next target, and the list cycles. Rules: `docs/game-rules/training/exercises/target-scoring.md`.

**Implemented** (`TARGET_SCORING_V1`, `app/src/modules/training/exercises/target-scoring.engine.module.ts`, seed `0023`): `targets: number[]` — distinct, `1`–`20` or `25` — is the whole configuration; scoring is locked in the engine. Unlike Switching (D297) the bull is a legal target: each dart's intended zone is `TREBLE` on a number and `INNER_BULL` on `25`. One turn is one three-dart visit, whatever the target does inside it. State carries the live chain, the best chain (a chain live at timer expiry counts) and the best finished chain on the current target this run as the "to beat" mark. Capture pair and upload path match Switching (D277). Routine step only in V1 (D356).

---

## 65 or More (Score Threshold)

Configuration:

```text
duration: 10m

threshold: 65
```

Three darts, free aim: a visit beats when its board total is 65 or more. How many times can you beat it before the time runs out? Rules: `docs/game-rules/training/exercises/score-threshold.md`.

**Implemented** (`SCORE_THRESHOLD_V1`, `app/src/modules/training/exercises/score-threshold.engine.module.ts`, seed `0025`): `threshold` is the whole configuration and V1 accepts only `65`. Darts carry no intended target; `score` is the board score and the visit total its sum. A visit is judged after its third dart; one unfinished at expiry is not judged. State carries beats, judged visits, the last and running visit totals. Capture pair and upload path match Target Scoring. Routine step only in V1 (D358).

---

## Bullseye Checkouts (Bullseye Checkout)

Configuration:

```text
duration: 10m

startScore: 81
```

Every visit starts at 81: set up 50 with two darts, then finish on the bullseye with the third. How many checkouts before the time runs out? Rules: `docs/game-rules/training/exercises/bullseye-checkout.md`.

**Implemented** (`BULLSEYE_CHECKOUT_V1`, `app/src/modules/training/exercises/bullseye-checkout.engine.module.ts`, seed `0029`): `startScore` is the whole configuration and V1 accepts only `81`. Darts 1–2 carry no intended target; dart 3 always carries `25`/`INNER_BULL`. `score` is the board score. A visit is judged after its third dart and checks out when darts 1–2 total `startScore − 50` and dart 3 hits the inner bull; one unfinished at expiry is not judged. State carries checkouts, judged visits, the last result and what is left in the open visit. Capture pair and upload path match 65 or More. Routine step only in V1 (D361).

---

## Bull Up Practice (Bull Up)

Configuration:

```text
duration: 5m
```

One dart at the bull, retrieve it, throw again: the throw that decides who starts a match. Each throw is a bullseye, an outer bull or a miss. How many bullseyes before the time runs out? Rules: `docs/game-rules/training/exercises/bull-up-practice.md`.

**Implemented** (`BULL_UP_V1`, `app/src/modules/training/exercises/bull-up.engine.module.ts`, seed `0030`): the configuration is the empty object. Each throw is one `turns` row holding one dart, completed when written; every dart carries `25`/`INNER_BULL` and `score` is the board score. State carries throws, bullseyes, bulls (either ring) and the last result; the bullseye and bull rates are derived at display. No throw is left open at expiry. Capture pair and upload path match 65 or More (D277). Routine step only in V1 (D362).

---

## Catch 40 (Checkout Sequence)

Configuration:

```text
duration: 30m
```

Check out 61, then 62, up to 100 — six darts (two visits) each, X01 double-out. Two darts score 3, three score 2 (99 in three scores 3), four to six score 1, a miss scores 0. Rules: `docs/game-rules/training/exercises/catch-40.md`.

**Implemented** (`CHECKOUT_SEQUENCE_V1`, `app/src/modules/training/exercises/checkout-sequence.engine.module.ts`, seed `0035`): configuration `{firstOutshot: 61, lastOutshot: 100, dartLimit: 6}`, each locked. Free aim — no dart carries an intended target; `score` is the board score. One `turns` row per visit; a visit closes on a checkout, a bust or its third dart, read from its darts via `resolveCheckoutAttempt`. A bust ends the visit and counts its unthrown darts toward the six. State carries points, checkouts, attempts, the current outshot, what is left and darts used in the attempt. The run completes itself once 100 is attempted, without waiting for the step timer; an attempt open at expiry is not scored. Every run starts at the first outshot. Two optional settings on the same key: `firstOutshot: 80`, and `bullFinish: false`, which makes a finish on the bullseye a bust (2026-12-24, D0660). Capture pair and upload path match 65 or More (D277). Routine step only in V1 (D423).

---

## Random Checkout

Configuration:

```text
duration: 10m
```

A random score from 40 to 170, one visit of three darts to check it out under X01 double-out; then the next score, until the time runs out. Rules: `docs/game-rules/training/exercises/random-checkout.md`.

**Implemented** (`RANDOM_CHECKOUT_V1`, `app/src/modules/training/exercises/random-checkout.engine.module.ts`, seed `0036`): configuration `{minStart: 40, maxStart: 170, drawSeed}`; the range is locked and `drawSeed` is minted by the server at training start, overwriting any template or step value, so the immutable configuration snapshot holds it. Attempt *n* starts from a uniform pick over the 124 finishable scores in 40–170 keyed by `(drawSeed, n)` through `seededUniform` — a function of the seed and the attempt index only, so undo and replay reproduce it; the pool and the PRNG are frozen for this ruleset version. Free aim — no dart carries an intended target; `score` is the board score. One `turns` row per attempt, closing on a checkout, a bust or its third dart, read from its darts via `resolveCheckoutAttempt`. State carries the start score, what is left, checkouts, attempts and the last result; the checkout rate is derived at display. Time-bound only: nothing completes the step but its timer, and an attempt open at expiry is not judged. Capture pair and upload path match 65 or More (D277). Routine step only in V1 (D424).

## Hit Count

Configuration:

```text
duration: 15m

targets:
    T20
    T19
    T18
    T17

dartsPerTarget: 9
```

A set number of darts at each target in turn, counting only the named bed — the treble, the double or the bullseye. After the last target the list starts again until the time runs out. Rules: `docs/game-rules/training/exercises/hit-count.md`.

**Implemented** (`HIT_COUNT_V1`, `app/src/modules/training/exercises/hit-count.engine.module.ts`, seed `0038`): `targets` (1–21 of `{kind: "TREBLE"|"DOUBLE", number: 1–20}` or `{kind: "BULL"}`) and `dartsPerTarget` (a multiple of three, 3–99), bound to the Track kernel through `trackExerciseSpec` (D469). Each dart carries the target's number (`25` for the bull) and bed (`TREBLE`, `DOUBLE`, `INNER_BULL`); `score` is the board score. One turn per three-dart visit; the aim moves only between visits. State carries hits, hits per target summed over every pass, passes, the current target and darts left on it; the hit rate is derived at display. Time-bound only. Capture pair and upload path match Target Scoring (D277). Routine step only in V1; the seeded template is Big Trebles (D469).

## SwitchBlade

Configuration:

```text
duration: 8m

path (fixed):
    round 1: T20 T20 T20
    round 2: T20 T20 T19
    round 3: T20 T20 T18
    round 4: T20 T20 T17
    round 5: T20 T20 bullseye
```

One visit per round, each dart at its own slot. A dart on its slot's number scores its board value in any ring; the bull slot takes either bull (25 or 50). After round five the path starts again until the time runs out. Rules: `docs/game-rules/training/exercises/switchblade.md`.

**Implemented** (`SWITCHBLADE_V1`, `app/src/modules/training/exercises/switchblade.engine.module.ts`, seed `0039`): empty configuration (the path is fixed in V1), bound to the Track kernel through `trackExerciseSpec` (D469) with `anyRingEitherBull`, `boardScorePoints`, `tallyRoundPoints(3)`, `advanceEveryDart` and `passOnWrap(14)`. Each dart carries its slot's number (`25` on the bull slot) and bed (`TREBLE`, `INNER_BULL`) — the aim changes mid-visit; `score` is the board score. One turn per round. State carries the total, per-round totals summed over every pass, passes, hits, darts and the current slot. Time-bound only. Capture pair and upload path match Target Scoring (D277). Routine step only in V1 (2026-10-18).

## Doubles Lock

Configuration:

```text
duration: 15m

path: D20 D19 … D1 (default); order DESCENDING|ASCENDING, doubles ALL|EVEN
lock: 2 hits +50, 3 hits +100
```

One visit of three darts at the current double; only the double counts. One hit advances; two or three lock the double for the bonus and advance; a blank visit retreats to the last locked double, or D20 before any lock in the pass. Past D1 the ladder restarts at D20 with no lock, until the time runs out. Rules: `docs/game-rules/training/exercises/doubles-lock.md`.

**Implemented** (`DOUBLES_LOCK_V1`, `app/src/modules/training/exercises/doubles-lock.engine.module.ts`, seed `0040`): optional configuration `order` (`DESCENDING`|`ASCENDING`) and `doubles` (`ALL`|`EVEN`), the empty object being the D20 to D1 ladder; threshold and bonus are fixed. Seed `0059` adds the Even, Ascending and Even Ascending system templates on the same `DOUBLES_LOCK_V1` key (2026-11-09). Bound to the Track kernel through `trackExerciseSpec` (D469) with `isHitOn`, `noPoints`, `lockCheckpoint({2: 50, 3: 100})` and `passOnWrap` at the path's last index composed with a pass reset. Each dart carries the current double (`DOUBLE`); `score` is the board score. One turn per visit. State carries the bonus and locks over every pass, the current double, the last lock, passes, darts per pass and the best (fewest) pass. Time-bound only. Capture pair and upload path match Target Scoring (D277). Routine step only in V1 (2026-10-18).

## Halve-It

Configuration:

```text
duration: 10m

list (fixed): 20 16 any-double 17 18 any-treble 19 20 bull
start total (fixed): 0
```

One visit of three darts per round. Darts in the round's target add their board value: any ring on a number, any double (the bullseye included) on Any double, any treble on Any treble, outer bull 25 and bullseye 50 on Bull. A visit with no dart in the target halves the total, rounding up (95 → 48). After Bull the list starts again with the total carried, until the time runs out. Rules: `docs/game-rules/training/exercises/halve-it.md`.

**Implemented** (`HALVE_IT_V1`, `app/src/modules/training/exercises/halve-it.engine.module.ts`, seed `0047`): empty configuration, bound to the Track kernel through `trackExerciseSpec` (D469) on a `TrackTarget` path (D478) with `anyRingEitherBull`, `boardScorePoints`, `tallyOnTarget`, `halveOnBlank`, `advanceAfterDarts(3)` and `passOnWrap(8)`. A dart at a number or the bull carries no intended bed; a dart at a zone carries the zone. One turn per visit. State carries the total, halvings, rounds, passes and hits per round. Time-bound only. Routine step only in V1 (2026-10-21).

## Doubles Snakes & Ladders

Configuration:

```text
duration: 15m

levels (fixed): D1 .. D20, bullseye
moves (fixed): 0 hits back two, 1 back one, 2 stay, 3 up one, floor D1
finish (fixed): 3 bullseyes in one visit
```

One visit of three darts at the current level; only that level's double counts, and on the last level only the bullseye. The visit's hits move the level; three bullseyes in one visit finish the run. Rules: `docs/game-rules/training/exercises/doubles-snakes-and-ladders.md`.

**Implemented** (`DOUBLES_SNAKES_LADDERS_V1`, `app/src/modules/training/exercises/snakes-ladders.engine.module.ts`, seed `0048`): empty configuration, bound to the Track kernel through `trackExerciseSpec` (D469) with `isHitOn`, `noPoints`, `tallyOnTarget`, `moveTable` and `finishOnHits` composed at the visit's close, and `ends` finishing the run (D479); the step completes on the finishing dart through `COMPLETES_ON_DART`. Each dart carries the current level through `doubleTargetIntent` (a bullseye at the bull level). One turn per visit. State carries the current and highest level, rounds, finishes, darts and hits. Routine step only in V1 (2026-10-22).

---

## 170 Practice

Configuration:

```text
duration: 10m

path (fixed): T20, T20, bullseye
```

One visit of three darts per attempt: dart 1 at T20, dart 2 at T20, dart 3 at the bullseye. All three darts are thrown, even after a miss; an attempt is a checkout only when every dart hit its own target. Attempts continue until the step's time runs out. Rules: `docs/game-rules/training/exercises/170-practice.md`.

**Implemented** (`VISIT_PATH_V1`, `app/src/modules/training/exercises/visit-path.engine.module.ts`, seed `0093`): empty configuration; a hand-written `DartExerciseSpec` on the dart-exercise shell, since no kernel judges a visit by per-slot targets (D0634). Each dart carries its slot's intent from `VISIT_PATH`. One turn per attempt. State carries checkouts, attempts, 2-of-3 attempts, T20 and bullseye hits and darts, and the last attempt's hits; the run has no `ends`, so the step closes on its timer. Routine step only in V1 (2026-12-23).

---

## 420

Configuration:

```text
duration: 10m

start (fixed): 420
path (fixed): D1 .. D20, bullseye
```

One visit of three darts per round at the round's double (the bullseye in round 21); all three are thrown. Each hit subtracts its board score from the remaining, which can go below zero; every visit moves to the next round, and the run ends after round 21. Rules: `docs/game-rules/training/exercises/420.md`.

**Implemented** (`DOUBLES_COUNTDOWN_V1`, `app/src/modules/training/exercises/doubles-countdown.engine.module.ts`, seed `0094`): empty configuration, bound to the Track kernel through `trackExerciseSpec` with `isHitOn`, negated `boardScorePoints` from a start score of 420, `tallyOnTarget`, `closeAfter(3)` and `advanceToEnd`, and `ends` finishing the run after round 21 (D0635); the step completes on the finishing dart through `COMPLETES_ON_DART`. Each dart carries its round through `doubleTargetIntent`. One turn per round. State carries the remaining, rounds, finishes, hits and darts; a finished run's remaining is its step headline (`finalRemaining`). Routine step only in V1 (2026-12-23).

---

## A1 Routine

Configuration:

```text
duration: 20m

targets (fixed): 20, 19, 18, 17, 16, 15, 14, 13, bull
marks to close (fixed): 5
hit threshold (fixed): 2 of 3 darts
```

Each round is one visit of three darts at every open target, from 20 down to the bull; any bed counts, and either bull. A visit with two or more darts on target adds one mark per hit; five marks close a target, which later rounds skip. The run ends when all nine are closed. Rules: `docs/game-rules/training/exercises/a1-routine.md`.

**Implemented** (`MARKS_TO_CLOSE_V1`, `app/src/modules/training/exercises/marks-to-close.engine.module.ts`, seed `0095`): empty configuration; a hand-written `DartExerciseSpec` on the dart-exercise shell, since no kernel walks a rotating set of open targets (D0636). Each dart carries the current target's number (25 for the bull) with no zone as intent, since any bed counts. Marks cap at five per target. One turn per visit. State carries the round, marks per target, marks, closed targets, hits and darts; `ends` finishes the run and the step completes on that dart through `COMPLETES_ON_DART`; a finished run's round is its step headline (`finishRounds`). Routine step only in V1 (2026-12-23).

---

## Bullseye 500

Configuration:

```text
duration: 10m

target (fixed): bull
goal (fixed): 500
```

Every dart is thrown at the bull. The outer bull adds 25 and the bullseye 50 to a running total that carries across visits; any other dart, a bounce-out included, resets it to 0. The run ends on the dart that takes the total to 500 or past it. Rules: `docs/game-rules/training/exercises/bullseye-500.md`.

**Implemented** (`BULL_RUN_V1`, `app/src/modules/training/exercises/bull-run.engine.module.ts`, seed `0096`): empty configuration; bound to the Track kernel through `trackExerciseSpec` with one target (D0637). Each dart carries the bullseye as intent. State carries the running total, best total, resets (misses that wiped a total above 0), hits, bullseyes and darts; `ends` finishes the run, the visit closes on that dart, and the step completes through `COMPLETES_ON_DART`; the step headline is `bestTotal`. Routine step only in V1 (2026-12-23).

---

## Finishing Pyramid

Configuration:

```text
duration: 10m

levels (fixed): 60, 70, 80 … 170
attempt (fixed): one visit
```

Check out 60 in one visit of three darts under X01 double-out, then 70, up to 170. A checkout moves up a level; a failed attempt (a bust, a third dart short, or a remainder the darts left cannot finish) retries the same level, without a limit. The run ends when 170 is checked out. Rules: `docs/game-rules/training/exercises/finishing-pyramid.md`.

**Implemented** (`CHECKOUT_PYRAMID_V1`, `app/src/modules/training/exercises/checkout-pyramid.engine.module.ts`, seed `0097`): empty configuration; folds through the Checkout kernel's `foldCheckoutVisits` with `unreachableFails` as the judge (D0639). Free aim: no dart carries an intent. One `turns` row per attempt. State carries the level, what is left, the highest level checked out, checkouts, attempts and darts; `ends` finishes the run on the 170 checkout and the step completes through `COMPLETES_ON_DART`; the step headline is `highestLevel`. An attempt open at expiry is not judged. Routine step only in V1 (2026-12-23).

---

## Frustration

Configuration:

```text
duration: 20m

targets (fixed): D1, D2 … D20, bullseye
setup (fixed): 80 or more with darts 1 and 2
```

Two free darts must total 80 or more; only then is the third thrown, at the current double. Setup and finish dart in the same visit clear the target; anything else retries it. A failed setup ends the visit after two darts. The run ends when the bullseye is cleared; the outer bull does not count. Rules: `docs/game-rules/training/exercises/frustration.md`.

**Implemented** (`SETUP_FINISH_V1`, `app/src/modules/training/exercises/setup-finish.engine.module.ts`, seed `0098`): optional configuration `bullFinish: false`, which drops the bullseye from the path so the run ends on D20 (2026-12-24, D0660); folds through the Checkout kernel's `foldCheckoutVisits` with its own judge, the kernel target being an index into the path (D0640). Darts 1 and 2 carry no intent; the finish dart carries the number and `DOUBLE`, or 25 and `INNER_BULL`. One `turns` row per attempt, two darts long when the setup failed. `ends` finishes the run on the last target and the step completes through `COMPLETES_ON_DART`; the step headline is `cleared`, with a setup rate (setups over attempts) and a finish rate (targets hit over setups). A visit open at expiry is not judged. Routine step only in V1 (2026-12-23).

---

## Halving Doubles

Configuration:

```text
duration: 10m

doubles (fixed): D20, D18 … D2
points (fixed): 3 / 2 / 1 by finishing dart, minus the double's value on a fail
```

One visit of up to three darts at each even double. The single of the target halves what is left and the next dart aims at the new double; any other dart changes nothing. A half that is odd has no double, so the visit fails at once. The run ends after D2. Rules: `docs/game-rules/training/exercises/halving-doubles.md`.

**Implemented** (`HALVING_DOUBLES_V1`, `app/src/modules/training/exercises/halving-doubles.engine.module.ts`, seed `0099`): empty configuration; folds through the Checkout kernel's `foldCheckoutVisits` with its own judge, the kernel target being the double's start score and the points living in the seat's `ext` (D0641). Every dart carries the double in play as intent. One `turns` row per listed double. `ends` finishes the run after D2 and the step completes through `COMPLETES_ON_DART`; the step headline is `checkouts` (doubles hit), because points fall with every failed double and a run cut short would outrank a finished one. A visit open at expiry is not judged. Routine step only in V1 (2026-12-23).

---

## Hubbe

Configuration:

```text
duration: 15m

outshots (fixed): 101, 102 … 130
points (fixed): 5 checkout / 3 missed finish / 1 setup, no dart left / 0
```

One visit of up to three darts at each outshot, double-out, free aim. A dart thrown with a one-dart finish left (an even score up to 40, or 50) that does not finish makes the visit worth 3; a one-dart finish left by the last dart is worth 1. An overshoot costs nothing extra but ends the visit, since no dart can finish it. The run ends after 130. Rules: `docs/game-rules/training/exercises/hubbe.md`.

**Implemented** (`CHECKOUT_TIERS_V1`, `app/src/modules/training/exercises/checkout-tiers.engine.module.ts`, seed `0100`): empty configuration; folds through the Checkout kernel's `foldCheckoutVisits` with the shared double-out judge, and derives each closed visit's points from its darts (D0643). No dart carries an intent. One `turns` row per outshot. `ends` finishes the run after 130 and the step completes through `COMPLETES_ON_DART`; the step headline is `points`. A visit open at expiry is not judged. Routine step only in V1 (2026-12-23).

---

## JDC Challenge

Configuration:

```text
duration: 20m

parts (fixed): Shanghai 10–15, doubles 1–20 + bullseye, Shanghai 15–20
points (fixed): board value on a number, +100 per Shanghai / 50 per double / 100 bullseye
```

Three darts at each number of the Shanghai parts, any ring; a single, double and treble in one visit add 100. The doubles part gives one dart to each double, thrown in visits of three. The run is 57 darts with a maximum of 3380 and ends after the last one. Rules: `docs/game-rules/training/exercises/jdc-challenge.md`.

**Implemented** (`JDC_CHALLENGE_V1`, `app/src/modules/training/exercises/jdc-challenge.engine.module.ts`, seed `0101`): empty configuration; folds through the Track kernel with one path step per visit, each visit naming the target of its three darts (D0644). A dart at a number stores the number with no zone as intent, a dart at a double the double's bed. One `turns` row per visit, 19 in all. `ends` finishes the run and the step completes through `COMPLETES_ON_DART`; the step headline is `points`, the total. A run cut by the timer keeps its partial total. Routine step only in V1 (2026-12-24).

---

## Mikko's Megatrain

Configuration:

```text
duration: 30m

targets (fixed): T20 before each of D20, D18, T19, D16, T18, D12, D10, T17, D8, bullseye
hits to close (fixed): 2 in one visit
```

Three darts at the current target per visit, also after it closed. Two hits close it. A hit with only the last dart carries over; the next visit's first dart completes it or drops it. The run ends when the bullseye closes; a perfect run is 60 darts. Rules: `docs/game-rules/training/exercises/mikkos-megatrain.md`.

**Implemented** (`CLOSE_SEQUENCE_V1`, `app/src/modules/training/exercises/close-sequence.engine.module.ts`, seed `0102`): empty configuration; folds through the Track kernel, one path step per closed target (D0645). Each dart stores the target's bed as intent. `ends` finishes the run and the step completes through `COMPLETES_ON_DART`; the step headline is `finishDarts`, the fewest darts of a finished run. A run cut by the timer keeps its darts and closed targets and supplies no headline. Routine step only in V1 (2026-12-24).

---

## Nine Dart Century

Configuration:

```text
duration: 10m

total (fixed): exactly 100
darts per attempt (fixed): 9, in three visits
```

Free aim, plain board score, no double-out. Exactly 100 is a success; passing 100 fails the attempt. Both end the attempt and its visit on that dart, and the next dart starts a new attempt at 0. Under 100 after nine darts fails too. Attempts repeat until the time runs out. Rules: `docs/game-rules/training/exercises/nine-dart-century.md`.

**Implemented** (`EXACT_TOTAL_V1`, `app/src/modules/training/exercises/exact-total.engine.module.ts`, seed `0106`): empty configuration; folds through the Checkout kernel's `foldCheckoutVisits` with its own judge and three visits per attempt (D0649). No dart carries an intent. One `turns` row per visit. The step headline is `successes`; `successDarts` keeps the darts of the successful attempts for the darts per success readout. An attempt open at expiry is not judged. Routine step only in V1 (2026-12-24).

---

## Cricket Numbers

Configuration:

```text
duration: 5m

numbers (fixed): 20, 19, 18, 17, 16, 15, bull
marks to close (fixed): 3
```

Every dart goes at the number in play. Single 1 mark, double 2, treble 3; outer bull 1, bullseye 2. The third mark closes the number and the next dart goes at the next one, also inside a visit; extra marks are dropped. After the bull a new lap starts at the 20, until the time runs out. Rules: `docs/game-rules/training/exercises/cricket-numbers.md`.

**Implemented** (`CRICKET_NUMBERS_V1`, `app/src/modules/training/exercises/cricket-numbers.engine.module.ts`): empty configuration; folds through the Track kernel (D0656). Each dart stores the number as intent, with no zone. The step headline is `closed`. Routine step only in V1 (2026-12-24).

---

## Double Down

Configuration:

```text
duration: 5m

outshots (fixed): 41 to 80, drawn at random
```

One visit per try, X01 double-out, free aim. A failed try keeps the outshot; a checkout draws a different one, until the time runs out. Rules: `docs/game-rules/training/exercises/double-down.md`.

**Implemented** (`DOUBLE_DOWN_V1`, `app/src/modules/training/exercises/double-down.engine.module.ts`): configuration `{drawSeed}`, minted by the server per run as for Random Checkout (D424); folds through the Checkout kernel with the unreachable rule (D0656). One `turns` row per try. Metrics and headline are Random Checkout's. Routine step only in V1 (2026-12-24).

---

## Random Targets

Configuration:

```text
duration: 10m

lowestTreble: 7

targets: three beds per visit, drawn at random from the 56 in play (no T1 to T6)
```

One dart per target, three different numbers per visit; a dart hits only in its own bed, a single in either single ring. New targets after every visit, until the time runs out. Rules: `docs/game-rules/training/exercises/random-targets.md`.

**Implemented** (`RANDOM_TARGETS_V1`, `app/src/modules/training/exercises/random-targets.engine.module.ts`): configuration `{drawSeed, lowestTreble?}`, the seed minted by the server per run as for Random Checkout (D424); the template sets `lowestTreble` 7 and a run without it draws from all 62 beds [pending:random-targets-trebles-from-t7] (2026-12-28); folds through the Track kernel (D0669). Each dart stores its drawn bed as intent, `SINGLE` for a single. The step headline is `hits`. Routine step only in V1 (2026-12-26).

---

## Game Exercise

Configuration:

```text
duration: 15m

game:
    type: 501
    ...
```

The exercise engine orchestrates the exercise while delegating game mechanics to the 501 `GameEngine`.

A new game's GAME templates are described in that game's own rules file (`docs/game-rules/rulesets/`), not here, so parallel game branches do not edit the same place. The paragraphs below cover the templates seeded before that rule (2026-12-24).

**Implemented (seed `0022`; 2026-09-20):** three GAME templates are seeded, each pinning one routine-eligible ruleset version (§11) — Finishing, pinned to `TUOD_V1` (seed `0021`); Score Training (timed), pinned to `SCORE_TRAINING_V1`; and 121 (timed), pinned to game type `ONE_TWENTY_ONE`'s `121_V2`. See §11 for the eligibility rule these three satisfy and `05-Database/06-Spec/02-Template-Layer.md` for the schema.

**Implemented (seed `0028`; 2026-09-24):** three more GAME templates pin `AROUND_THE_CLOCK_V2` — Around the Clock 1, 2 and 3 darts: outer single only, low → high, the matching Intermediate/Hard/Pro difficulty, 10 minutes by default (the step's minutes replace it). The step reuses the standalone play surface (`app/src/components/layout/games/interfaces/AroundTheClock.astro`) and summarises laps, target reached and accuracy.

**Implemented (seed `20261224183915`; 2026-12-24, D0654):** three GAME templates pin `SINGLES_V5` — Singles Training (1–20 and bull), PAW (1–20) and 180, all Easy and low → high, 10 minutes by default. A run that ends before the step's time is up starts the next one; the summary shows runs completed, best run and accuracy. The game panels on the play page share `GameStepPanel.astro`.

**Implemented (seed `20261224183547`; 2026-12-24):** one GAME template pins `BULL_500_V2` — Bull 500, 10 minutes by default (the step's minutes replace it). A run that reaches 500 is followed by a new one until time is up. The step reuses `app/src/components/layout/games/interfaces/Bull500.astro` and summarises the runs completed, the best run and the useful unlock rate D0658.

**Implemented (seed `20261224183646`; 2026-12-24):** two GAME templates pin `SHANGHAI_V4` — Shanghai 1 to 10 and Shanghai 11 to 20: Normal, score-only, 10 minutes by default (the step's minutes replace it). A run that finishes early starts over until the minutes are up; the step reuses the standalone play surface (`app/src/components/layout/games/interfaces/Shanghai.astro`) and summarises runs, best run and accuracy (D0657).

**Implemented (seed `20261224182554_thirty_minute_session_routine.sql`; 2026-12-24):** two more GAME templates — Bob's 27 (timed), pinned to `BOBS27_V3`, and Speed 501, pinned to `501_V3` — and the system routine "Thirty-Minute Session" that uses them (`docs/game-rules/training/routines/thirty-minute-session.md`).

**Implemented (seed `20261224194728_alex_roy_finishing_routine`; 2026-12-24, template names corrected 2026-12-26):** one GAME template pins `DOUBLES_TRAINING_V3` — "Doubles Training — Hard": low → high, ending on the bull, 10 minutes by default. A run finished within the step starts again at the first target. The summary shows completed runs, the best run in darts, the target reached, darts and hit rate. The same seed adds the system routine "Alex Roy's Finishing Routine" (55 minutes), whose other steps use the templates "Catch 40: 80–100" and "Frustration: D1–D20", both without a bull finish.

**Implemented (seed `20261226125941_preset_practice_routines.sql`; 2026-12-26):** nine system routines by focus, built from existing templates only: Scoring Basics (30 minutes), Heavy Scoring (50), Doubles Basics (30), Doubles Under Pressure (40), Checkout Basics (35), Checkout Climb (60), One of Each (40), Match Practice (50) and Full Session (60). Each opens with a 10-minute `WARM_UP` step, which records no darts D0671. Their steps are in `docs/game-rules/training/routines/`, one file per routine.

---

# 18. Configuration Lifecycle

The training architecture follows the existing template-to-snapshot philosophy.

Conceptually:

```text
Exercise Type
        ↓
Exercise Definition
        ↓
Routine Exercise Configuration
        ↓
Resolved Training Configuration
        ↓
Exercise Session
```

For runtime correctness, the actual configuration used during a training must be snapshotted.

A completed training must not depend on a mutable routine or exercise definition.

This follows the existing architecture's Template → Snapshot lifecycle.

Routine statistics read the same snapshot's identity, never the mutable routine: a routine is keyed by the snapshot's `routineTemplateId` and a step by its `sequenceNumber` plus a fingerprint of its snapshot element, so a deleted routine keeps its statistics and an edited step starts a new key (`10-Statistics/00-Overview.md` §8, D372). The fingerprint leaves out `configuration.drawSeed`, the one value the server mints per run; a new seeded exercise stores its seed under that key, or each of its runs reads as a new step [pending:draw-seed-is-not-step-identity]. <!-- 2026-12-28 -->

---

# 19. Preset Routines

A preset is not a separate runtime abstraction.

A preset is simply a predefined routine supplied by the application.

Conceptually:

```text
Routine
    ├── source = SYSTEM
    └── source = USER
```

The same routine architecture must support both.

This avoids creating separate concepts such as:

```text
PresetRoutine
UserRoutine
PresetExercise
UserExercise
```

unless a future requirement proves that they need different domain behaviour.

The important distinction is ownership and origin, not execution architecture.

---

# 20. User-Created Routines

Future users may create their own routines by composing reusable exercise types.

For example:

```text
My 45 Minute Training

    Warm-up
        10m

    Switching
        10m
        T20 → T19 → T18

    Double Pattern
        10m
        D16 → D8 → D4

    501
        15m
```

The routine builder should operate on exercise configurations rather than duplicating exercise implementations.

A user therefore selects:

```text
Exercise Type
    +
Configuration
    +
Duration
```

rather than creating a new engine.

**Status (shipped 2026-09-19, migration `0038`):** Phase 1 of
`docs/superpowers/specs/2026-09-17-configurable-training-routines-roadmap-design.md`
is built. The ownership columns this section anticipates
(`routine_templates.player_id`, `is_system_template`, migration `0004`) are
now enforced by `chk_routine_templates_player_ownership` and read through the
owner-aware `v_routine_execution`; the CRUD API (`GET`/`POST /api/routines`,
`GET`/`PUT`/`DELETE /api/routines/:routineId`, `GET /api/exercise-templates`)
and the builder UI (`/training/routines/{new,detail,edit,play}`,
`RoutineBuilder.astro`) are both built. See D305/D306, refined by D321, for
the duration-bound and endpoint-contract decisions, and D336 for the
migration itself — committed but applied to no database. <!-- 2026-09-19 -->

---

# 21. Adaptive Training

The architecture must support routines being adjusted before execution based on player performance.

A routine may begin as:

```text
45 Minute Accuracy

Warm-up       10m
Switching     10m
Doubles       10m
501           15m
```

A future adaptive system may resolve this into:

```text
Warm-up
    10m

Switching
    10m
    targets: T19/T18/T17

Doubles
    10m
    targets: D16/D8/D4

501
    15m
```

The underlying routine definition does not need to be mutated.

Instead:

```text
Routine
    ↓
Resolution
    ↓
Resolved Training Configuration
    ↓
Exercise Engines
```

Resolution may eventually be performed by:

* static configuration;
* user customization;
* deterministic algorithms;
* analytics-driven adaptation;
* AI coaching.

These are different sources of configuration, not different exercise execution architectures.

---

# 22. Coaching Boundary

Exercise and game engines must remain independent of coaching.

Engines:

> **produce facts.**

Analytics:

> **interprets historical facts.**

Coaching:

> **uses analytics to influence future training configuration.**

The intended direction is:

```text
Exercise/Game Engines
        ↓
Runtime Facts
        ↓
Analytics
        ↓
Weaknesses / Trends
        ↓
Coaching
        ↓
Training Resolution
        ↓
Exercise Configuration
        ↓
ExerciseEngine
```

An AI or coaching component must not directly modify the internal state or rules of an active engine.

This preserves determinism, testability and replaceability.

---

# 23. Runtime Immutability

Once a training has been completed, its runtime configuration and measured facts are historical truth.

Changes to:

* routine definitions;
* exercise definitions;
* exercise defaults;
* rulesets;
* adaptive algorithms;
* coaching algorithms;
* AI behaviour;

must not change historical training results.

The runtime must retain the configuration and ruleset information required to understand what was actually executed.

This follows the existing immutable runtime-data principle.

---

# 24. Separation of Concerns

The resulting architecture has the following responsibilities:

| Component              | Responsibility                                     |
| ---------------------- | -------------------------------------------------- |
| Routine                | Defines ordered training composition               |
| Training               | Orchestrates runtime progression                   |
| Exercise Type          | Identifies reusable exercise capability            |
| Exercise Definition    | Defines reusable exercise defaults and constraints |
| Exercise Configuration | Specializes an exercise for a routine              |
| ExerciseEngine         | Executes exercise-specific state and rules         |
| ExerciseRuleset        | Defines exercise behaviour                         |
| GameEngine             | Executes game-specific state and rules             |
| GameRuleset            | Defines game behaviour                             |
| Runtime Snapshot       | Preserves actual historical configuration          |
| Analytics              | Interprets historical facts                        |
| Coaching               | Generates or recommends future configuration       |

No component should absorb responsibilities belonging to another layer.

---

# 25. Architectural Dependency Direction

The preferred dependency direction is:

```text
Routine Definition
        ↓
Training
        ↓
Exercise Configuration
        ↓
ExerciseEngine
        ↓
optional GameEngine
        ↓
Domain Facts
        ↓
Analytics
        ↓
Coaching
        ↓
future Training Configuration
```

The following dependencies should be avoided:

```text
GameEngine → ExerciseEngine
GameEngine → Routine
ExerciseEngine → Analytics
ExerciseEngine → Coaching
Analytics → active ExerciseEngine state
AI → active GameEngine state
```

Engines execute domain behaviour. They do not become orchestration, analytics or coaching services.

---

# 26. Extensibility Requirements

Adding a new exercise should not require modification of existing exercise engines.

A new exercise should conceptually require:

```text
New Exercise Type
        +
New Ruleset
        +
New ExerciseEngine implementation
        +
Configuration schema
```

Existing routines must remain unaffected.

Adding a new game should continue to follow the existing GameEngine architecture.

A game-backed exercise should compose the existing game engine rather than duplicating its mechanics.

A new game does not automatically become a routine step: §11's eligibility rule — native timed mode, `ANALYTICS`+`VISUAL_BOARD` capabilities, and its files in the three `games/` folders — is what a game must additionally satisfy, and adding them is a deliberate manual step, not something the game-wiring pipeline (`07-Frontend/09-Adding-A-Game.md`) does for it. <!-- 2026-09-20 -->

---

# 27. Avoiding Premature Abstraction

The architecture intentionally defines stable boundaries without prescribing every future implementation.

The following should not be introduced until a concrete requirement exists:

* generic mega-engines;
* generic exercise orchestration frameworks;
* arbitrary plugin systems;
* generic key/value configuration tables;
* AI-specific engine abstractions;
* complex strategy hierarchies for adaptive training;
* multiple levels of routine planning.

The initial architecture should implement the smallest stable model capable of supporting:

1. one or more system routines;
2. configurable exercises;
3. game-backed exercises;
4. non-game exercises;
5. stateful exercise engines;
6. analytics-mode dart observations;
7. immutable runtime history.

Future abstractions should be introduced only when concrete requirements justify them.

---

# 28. Core Architectural Principles

The training architecture establishes the following principles.

### Principle 1 — Exercise is not synonymous with game

An exercise may use a game engine, but an exercise does not require one.

### Principle 2 — Exercises are reusable capabilities

Exercise types and definitions are reusable. Their configuration belongs to the context in which they are used.

### Principle 3 — Routine composition is declarative

A routine describes which exercises occur, in what order, and for how long.

### Principle 4 — Training orchestrates

Training controls the active exercise and transitions between exercises.

### Principle 5 — ExerciseEngine executes

ExerciseEngine owns exercise-specific state, rules and evaluation.

### Principle 6 — GameEngine remains independent

GameEngine owns game mechanics and does not know about training.

### Principle 7 — Engines produce facts

Engines measure and report what happened. They do not make coaching decisions.

### Principle 8 — Coaching operates before execution

Adaptive algorithms and AI influence future exercise configuration rather than mutating active engines.

### Principle 9 — Runtime is immutable

Historical training must remain reproducible and independent of future definition changes.

### Principle 10 — Training is bounded

A routine represents a focused training block and may not exceed 60 minutes in the initial architecture.

---

# 29. Canonical Conceptual Model

The resulting model can be summarized as:

```text
                         ROUTINE
                    reusable definition
                           │
                           │ contains
                           ▼
                  ROUTINE EXERCISES
                           │
                    ┌──────┴──────┐
                    │             │
              Exercise Type   Configuration
                    │             │
                    └──────┬──────┘
                           │
                           ▼
                       TRAINING
                  runtime orchestration
                           │
                           ▼
                  EXERCISE ENGINE
                    state + rules
                           │
                 ┌─────────┴─────────┐
                 │                   │
          Exercise Ruleset      optional
                                GameEngine
                                    │
                              Game Ruleset
                 │                   │
                 └─────────┬─────────┘
                           ▼
                      DOMAIN FACTS
                           │
                           ▼
                       ANALYTICS
                           │
                           ▼
                       COACHING
                           │
                           ▼
                  FUTURE CONFIGURATION
```

The architecture therefore creates a clear separation between **what the player should train**, **how the training is composed**, **how an exercise executes**, **how a game executes**, and **how historical performance influences future training**.

This model is intended to provide the foundation for system-provided routines first, additional routines later, user-created routines subsequently, and eventually adaptive and AI-assisted training without requiring a fundamental redesign of the game-engine architecture.
