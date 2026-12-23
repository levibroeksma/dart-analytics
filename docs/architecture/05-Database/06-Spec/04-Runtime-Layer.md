<!--
status: canonical
scope: database/runtime-layer
read-when: adding/changing activities, sessions, stages, turns, darts, idempotency
updated: 2026-09-17
-->

# Database Specification — Chapter 4: Runtime Layer

> Part of the canonical Database Specification (v2.2.0). Cross-layer invariants (identifier/timestamp strategy, ownership model, runtime event and configuration snapshot models) live in `../06-Database-Specification.md`. Content moved verbatim from the v2.1.0 monolith on 2026-07-11.

---

# Runtime Layer

## Purpose

The Runtime Layer stores what actually happened.

Runtime data is the historical truth of the application.

Every statistic, replay and analysis is derived from this layer.

---

# Design Principles

Runtime entities must:

- use UUIDv7 primary keys
- record actual values, never references to mutable definitions
- remain mutable only while a session is active
- become immutable once the session is COMPLETED
- form an explicit hierarchy with no polymorphic foreign keys

The hierarchy is:

```
Activity

↓

Exercise Session

↓

Exercise Stage (hierarchical)

↓

Turn

↓

Dart
```

Participants attach to the exercise session.

---

# activities

## Purpose

Represents a user interaction lifecycle — the "why is the player playing?" container.

Example:

```
User opens app

Starts TUOD

Closes browser

Activity remains recoverable
```

## Ownership

Owned by the player.

## Lifecycle

ACTIVE → COMPLETED or ABANDONED.

Terminal transitions (COMPLETED/ABANDONED) set completed_at. In-progress recovery is client-local (persisted frontend state); the abandon flow is client-driven. <!-- 2026-07-13 -->

A standalone game's activity holds exactly one session and closes in the same transaction as it, with the same status and `completed_at`. A training activity (one with an `activity_configurations` snapshot) holds one session per routine step and closes only through `completeTraining`/`abandonTraining`. <!-- 2026-10-01, D382 -->

## Primary Key

UUIDv7

## Key Columns

- id
- player_id
- status_id
- started_at
- completed_at (nullable)
- created_at

## Relationships

References:

- players (CASCADE on delete)
- game_statuses (RESTRICT on delete)

Referenced by:

- exercise_sessions

## Constraints

- completed_at must be after started_at when present

## Design Rationale

Activities separate application usage from gameplay execution.

One activity can contain multiple exercise sessions (for example a routine run executing several exercises).

---

# exercise_sessions

## Purpose

Represents an actual played game or exercise — the "which engine is active?" record.

## Ownership

Owned by the player, grouped under an activity.

## Lifecycle

Mutable during play.

Immutable after COMPLETED.

## Primary Key

UUIDv7

## Key Columns

- id
- activity_id
- player_id
- exercise_type_id
- exercise_ruleset_version_id (nullable — set for an exercise run inside a training)
- game_type_id (nullable — set only for exercise type `GAME`)
- ruleset_version_id (nullable — the game ruleset, set only for exercise type `GAME`)
- capture_mode_id (nullable — set only when the exercise takes dart input)
- input_mode_id (nullable — set only when the exercise takes dart input)
- routine_step_sequence_number (nullable, no foreign key)
- status_id
- started_at
- completed_at (nullable)
- created_at

## Relationships

References:

- activities (CASCADE)
- players (CASCADE)
- exercise_types (RESTRICT)
- exercise_ruleset_versions (RESTRICT)
- game_types (RESTRICT)
- capture_modes (RESTRICT)
- input_modes (RESTRICT)
- game_statuses (RESTRICT)
- ruleset_versions (RESTRICT)

Referenced by:

- exercise_configurations
- participants
- exercise_stages

## Constraints

- completed_at must be after started_at when present

## Rules

A player can have only one active exercise session per game type, and only one per exercise type where the session binds no game (`0034`). <!-- 2026-09-17 -->

Terminal statuses (COMPLETED, ABANDONED) always set completed_at ("when the session ended"); ACTIVE ⇔ completed_at IS NULL is a service-enforced invariant that uq_sessions_single_active keys on. This invariant is now server-guarded (D132): `POST /api/sessions` pre-checks for an active session and catches the `uq_sessions_single_active` violation, in addition to the DB partial unique index. <!-- 2026-07-22 -->

## Design Rationale

The session stores the actual capture mode, input mode and ruleset version used — copied from settings and templates at start.

This makes every session self-describing: replay needs nothing outside the runtime layer.

The direct `player_id` reference (alongside `activity_id`) is a deliberate, controlled denormalisation for query efficiency on the most common access path.

Two independent CHECK constraints govern the nullable columns (migration 0029):

- `chk_exercise_sessions_game_pair` — `game_type_id` and `ruleset_version_id` are NULL together or
  NOT NULL together. A game binding is all-or-nothing.
- `chk_exercise_sessions_capture_pair` — `capture_mode_id` and `input_mode_id` are NULL together or
  NOT NULL together, independent of the game pair. `SWITCHING` (§17) takes dart observations with no
  game engine, so dart capture cannot be tied to the game columns.

Neither constraint names a specific exercise type. A literal id in DDL would have to be revisited for
every new exercise type; type-to-column consistency is enforced in the service layer instead.

`routine_step_sequence_number` records which step of the training this session was, indexing into the
`activity_configurations` snapshot. It is a plain integer with no foreign key, because the
`routine_steps` row it corresponds to is mutable and the runtime may never reference a template.

Worked examples:

| Exercise | exercise_ruleset_version_id | game pair | capture pair |
| --- | --- | --- | --- |
| Warm-Up in a training | `WARM_UP_V1` | NULL | NULL |
| Standalone 501 game | NULL | set | set |
| 501 as a routine step | set | set | set |

---

# exercise_configurations

## Purpose

Stores the immutable configuration snapshot used during execution.

## Ownership

Owned by the exercise session.

## Lifecycle

Written once at session start.

Never updated.

## Primary Key

UUIDv7

## Key Columns

- id
- exercise_session_id (unique)
- configuration (JSONB)
- created_at

## Relationships

References:

- exercise_sessions (CASCADE, 1:1 via unique constraint)

## Constraints

- configuration must be a JSON object

## Design Rationale

Templates may change; historical execution must not.

The snapshot is a JSONB copy of the effective configuration (preset values plus any per-session overrides).

The structure of the JSONB is defined per game type by the ruleset version. The application validates it; the database only guarantees it is a JSON object.

JSONB was chosen over typed per-game child tables because the configuration is written once, read for replay, and never queried relationally. This resolves the earlier typed-vs-JSONB tension in favour of JSONB for snapshots.

## Seats

The snapshot also carries the session's `seats`: an ordered array of
`{ participantRef, displayName, sideKey, participantTypeKey }`, one entry per
participant, written in the same transaction as the participant rows so both
are composed from the same minted ids. <!-- 2026-08-21 -->

Seat ORDER is gameplay-relevant and therefore stored — it decides who throws
first in leg 1, and the starting seat rotates over seats each leg. The ACTIVE
seat is never stored: it is derived from the fact log by
`app/src/modules/game/seat-rota.module.ts`, so a page refresh mid-leg restores
whose throw it is with nothing persisted.

`sideKey` groups seats. V1 writes exactly one seat per side; a future 2v2
writes two seats to one side, which every X01 win condition already folds
for, so no state shape changes.

Seat entries stay camelCase inside the otherwise snake_case configuration
document. The client's key mapper (`app/src/lib/game/rulesets/config-codec.ts`)
is shallow, so a snake_case seat array would survive `toSnapshot()`
unconverted and silently mismatch the client's `SeatFact`.

---

# activity_configurations (migration 0030)

## Purpose

The immutable snapshot of the **Resolved Training Configuration** (`09-Training/01-Routines.md` §18) an
activity executed: the routine's name plus its ordered, resolved step list.

## Lifecycle

Written once at Training start, never updated. Deleted only with its activity (CASCADE).

## Primary Key

UUIDv7

## Key Columns

- id
- activity_id (unique — one snapshot per activity)
- configuration (JSONB)
- created_at

## Relationships

References:

- activities (CASCADE on delete)

## Design Rationale

Mirrors `exercise_configurations` exactly, one level up. This is how an activity records which
routine it ran without holding a foreign key to `routine_templates` — editing or deleting a routine
can never alter historical training (§23, and the Template ↔ Runtime Boundary).

The snapshot stores the *resolved* configuration, after any future adaptive resolution (§21), not a
verbatim copy of the template.

---

# participants

## Purpose

Represents who or what took part in a session.

Examples:

- the player
- a guest opponent
- DartBot

## Ownership

Owned by the exercise session.

## Lifecycle

Created at session start.

Immutable after session completion.

## Primary Key

UUIDv7

## Key Columns

- id
- exercise_session_id
- participant_type_id
- player_id (nullable)
- display_name
- created_at

## Relationships

References:

- exercise_sessions (CASCADE)
- participant_types (RESTRICT)
- players (RESTRICT, optional)

Referenced by:

- turns

## Constraints

- display_name is always populated at write time to make replay labels deterministic
- participant_type_id = PLAYER => display_name = players.display_name
- participant_type_id = GUEST => display_name = guest-chosen name
- participant_type_id = DARTBOT => display_name = 'DartBot'
- The PLAYER player_id-presence and DartBot display-name rules are DB CHECK constraints keyed on seeded ids 1/3 (migration 0005); the GUEST naming rule is application-enforced. <!-- 2026-07-13 -->

## Design Rationale

Participants belong to the exercise session, not the activity, because opposition is a property of a specific game.

Guest identity is minimal by design: only outcome relevance is required, not account creation.

Replay labels use persisted `display_name`, so replay output does not depend on nullable labels or later player-profile edits.

---

# session_write_idempotency

## Purpose

Stores persisted outcomes for `POST /api/sessions/:sessionId/events/batch` so the API can honor idempotent retries.

## Ownership

Owned by the exercise-session write path (Runtime Layer).

## Lifecycle

Written when a batch-write request is accepted for persistence.

Historical records are immutable once stored.

## Primary Key

UUIDv7

## Key Columns

- id
- session_id
- idempotency_key
- normalized_payload_hash
- result
- created_at

## Relationships

References:

- exercise_sessions (CASCADE)

## Constraints

- (session_id, idempotency_key) must be unique
- result must be a JSON object

## Design Rationale

The API contract defines idempotency behavior for batch writes. Persisting the stored result keyed by `(session_id, idempotency_key)` allows the server to return the prior outcome for matching payload hashes and reject conflicting payload reuse.

---

# exercise_stages

## Purpose

Represents hierarchical subdivisions of gameplay.

Examples:

501:

```
Match

  Set

    Leg
```

Routine:

```
Exercise block
```

## Ownership

Owned by the exercise session.

## Lifecycle

Created as gameplay progresses.

Immutable after session completion.

## Primary Key

UUIDv7

## Key Columns

- id
- exercise_session_id
- parent_stage_id (nullable, self-reference)
- stage_type_id
- sequence_number
- created_at

## Relationships

References:

- exercise_sessions (CASCADE)
- exercise_stages (self, CASCADE)
- stage_types (RESTRICT)

Referenced by:

- turns

## Constraints

- sequence_number must be positive
- a stage cannot be its own parent

## Rules

The current stage is never stored — it is derived from the latest stage, turn and dart.

## Design Rationale

A single generic hierarchy with typed stages supports every game structure (sets/legs, rounds, exercise blocks) without per-game stage tables.

Game engines decide which stage types they create; the database stays game-agnostic.

---

# turns

## Purpose

Represents one visit to the oche.

## Ownership

Owned by an exercise stage, thrown by a participant.

## Lifecycle

Created when the visit starts.

`completed_at` is the client-observed end of the visit (from `TurnFact.completedAt`); NULL means the visit never completed. It may legitimately precede `created_at` (persistence time) under batch upload — migration `0015` removed the old ordering check. <!-- 2026-07-13 -->

Immutable after session completion.

## Primary Key

UUIDv7

## Key Columns

- id
- exercise_stage_id
- participant_id
- sequence_number
- total_score
- kept (BOOLEAN NOT NULL DEFAULT false; migration `0051`, comment corrected in `0052`)
- completed_at (nullable)
- created_at

## Relationships

References:

- exercise_stages (CASCADE)
- participants (RESTRICT)

Referenced by:

- darts

## Constraints

- sequence_number must be positive

## Rules

The maximum number of darts per turn is owned by the ruleset, not by a database constraint.

`total_score` is the sum of the visit's **counted dart board scores**: `0` for a void visit (a 501 bust, or a visit in which nothing counted), and never negative. Game-specific scores are derivations over the facts and are never written here — not a Bob's 27 running total, not its full-miss penalty, not Singles Training points, not a 501 remaining score. A penalty that would make the turn total negative is a property of the derivation, not of the visit. <!-- 2026-07-26 -->

`kept` is a fact: the Follow the Leader leader kept the target unchanged without throwing, because every other seat failed it. A kept turn has no darts and `total_score` 0. It is `false` for every other turn, every other game, every turn stored before `0051`, and a client that omits it from the batch. `v_game_replay` exposes it (`0053`) so a replay rebuilds the keep. <!-- 2026-10-29; meaning corrected 2026-10-30 -->

## Design Rationale

`total_score` is a controlled denormalisation: it duplicates the sum of dart scores so recreational sessions can store turn totals **without any dart rows**, and so common queries avoid aggregating darts.

The application is the only writer and keeps `total_score` consistent with dart rows when they exist.

One deliberate exception: a busted 501 visit stores `total_score = 0` while its
dart rows keep their real board scores. Counted and thrown legitimately diverge
there, and that divergence is what makes the bust visible.
<!-- 2026-08-05 -->

---

# darts

## Purpose

Stores individual dart events — the atomic analytical fact.

One row = one thrown dart.

## Ownership

Owned by the turn.

## Lifecycle

Written as thrown.

Immutable after session completion.

## Primary Key

UUIDv7

## Key Columns

- id
- turn_id
- dart_number
- intended_target_number (nullable)
- intended_zone_id (nullable)
- hit_target_number (nullable)
- hit_zone_id (nullable)
- score
- created_at

## Relationships

References:

- turns (CASCADE)
- dart_zones (intended and hit, RESTRICT)

## Constraints

- dart_number must be positive
- score must be zero or positive
- target numbers must be between 1 and 25 when present
- intention consistency: a target number requires a zone
- hit consistency: a target number requires a zone

## Rules

`score` is the **actual board score of the dart thrown** — single *n*, double 2*n*, treble 3*n*, outer bull 25, inner bull 50, miss 0. It is never a game-specific point value. Singles Training's 1/2/3 training points, for example, are derived from `hit_target_number` + `hit_zone_id` at read time and are never stored; storing them would silently corrupt every cross-game aggregation over `score`. <!-- 2026-07-26 -->

Intention is captured per game. Bob's 27 and Doubles Training record a genuine `DOUBLE` intent (`INNER_BULL` on the bull target). **Singles Training records no intention at all** — by deliberate decision, single, double and treble on the current segment are all valid intentional outcomes, so naming a "minimum ring" would fabricate an intent the player never held and corrupt the intended-vs-hit accuracy analysis this pair exists for (D06). Its engine nulls the whole pair — `intendedTargetNumber: null` alongside `intendedZoneKey: null`. Nothing is lost: Singles plays one target per visit in a fixed, configured order, so the intended target is recoverable from the visit index without storing it per dart. <!-- 2026-07-26 -->

A target number may stand without a zone where any ring counts: Snooker Darts stores a called colour (16–20 or the bull) as `intended_target_number` with `intended_zone_id` NULL. Migration `0056` dropped `chk_dart_target_consistency`, so every pairing of the two nullable columns is valid; `chk_intended_target` still bounds the number to 1–25. Ring accuracy (the intended-vs-hit views) reads only darts with an intended zone, so a number-only intent never enters it (D0628). <!-- 2026-12-23 -->

`declared_result_id` (`0057`) stores a result another seat declares for the dart, which the board cannot tell: in Battleship Darts the defender calls each dart a miss, a hit or a hit and sunk, naming the ship, against a fleet kept on paper. It references the seeded `dart_declarations` lookup and is NULL for every other game. The call is a fact, not a derived value: nothing in the dart log can reproduce it ([pending:dart-declared-result]). <!-- 2026-12-23 -->

`dart_picks` (`0058`) holds the board numbers a player picks for a dart after it lands, one row per pick (`pick_number` 1–2, `target_number` 1–20), keyed by a service UUIDv7 and cascading with its dart: in Neighbours a Double's chosen neighbour and the bulls' chosen numbers. Every other game writes no rows. The pick is a fact the board cannot tell; the marks it makes are derived on read. <!-- 2026-12-23 -->

Capture depth follows the session's capture mode:

- RECREATIONAL + QUICK_SCORE — dart rows omitted entirely (turn totals only)
- RECREATIONAL + DETAILED_DARTS — hit-only dart rows (intention pair NULL) <!-- 2026-07-13 -->
- ANALYTICS — every dart stores full intention and result
- ANALYTICS + VISUAL_BOARD — hit target, hit zone, score and landing
  coordinates on every dart; intention only where the ruleset declares one
  <!-- 2026-08-05 -->

### Known limitation — a QUICK_SCORE 501 bust is indistinguishable from a scoreless visit

501 is RECREATIONAL + QUICK_SCORE, so a busted visit and a genuine zero-scoring visit both persist as `turns.total_score = 0` with no dart rows. **The persisted model cannot tell them apart.** Two consequences, stated plainly:

- **Bust rate is not computable at all** — no fact distinguishes the two cases.
- **Checkout percentage undercounts attempts** — a busted checkout attempt is indistinguishable from a visit in which nothing counted, so it never enters the denominator.

Recovering either requires DETAILED_DARTS capture for 501, or a schema revision adding an attempted-score or void-visit fact. Both are open: the capture-mode question is on the deferred list in `DECISIONS.md`. No fix is designed here. <!-- 2026-07-26 -->

**Retired for VISUAL_BOARD sessions (2026-08-05).** A visual 501 visit persists
dart rows carrying their real board scores while `turns.total_score` is 0 for a
bust. Counted zero against thrown non-zero is the fact that distinguishes the
two cases, so bust rate and true checkout percentage are computable for these
sessions. Sessions played under QUICK_SCORE remain unfixable — completed
gameplay is immutable and no coordinate exists to recover.

## Design Rationale

The intention + result pair is the analytical core of the entire platform:

- intended vs hit zone → accuracy
- intended vs hit target → miss direction tendencies
- zone joins → double/treble performance

There is **no multiplier column** — the multiplier is derived from the zone. Storing it would duplicate truth.

`location_x` / `location_y` store the dart's landing point in regulation
millimetres, origin at the bull centre, y increasing downward to match
`dartboard.svg`. They are written together or not at all
(`chk_dart_location_pair`, migration `0017`). A dart with no coordinate in a
VISUAL_BOARD session is a throw whose landing point was never seen — a
bounce-out — and stores `MISS` with score 0. A miss always stores
`hit_target_number` NULL, never the sector it landed in: that column means
"this number was actually hit", and the sector stays recoverable from the
coordinate. <!-- 2026-08-05 -->

---

# Runtime Immutability Boundary

After a session reaches COMPLETED, the following must never change:

- darts
- turns
- stages
- participants
- configuration snapshot
- ruleset reference

Corrections are new records, never updates.
This immutability is application-enforced in the current architecture; the documentation does not assume database-side triggers or workflow enforcement.

Active sessions remain mutable — interrupted turns are completed, stages are appended, scores accumulate.

---


# Runtime Layer Summary

The Runtime Layer is the factual heart of the database.

Its entities:

- form an explicit, non-polymorphic hierarchy
- store actual values, never template references
- support partial capture (recreational) and full capture (analytics)
- become immutable historical truth at completion
- contain everything required for deterministic replay

The Read Model Layer exposes this truth through stable query interfaces.

---

