<!--
status: canonical
scope: database/migrations
read-when: adding migrations, understanding the chain
updated: 2026-12-24
-->

# Database Migration Strategy

> **Version:** 1.8.0
>
> This document defines the migration strategy and operating principles for evolving the PostgreSQL database.
>
> Database changes must be predictable, reviewable and reproducible throughout the lifetime of the application.

---

# Purpose

Migrations are the controlled mechanism for changing the database structure.

They ensure:

- consistent environments
- reproducible database creation
- traceable schema evolution
- safe collaboration
- predictable deployments

The database must always be rebuildable from:

```
Empty database

↓

Migrations

↓

Seeds

↓

Ready application database
```

---

# Migration Principles

Every migration must follow these principles:

- one responsibility per migration
- deterministic execution
- explicit ordering
- reviewable changes
- no hidden side effects

A migration should answer:

> "What database capability does this migration introduce?"

---

# Migration Ownership

Database migrations are the source of truth for:

- tables
- columns
- constraints
- indexes
- views
- database functions
- extensions

Migrations are not the source of truth for:

- runtime data
- user data
- temporary data

---

# Migration Structure

The migration directory follows:

```
database/

├── migrations/
│
│   ├── 0001_extensions.sql
│   ├── 0002_reference_tables.sql
│   ├── 0003_players.sql
│   ├── 0004_templates.sql
│   ├── 0005_runtime_core.sql
│   ├── 0006_runtime_events.sql
│   ├── 0007_constraints.sql
│   ├── 0008_indexes.sql
│   ├── 0009_views.sql
│   ├── 0010_configuration_templates.sql
│   ├── 0011_ordering_and_uniqueness.sql
│   ├── 0012_session_write_idempotency.sql
│   ├── 0013_normalize_read_model_views.sql
│   ├── 0014_dart_analytics_session_scope.sql
│   ├── 0015_time_semantics_constraints.sql
│   ├── 0016_read_model_replay_and_presets.sql
│   ├── 0017_dart_locations.sql
│   ├── 0018_dart_location_read_model.sql
│   ├── 0019_ruleset_version_capabilities.sql
│   ├── 0020_session_capability_fk.sql
│   ├── 0021_player_settings_read_model.sql
│   ├── 0022_player_profile_read_model.sql
│   ├── 0023_owner_scoped_dart_views.sql
│   ├── 0024_double_out_checkout_darts_view.sql
│   ├── 0025_player_visit_facts_view.sql
│   ├── 0026_player_leg_facts_view.sql
│   ├── 0027_exercise_type_reference.sql
│   ├── 0028_template_exercise_types.sql
│   ├── 0029_session_exercise_generalization.sql
│   ├── 0030_activity_configurations.sql
│   ├── 0031_session_exercise_type_not_null.sql
│   ├── 0032_exercise_template_type_not_null.sql
│   ├── 0033_read_model_non_game_sessions.sql
│   ├── 0034_single_active_exercise_sessions.sql
│   ├── 0035_exercise_template_ruleset_version.sql
│   ├── 0036_read_model_view_consumers.sql
│   └── 0037_exercise_configuration_constraint_naming.sql
│
└── seeds/
    ├── 0001_reference_data.sql
    ├── 0002_default_templates.sql
    ├── 0003_game_engine_reference.sql
    ├── 0004_score_training_minutes_preset.sql
    ├── 0005_visual_board_input_mode.sql
    ├── 0006_single_band_dart_zones.sql
    ├── 0007_ruleset_version_capabilities.sql
    ├── 0008_shanghai_game_engine_reference.sql
    ├── 0009_121_game_engine_reference.sql
    ├── 0010_around_the_clock_game_engine_reference.sql
    ├── 0011_one_twenty_one_v2_game_engine_reference.sql
    ├── 0012_shanghai_v2_game_engine_reference.sql
    ├── 0013_singles_training_v2_game_engine_reference.sql
    ├── 0014_exercise_types.sql
    ├── 0015_warm_up_routine.sql
    ├── 0016_switching_double_pattern_exercise_types.sql
    ├── 0017_balanced_training_routine.sql
    ├── 0018_singles_training_v3_game_engine_reference.sql
    ├── 0019_exercise_template_ruleset_versions.sql
    ├── 0020_finishing_default_configuration.sql
    ├── 0021_exercise_template_game_rulesets.sql
    ├── 0022_routine_game_templates.sql
    ├── 0023_target_scoring_exercise_type.sql
    ├── 0025_score_threshold_exercise_type.sql
    ├── 0026_warm_up_advanced_template.sql
    ├── 0027_around_the_clock_v2_game_engine_reference.sql
    ├── 0028_around_the_clock_routine_templates.sql
    ├── 0029_bullseye_checkout_exercise_type.sql
    ├── 0030_bull_up_exercise_type.sql
    └── 0031_remove_default_routines.sql
```

---

# dbmate Format

Migration files executed by `dbmate` must use section markers:

```sql
-- migrate:up
-- DDL statements (no explicit BEGIN/COMMIT)

-- migrate:down
-- structural reverse DDL
```

Rules:

- Every migration requires both `-- migrate:up` and `-- migrate:down`.
- Down blocks reverse structural DDL only (DROP TABLE/VIEW/INDEX/CONSTRAINT).
- Do not wrap sections in `BEGIN`/`COMMIT` — dbmate runs each section in a transaction.
- Header comments and inline documentation are preserved above the markers.

Example:

```sql
-- ============================================================
-- Migration: 0001_extensions.sql
-- ============================================================

-- migrate:up
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;

-- migrate:down
DROP EXTENSION IF EXISTS pg_stat_statements;
```

---

# Migration Naming

A new migration uses a UTC timestamp, which `npm run db:new -- migration <description>` writes:

```
YYYYMMDDHHMMSS_<description>.sql
```

The numbered files `0001`–`0058` are frozen and keep their names.

Examples:

```
0001_extensions.sql

0006_runtime_events.sql

0011_ordering_and_uniqueness.sql
```

Rules:

- never pick a number for a new file
- the header names the file and states its purpose; the file needs no section in this document
- names describe responsibility
- files are never renamed after execution
- previous migrations are never rewritten after execution

Before first deployment, defects in unapplied migrations may be corrected in place. After a migration has been applied to any shared environment, corrections require a new migration.

---

# Migration Order

dbmate applies pending files sorted by name. It reads the version from the text before the first `_`, so every timestamp sorts after `0058`. (2026-12-24, D0650)

Known limit: a file with an older timestamp can reach `main` after a newer one. dbmate still applies it. Production then has the landing order, and a fresh database has the name order. The end result differs only when both files change the same object, for example the same view, constraint or seed row.

Before you merge a migration or seed:

1. Update the branch from `main`.
2. Look for a file on `main` with a later timestamp that changes the same object.
3. If there is one, give your unmerged file a new timestamp and base its content on the file on `main`.

If a shared database has already applied your file, do not rename it. Write a new migration instead. Never add dbmate's `--strict` option: it refuses every older timestamp.

---

# Migration Execution Order

Migrations execute in dependency order.

Current order:

---

## 0001_extensions.sql

Purpose:

Enable required PostgreSQL extensions.

Contains:

- pg_stat_statements

UUIDs are generated by the application, so no UUID extension is required.

---

## 0002_reference_tables.sql

Purpose:

Create controlled application definitions.

Contains:

- game types
- game features and mappings
- statuses
- capture modes
- input modes
- duration types
- participant types
- stage types
- ruleset versions
- dart zones

Lookup tables use SMALLINT identifiers.

Domain-level reference entities (game types, ruleset versions) use UUIDv7.

Reference data itself is inserted through seeds.

---

## 0003_players.sql

Purpose:

Create player-related structures.

Contains:

- players (application profile)
- player_settings (shared primary key)

Authentication remains external.

The database does not store authentication credentials.

---

## 0004_templates.sql

Purpose:

Create reusable definitions.

Contains:

- exercise_templates
- routine_templates
- routine_steps (duration through duration_type_id foreign key)

Templates describe possible future gameplay.

They do not represent historical execution.

---

## 0005_runtime_core.sql

Purpose:

Create runtime session structures.

Contains:

- activities
- exercise_sessions
- exercise_configurations (JSONB snapshot)
- participants
- exercise_stages

This defines active and historical gameplay containers.

---

## 0006_runtime_events.sql

Purpose:

Create gameplay event storage.

Contains:

- turns
- darts (intention + result model)

This is the foundation for:

- replay
- analytics
- progression tracking

The dart is the smallest gameplay event.

---

## 0007_constraints.sql

Purpose:

Add integrity rules.

Contains:

- check constraints
- unique constraints
- domain validation

Constraints ensure invalid states cannot be stored.

Ruleset-owned limits (maximum darts per turn, score caps) are deliberately not enforced here.

---

## 0008_indexes.sql

Purpose:

Add performance optimization.

Indexes are based on:

- query patterns
- expected workload
- measured performance

Indexes should not be created automatically for every column.

---

## 0009_views.sql

Purpose:

Create application-facing read models.

Views provide stable query contracts for the API.

Contains:

- v_active_sessions
- v_session_overview
- v_game_replay
- v_dart_analytics
- v_routine_execution

---

## 0010_configuration_templates.sql

Purpose:

Create reusable configuration presets.

Completes the configuration chain:

```
Template → Snapshot → Runtime Session
```

Contains:

- configuration_templates (JSONB presets, system and user owned)

---

## 0011_ordering_and_uniqueness.sql

Purpose:

Enforce event ordering integrity and lifecycle rules.

Contains:

- unique routine step ordering
- unique stage ordering (partial indexes for root and sibling stages)
- unique turn ordering per participant per stage
- unique dart numbering per turn
- single active session per player per game type (unique partial index)
- removal of 0008 indexes made redundant by the new unique constraints

---

## 0012_session_write_idempotency.sql

Purpose:
Document the schema artifact that backs idempotent batch writes.

Contains:

- session_write_idempotency

Stores persisted outcomes for `POST /api/sessions/:sessionId/events/batch`.

Uniqueness:

- same session + same idempotency key

---

## 0013_normalize_read_model_views.sql

Purpose:

Normalize read-model view columns to one consistent standard.

Contains:

- rewritten v_active_sessions, v_session_overview, v_game_replay, v_dart_analytics, v_routine_execution

Renames implementation-key/label columns to `<concept>_key` / `<concept>_name`, drops internal lookup ids, and adds `ruleset_version_key` to `v_active_sessions`. Behaviour-preserving; never edits `0009`.

---

## 0014_dart_analytics_session_scope.sql

Purpose:

Session-scope the dart analytics read model.

Contains:

- rewritten v_dart_analytics (adds session_id)

Adds `session_id` so `GET /api/sessions/:sessionId/darts` can filter by session through the view; `player_id` retained for future player-global statistics. Behaviour-preserving; never edits `0013`.

---

## 0015_time_semantics_constraints.sql

Purpose:

Align time constraints with the batch write model. <!-- 2026-07-13 -->

Contains:

- drop `chk_turn_completed_after_created` (client-observed `turns.completed_at` legitimately predates row insert under batch upload)
- replace `chk_players_display_name_not_empty` without the dead NULL arm

Doctrine: `created_at` is row persistence time (server clock); gameplay chronology comes from sequence numbers and client-observed timestamps.

---

## 0016_read_model_replay_and_presets.sql

Purpose:

Rebuild replay/overview read models; add the preset read model. <!-- 2026-07-13 -->

Contains:

- rewritten `v_game_replay` (LEFT JOIN darts, `turn_total_score`, `stage_id`/`parent_stage_id` for tree reconstruction)
- rewritten `v_session_overview` (`duration_seconds` floored to integer)
- new `v_configuration_presets` backing `GET /api/configuration-templates`

Never edits `0009`/`0013`/`0014`.

---

## 0017_dart_locations.sql

Purpose:

Capture where a dart landed. <!-- 2026-08-05 -->

Contains:

- `darts.location_x` / `darts.location_y` (`NUMERIC(6, 2)` millimetres, nullable, origin at the bull centre, y increasing downward to match `dartboard.svg`)
- `chk_dart_location_pair` — both coordinates present or both NULL, never one alone
- `fk_player_settings_capture_mode` / `fk_player_settings_input_mode` — the two `player_settings` foreign keys `06-Spec/03-Player-Layer.md` specifies but migration `0003` never created

A dart with no coordinate in a VISUAL_BOARD session is a bounce-out: the landing point was never seen, so it stores `MISS` at score 0 rather than a guessed location.

---

## 0018_dart_location_read_model.sql

Purpose:

Expose dart landing coordinates for spatial analysis. <!-- 2026-08-05 -->

Contains:

- new `v_dart_locations` (session/stage/turn/dart identity, hit + intended target/zone, score, `location_x`, `location_y`, and derived `radius_mm` / `angle_degrees`)

`radius_mm` and `angle_degrees` are plain arithmetic over the stored coordinate only — no board geometry lives in SQL. Miss margin needs a zone centroid, which is board geometry, so it stays out of this view and is derived in the application read layer (`app/src/lib/game/board/miss-margin.module.ts`) from the same `board-geometry.module.ts` the client and Worker classify darts with, so a second copy cannot drift from the classifier. `angle_degrees` is the clockwise bearing from the upward vertical (`0` straight up, `90` straight right), matching the classifier's sector convention.

Never edits `0009`/`0013`/`0014`/`0016`.

---

## 0019_ruleset_version_capabilities.sql

Purpose:

Declare which capture/input mode combinations each ruleset version's engine actually implements. <!-- 2026-08-08 -->

Contains:

- new `ruleset_version_capabilities` (`ruleset_version_id`, `capture_mode_id`, `input_mode_id`, `created_at`)
- `pk_ruleset_version_capabilities` — the composite primary key over all three reference columns, which is what makes `0020`'s composite foreign key referenceable
- `fk_rvc_ruleset_version` / `fk_rvc_capture_mode` / `fk_rvc_input_mode`, all `ON DELETE RESTRICT`

The table ships empty; `seeds/0007_ruleset_version_capabilities.sql` fills it, and `0020` adds the referencing constraint. The three-way split (table → seed → FK) is forced by the apply order — seeds run after migrations, so a single migration could not create the table, populate it, and reference it.

Its `-- migrate:down` is a bare `DROP TABLE IF EXISTS`, which is sound under normal `dbmate rollback` ordering (`0020` unwinds first) but fails if `0019` is rolled back out of band while `fk_sessions_capability` still exists.

---

## 0020_session_capability_fk.sql

Purpose:

Make an undeclared capture/input mode combination physically unstorable. <!-- 2026-08-08 -->

Contains:

- `fk_sessions_capability` — composite foreign key from `exercise_sessions (ruleset_version_id, capture_mode_id, input_mode_id)` to the matching `ruleset_version_capabilities` columns, `ON DELETE RESTRICT`
- a `-- migrate:down` that drops that constraint, so `0019`'s table drop is reachable after a normal rollback

**Apply order — `seeds/0007` must run before this migration:**

```
db:migrate   # expected to STOP at 0020 on a populated database
db:seed      # 0007 fills the capability table
db:migrate   # 0020 and 0021 now apply
```

`db:migrate` is `dbmate up`, which takes no target version and applies every pending migration in one run — it cannot be told to stop at `0019`. On a populated database it commits `0019` and then fails at `0020`, because the capability table is still empty. That failure is the expected first step, not a broken migration: seed, then re-run. On an empty `exercise_sessions` the first run applies everything without stopping, so the behaviour is data-dependent.

Applying `0020` against a populated database whose sessions use a combination `0007` does not declare fails on constraint validation. `database/verification/0007_capability_seed_checks.sql` check 3 (zero undeclared `exercise_sessions`) is the precondition to run first; read its `undeclared`/`total` detail rather than only the summary line, since an empty `exercise_sessions` passes it trivially.

The database-side guarantee this constraint provides is the mirror of the code-side one in `app/src/lib/game/rulesets/capabilities.ts`; the two are kept in step by a parity test and by `database/verification/0007_capability_seed_checks.sql`.

---

## 0021_player_settings_read_model.sql

Purpose:

Expose player mode preferences as implementation keys rather than lookup ids. <!-- 2026-08-08 -->

Contains:

- new `v_player_settings` (`player_id`, `default_capture_mode_key`, `default_input_mode_key`, `updated_at`)

Both lookup joins are `LEFT JOIN`: `player_settings.default_capture_mode_id` and `default_input_mode_id` are nullable, and an `INNER JOIN` would drop the row entirely instead of returning NULL keys. A player with no settings row has no row here at all — the service applies the `RECREATIONAL` + `QUICK_SCORE` defaults and creates the row lazily on first write. No backfill runs.

Never edits `0009`/`0013`/`0014`/`0016`/`0018`.

---

## 0022_player_profile_read_model.sql

Purpose:

Let a player configure their display name and darts equipment; expose both as a read model. <!-- 2026-08-15 -->

Contains:

- `players.darts_description` (`TEXT`, nullable) and `players.darts_weight_grams` (`SMALLINT`, nullable)
- `chk_players_darts_description_not_empty` / `chk_players_darts_weight_grams_range` (1-100)
- new `v_player_profile` (`player_id`, `display_name`, `darts_description`, `darts_weight_grams`, `updated_at`)

`display_name` already existed (migration `0003`); this migration only adds its write path (`GET`/`PATCH /api/players/me`) at the application layer — no column change to `display_name` itself.

Never edits `0003`/`0009`/`0013`/`0014`/`0016`/`0018`/`0021`.

---

## 0023_owner_scoped_dart_views.sql

Purpose:

Restrict the two dart analytics views to the session owner's own participant. <!-- 2026-08-21 -->

Contains:

- rewritten `v_dart_analytics` and `v_dart_locations`: each gains `JOIN participants p ON p.id = t.participant_id` and `AND p.player_id = es.player_id`

Guest participants throw into the same `turns`/`darts` tables as the owning player, and both views project `es.player_id`. Without the filter a guest's darts counted as the owner's in every accuracy read. Behaviour-preserving for every existing session: a single-participant session has exactly one participant, the PLAYER whose `player_id` equals `es.player_id`.

`v_game_replay` is deliberately NOT filtered — it exists to replay a session as it was played, every participant included.

Never edits `0009`/`0013`/`0014`/`0018`.

---

## 0024_double_out_checkout_darts_view.sql

Purpose:

Expose the per-dart facts a double-attempt accuracy read needs, outside the live in-session read. <!-- 2026-09-05 -->

Contains:

- new `v_double_out_checkout_darts` (`session_id`, `player_id`, `stage_id`, `turn_sequence`, `dart_number`, `hit_target_number`, `hit_zone_key`, `score`, `prior_scored_in_stage`)

`prior_scored_in_stage` is a running `SUM(d.score)` window over `(stage_id, participant_id)`, ordered by `(turn_sequence, dart_number)`, excluding the current row — not the remaining score itself. Remaining resets per `LEG` to the session's `starting_score`, which lives in `exercise_configurations`' JSONB snapshot, so the application read layer adds it. `0036` later reverses that split and projects `starting_score` on the view.

Scoped to 501 `VISUAL_BOARD` only. TUOD and 121's remaining-before-a-dart depends on a ladder fold (finish bonus / miss penalty escalation), which is engine logic and forbidden in a view by `05-Views/00-Overview.md`.

Owner-scoped the same way as `0023`: `JOIN participants p` with `p.player_id = es.player_id`.

Never edits `0009`/`0013`/`0014`/`0018`/`0023`.

---

## 0025_player_visit_facts_view.sql

Purpose:

Expose one row per completed turn, every game type and capture mode, for career-wide turn-level statistics. <!-- 2026-09-06 -->

Contains:

- new `v_player_visit_facts` (`session_id`, `player_id`, `game_type_key`, `stage_id`, `stage_type_key`, `turn_sequence`, `total_score`, `completed_at`, `dart_count`, `configured_max_darts_per_turn`)

`dart_count` is the real `COUNT(d.id)` for the turn — `0` for a `QUICK_SCORE` turn, where no dart rows are ever written. `configured_max_darts_per_turn` is `(ec.configuration ->> 'max_darts_per_turn')::int`, exposed as a raw fact so the read layer picks its own approximation rather than the view guessing. This is the precedent `0036` cites when it adds `starting_score` to `0024`'s view.

Only completed turns (`t.completed_at IS NOT NULL`): an open visit carries a running total, not a result.

Owner-scoped like `0023`/`0024`.

Never edits `0009`/`0013`/`0014`/`0018`/`0023`/`0024`.

---

## 0026_player_leg_facts_view.sql

Purpose:

Expose total real darts thrown per leg, for leg-level statistics that must not approximate. <!-- 2026-09-06 -->

Contains:

- new `v_player_leg_facts` (`session_id`, `player_id`, `game_type_key`, `stage_id`, `total_darts_in_leg`)

A leg appears only when every one of the owning participant's completed turns in it has at least one real dart row (`HAVING bool_and(lt.dart_count > 0)`). A `QUICK_SCORE` leg's real per-turn dart count is unknown — a checkout or bust can resolve on any dart — so the view narrows the population rather than reporting a count that looks exact and isn't. Same precedent as `v_dart_analytics`' "both intended target and zone present" filter.

`LEG` is the only stage type here; X01 games (501/121/TUOD) are the only game types that create one.

Never edits `0009`/`0013`/`0014`/`0018`/`0023`/`0024`/`0025`.

---

## 0027_exercise_type_reference.sql

Purpose:

Introduce the exercise-type catalog and its ruleset versions, so `GAME` becomes one exercise type among many rather than a layer above them. <!-- 2026-09-10 -->

Contains:

- new `exercise_types` (`id`, `implementation_key`, `name`, `description`, `is_published`, `created_at`, `updated_at`) with `uq_exercise_types_implementation_key`
- new `exercise_ruleset_versions` (`id`, `exercise_type_id`, `implementation_key`, `version_number`, `description`, `created_at`) with `uq_exercise_ruleset_versions_implementation_key` and `fk_exercise_ruleset_versions_type` (`ON DELETE RESTRICT`)

UUID primary keys, not SMALLINT: this is a growing catalog, structurally identical to `game_types` — each new exercise type ships its own ruleset, engine and configuration schema.

`exercise_ruleset_versions` is a separate table rather than a discriminator on `ruleset_versions` because a game-backed exercise holds an exercise ruleset and a game ruleset at the same time, and one column cannot carry both.

Both tables ship empty; `seeds/0014_exercise_types.sql` fills them.

---

## 0028_template_exercise_types.sql

Purpose:

Let the template layer describe a non-game exercise, and let a routine step carry its own configuration. <!-- 2026-09-10 -->

Contains:

- `exercise_templates.exercise_type_id` (`UUID`, nullable here) and `exercise_templates.default_configuration` (`JSONB`)
- `exercise_templates.game_type_id` relaxed to nullable, its `RESTRICT` foreign key kept
- `fk_exercise_templates_exercise_type` (`ON DELETE RESTRICT`)
- `routine_steps.configuration` (`JSONB`) — the Routine Exercise Configuration of `09-Training/01-Routines.md`

Duration stays in its own `routine_steps` columns rather than moving into the JSONB, because it is structural and queried.

**Apply order — `seeds/0014` must run before `0032`:** `routine_steps` was empty in production, but `exercise_templates` was not (`seeds/0002` ships four rows). `exercise_type_id` is therefore nullable here and promoted to `NOT NULL` by `0032`, the same three-step shape `0019`/`0020` and `0029`/`0031` use:

```
db:migrate   # through 0031
db:seed      # 0014 backfills every existing template to GAME
db:migrate   # 0032
```

---

## 0029_session_exercise_generalization.sql

Purpose:

Let an exercise session record a non-game exercise. <!-- 2026-09-10 -->

Contains:

- `exercise_sessions.exercise_type_id`, `exercise_ruleset_version_id` (both `UUID`, nullable here) and `routine_step_sequence_number` (`INTEGER`)
- `game_type_id`, `ruleset_version_id`, `capture_mode_id`, `input_mode_id` all relaxed to nullable
- `fk_exercise_sessions_exercise_type` / `fk_exercise_sessions_exercise_ruleset_version`, both `ON DELETE RESTRICT`
- `chk_exercise_sessions_game_pair` — `(game_type_id IS NULL) = (ruleset_version_id IS NULL)`
- `chk_exercise_sessions_capture_pair` — `(capture_mode_id IS NULL) = (input_mode_id IS NULL)`

The two CHECKs are independent: a game binding is all-or-nothing, and dart capture is all-or-nothing and independent of it, because `SWITCHING` takes dart observations with no game engine. Neither names a specific exercise type — a literal id in DDL would need revisiting for every new type, so type-to-column consistency is a service-layer rule.

`fk_sessions_capability` (`0020`) is deliberately left in place: it is `MATCH SIMPLE`, so a row with NULL in any of its three columns satisfies it trivially.

`routine_step_sequence_number` indexes into `activity_configurations` (`0030`) and carries no foreign key, because a runtime row may not reference a template.

`exercise_type_id` is promoted to `NOT NULL` by `0031` after `seeds/0014` backfills: `db:migrate` (through `0030`) → `db:seed` → `db:migrate` (`0031`).

Relaxing these four columns to nullable is what left the read model's INNER JOINs deleting whole rows, fixed later by `0033`, and what silently disabled `uq_sessions_single_active`, fixed later by `0034`.

---

## 0030_activity_configurations.sql

Purpose:

Record which routine a training actually ran. <!-- 2026-09-10 -->

Contains:

- new `activity_configurations` (`id`, `activity_id`, `configuration` JSONB, `created_at`) with `uq_activity_configurations_activity` and `fk_activity_configurations_activity` (`ON DELETE CASCADE`)

The Resolved Training Configuration: routine name plus its ordered, resolved step list, snapshotted at training start. A snapshot, not a foreign key, because no runtime table may reference a template — editing or deleting a routine can never alter historical training. Mirrors `exercise_configurations` one level up.

`0037` later renames `exercise_configurations`' two constraints onto the naming convention this table already follows.

---

## 0031_session_exercise_type_not_null.sql

Purpose:

Promote `exercise_sessions.exercise_type_id` to `NOT NULL`. <!-- 2026-09-10 -->

Contains:

- `ALTER TABLE exercise_sessions ALTER COLUMN exercise_type_id SET NOT NULL`

**Prerequisite — `seeds/0014` must have run first.** Seeds run after migrations in the standard flow, which is why this is separated from `0029`. Applying it against a database with an unbackfilled row fails on constraint validation.

---

## 0032_exercise_template_type_not_null.sql

Purpose:

Promote `exercise_templates.exercise_type_id` to `NOT NULL`. <!-- 2026-09-11 -->

Contains:

- `ALTER TABLE exercise_templates ALTER COLUMN exercise_type_id SET NOT NULL`

**Prerequisite — `seeds/0014` must have run first**, for the same reason as `0031`; this is the promotion half of `0028`.

`0036` relies on this column being `NOT NULL` when it INNER JOINs `exercise_types` in `v_routine_execution`.

---

## 0033_read_model_non_game_sessions.sql

Purpose:

Let the read model see a session with no game bound to it. <!-- 2026-09-16 -->

Contains:

- rewritten `v_active_sessions` (`game_types`, `ruleset_versions`, `capture_modes`, `input_modes` become `LEFT JOIN`s)
- rewritten `v_session_overview` (`game_types`, `capture_modes`)
- rewritten `v_dart_analytics` and `v_dart_locations` (`game_types`; `input_modes` in the latter)
- rewritten `v_player_visit_facts`, `v_player_leg_facts` and `v_routine_execution` (`game_types`)

`0028`/`0029` made those foreign keys nullable so a non-game exercise could be recorded, but no view was generalised with them — an INNER JOIN deleted the whole row rather than returning NULL keys, so training gameplay was written to `turns`/`darts` and readable by nothing. The `*_key`/`*_name` columns those joins feed are nullable from here on (D284).

`v_configuration_presets` and `v_double_out_checkout_darts` are deliberately untouched: `configuration_templates.game_type_id` is still `NOT NULL`, and `v_double_out_checkout_darts` filters to 501 `VISUAL_BOARD` in its own WHERE clause, which no non-game session can satisfy. `v_game_replay` has no `game_types` join at all.

Never edits `0013`/`0016`/`0023`/`0025`/`0026`.

---

## 0034_single_active_exercise_sessions.sql

Purpose:

Make `uq_sessions_single_active` cover non-game sessions. <!-- 2026-09-17 -->

Contains:

- a backfill closing rows that already violate the new index — newest `started_at` per key kept, the rest set to `ABANDONED` with `completed_at = NOW()`
- rewritten `uq_sessions_single_active`: unique on `(player_id, COALESCE(game_type_id, exercise_type_id))` where `completed_at IS NULL`

`0011`'s index keyed on `(player_id, game_type_id)`, and `0029` made `game_type_id` nullable. Postgres treats every NULL as distinct, so from `0029` onward the index stopped constraining `WARM_UP`, `SWITCHING` and `DOUBLE_PATTERN` sessions at all: a retried step start inserted a second ACTIVE row with no database-level signal (issue #310).

A game session keys on its game type exactly as before; a non-game session keys on its exercise type. Both columns are `UUID`, so the expression is type-stable and no literal id appears in DDL (`0029`'s rule).

The backfill is not reversed by `migrate:down` — a status transition is a fact, and `0011`'s index is satisfied by the closed rows either way.

Never edits `0011`/`0029`.

---

## 0035_exercise_template_ruleset_version.sql

Purpose:

Let an exercise template pin the exercise ruleset version it was written against. <!-- 2026-09-17 -->

Contains:

- `uq_exercise_ruleset_versions_type_id` — `UNIQUE (exercise_type_id, id)`, a referenceable target only; the pair is already unique by way of the primary key
- `exercise_templates.exercise_ruleset_version_id` (`UUID`, nullable, and staying so)
- `fk_exercise_templates_ruleset_version` — composite FK on `(exercise_type_id, exercise_ruleset_version_id)`, `ON DELETE RESTRICT`

`findRoutineTemplateSteps` joined `exercise_ruleset_versions` on `exercise_type_id` alone, with no version predicate (issue #338) — unambiguous only by accident, since exactly one version exists per type today. A second seeded version of any type would fan the join out: duplicated steps in a routine, and a session pinned to whichever version row order surfaced. Not an error, just wrong.

The version belongs on `exercise_templates`, not `routine_steps`: `default_configuration` and the ruleset version defining its shape must agree, and both are the template's.

The composite FK is the same shape as `fk_sessions_capability` (`0020`) and stops a template pinning a version of a different exercise type.

The column stays nullable because a `GAME` template pins a game ruleset version on its session and has no exercise ruleset at all; `MATCH SIMPLE` skips validation when either column is NULL. "A non-game template must pin a version" is enforced in `startTraining`, not by a CHECK that would hardcode game-backed ⇔ no-exercise-ruleset into the schema.

No prerequisite to apply — existing rows take NULL. `seeds/0019_exercise_template_ruleset_versions.sql` backfills the system templates and must run before a routine using them can start.

---

## 0036_read_model_view_consumers.sql

Purpose:

Make two read-model views serve the reads that actually run, so the application stops going around them. <!-- 2026-09-17 -->

Contains:

- rewritten `v_double_out_checkout_darts`: adds `starting_score` — `(ec.configuration ->> 'starting_score')::int` over a `LEFT JOIN exercise_configurations`
- rewritten `v_routine_execution`: adds `is_system_template`, `exercise_type_key`, `exercise_ruleset_version_key`, `default_configuration`, `step_configuration`

The statistics read needed `starting_score` to turn `prior_scored_in_stage` into remaining-before-dart, and no view exposed it, so `findStartingScores` selected `exercise_configurations.configuration` directly — against the view-backed read contract (issue #342). `0024` justified leaving it out to keep the view "a plain arithmetic projection, never a JSONB-parsing one"; `0025` overtook that one migration later by projecting `max_darts_per_turn`. This follows `0025`. The join cannot fan out — the unique constraint on `exercise_configurations.exercise_session_id` (`uq_exercise_configuration_session` at the time, renamed by `0037`) allows at most one row per session — and a session with no configuration yields NULL, which the read layer treats as `0`.

`v_routine_execution` had zero consumers: `training-session.repository.ts` re-implemented the same read against the base tables, because the view exposed none of the columns a step resolves from (issue #344). `0033` had fixed that view's `game_types` join, but nothing consumed the result. `exercise_types` is INNER JOINed (`exercise_type_id` is `NOT NULL` since `0032`); `exercise_ruleset_versions` is LEFT JOINed on `0035`'s pin, since a `GAME` template pins none.

Both views are dropped and recreated rather than `CREATE OR REPLACE`d, because column order changes. Neither drops an existing column, so no consumer breaks.

Never edits `0024`/`0033`.

---

## 0037_exercise_configuration_constraint_naming.sql

Purpose:

Rename `exercise_configurations`' two constraints onto the repo's `uq_<table>_<column>` convention. <!-- 2026-09-18 -->

Contains:

- `uq_exercise_configuration_session` → `uq_exercise_configurations_exercise_session`
- `fk_exercise_configuration_session` → `fk_exercise_configurations_exercise_session`

Matches the convention `activity_configurations` (`0030`), `exercise_types` and `exercise_ruleset_versions` (`0027`) already follow. `RENAME CONSTRAINT` is metadata-only — no table rewrite, no row read or written — and fully reversible: `migrate:down` restores both original names. Nothing in `app/src` queries either name; the only reference is drizzle's generated `app/src/db/schema.ts`.

---

## 0038_custom_routines.sql

Purpose:

Make player-authored routines representable and bounded (D305, D306, D321). <!-- 2026-09-19 -->

Contains:

- `chk_routine_templates_player_ownership`: a system routine has no owner, a user routine always has one
- `fn_routine_templates_duration_bounds()` plus two deferred constraint triggers, `trg_routine_steps_duration_bounds` (on `routine_steps`) and `trg_routine_templates_duration_bounds` (on `routine_templates`, catching a user routine created with zero steps): the sum of a user routine's `MINUTES` steps must be 30-60, checked once at commit; system routines are exempt, so the seeded 5-minute Warm-Up stays valid
- `v_routine_execution` recreated (the `0036` shape) with `player_id`, `routine_description` and `exercise_description`
- `v_exercise_template_catalog`: the system exercise templates a routine step can be built from, with `has_default_configuration` marking one the builder must not offer

The trigger function picks the row it reads by `TG_OP`, never by `COALESCE(NEW, OLD)`: `NEW` is *unassigned* on a `DELETE`, so reading it raises `42804` before `COALESCE` could fall through to `OLD` (D335). A `routine_steps` `DELETE` reads `OLD.routine_template_id`, an `INSERT` reads `NEW.routine_template_id`, and an `UPDATE` that moves a step to a different routine re-checks both parents; on `routine_templates` the row is `NEW.id`. A routine deleted in the same transaction as its steps leaves no parent row to find, and the function returns before summing. <!-- 2026-09-19 --> `database/seeds/0020_finishing_default_configuration.sql` backfills the Finishing (TUOD) template's `default_configuration` from Balanced Training's own step override, so a user step referencing it does not resolve to `{}`. `database/verification/0038_custom_routine_checks.sql` (11 checks) is what proves the CHECK, both triggers and both views land, once a human runs it against a live database.

Never edits `0004`/`0011`/`0036`.

---

## 0039_x01_checkout_darts_view.sql

Purpose:

Swap `v_double_out_checkout_darts` for `v_x01_checkout_darts`: per-dart facts for the three X01 ladders (501, TUOD, 121) under `VISUAL_BOARD` capture, with no running totals (D338). <!-- 2026-09-19 -->

Contains:

- `v_double_out_checkout_darts` dropped
- new `v_x01_checkout_darts` — the counted turn total, the dart, the stage tree, the session's configuration snapshot and its ruleset version; scoped to the session's owning participant, mirroring `0023`; the configuration join is `LEFT` and cannot fan out

The replaced view projected a running `SUM(d.score)` as the leg's prior score. A busted visit stores `turns.total_score = 0` while keeping its darts' real board scores — deliberate, it is what makes bust rate computable — so the sum overstated the leg's counted score and moved every later dart onto a remaining the player was never on. The new view exposes facts only; the application read layer folds them through the same checkout-visits builder the live result modals use, so remaining-before-dart has one definition. TUOD's and 121's ladders (`finishBonus`/`missPenalty` escalation) are game-engine logic a view must not hold, which is why they could not join 501 until the fold moved into the app.

`migrate:down` drops the new view and recreates `0036`'s definition of the old one. `database/verification/0039_x01_checkout_darts_view_checks.sql` (9 checks) proves it.

Never edits `0024`/`0036`.

---

## 0040_exercise_template_game_ruleset.sql

Purpose:

Let a GAME exercise template pin the game ruleset version its `default_configuration` was written against — the game-side mirror of `0035`. <!-- 2026-09-20 -->

Contains:

- `uq_ruleset_versions_game_type_id` — `UNIQUE (game_type_id, id)`, a referenceable target only; the pair is already unique by way of the primary key
- `exercise_templates.game_ruleset_version_id` (`UUID`, nullable, and staying so)
- `fk_exercise_templates_game_ruleset_version` — composite FK on `(game_type_id, game_ruleset_version_id)`, `ON DELETE RESTRICT`
- `chk_exercise_templates_game_ruleset_pair` — `game_ruleset_version_id IS NULL OR game_type_id IS NOT NULL`: a pin names its game, and a GAME template that pins nothing stays legal
- `v_routine_execution` and `v_exercise_template_catalog` recreated (the `0038` shape) with `game_ruleset_version_key` (LEFT JOIN, additive)

Until this migration, `startGameStep` hardcoded TUOD/`TUOD_V1`, so a second GAME template could not be seeded at all (issue #378's deploy-order constraint is exactly what motivated seeding the first one, Finishing, through a backfill rather than a literal column default). The foreign key is composite, mirroring `0035`'s exercise-ruleset pin, so a template cannot pin another game's ruleset version.

The CHECK runs one way only — a pin names its game; a game need not carry a pin — and is added validated, needing no `NOT VALID` staging. A both-or-neither pair would be wrong rather than merely inconvenient: `seeds/0002` inserts `501 Match`, `Singles Accuracy` and the rest with a `game_type_id` and no version, because only a game with a native timed mode is routine-eligible at all (D340), and those templates are permanent. `NOT VALID` would not have saved it either — it grandfathers rows already present, and a seed run against a fresh database INSERTs these rows rather than inheriting them, which is exactly how the deploy rehearsal caught it. What refuses an unpinned game at routine time is `routineGameStepHook`, not this constraint (D339).

Both views are dropped and recreated rather than `CREATE OR REPLACE`d, matching `0036`/`0038`'s precedent for a column-order change. Neither drops an existing column, so no consumer breaks.

Never edits `0004`/`0011`/`0035`/`0036`/`0038`.

---

## 0041_training_schedules.sql

Purpose:

Named, swappable weekly schedules: one routine (or rest) per ISO weekday, at most one active schedule per player. <!-- 2026-09-20 -->

Contains:

- new `training_schedules` (`id`, `player_id`, `name`, `is_active`, `created_at`, `updated_at`) with `chk_training_schedules_name_not_empty` and `fk_training_schedules_player` (`ON DELETE CASCADE`)
- `uq_training_schedules_player_active` — partial unique index on `player_id` `WHERE is_active`, the "one active schedule per player" guard
- new `training_schedule_days` (`id`, `training_schedule_id`, `day_of_week`, `routine_template_id`, `created_at`) with `fk_training_schedule_days_training_schedule` (`ON DELETE CASCADE`), `fk_training_schedule_days_routine_template` (`ON DELETE RESTRICT`), `chk_training_schedule_days_day_of_week` (`BETWEEN 1 AND 7`) and `uq_training_schedule_days_training_schedule_day_of_week`
- new `v_training_schedules` (schedule_id, player_id, name, is_active, updated_at, day_count — `count(*)::int`, cast for the same reason `routine_minutes` is: an uncast `bigint` reads back from node-postgres as a string, issue #538/D344) and `v_training_schedule_days` (schedule_id, player_id, schedule_name, is_active, day_of_week, routine_template_id, routine_name, routine_minutes)

Both tables are Template-layer: mutable, owned, never referenced by runtime tables. Rest is the absence of a row, not a `NULL` routine — one representation. `day_of_week` is a `SMALLINT` with a `CHECK`, a deliberate exception to Pattern 12 (lookup tables): the ISO weekday is a universal constant with nothing to name or grow (D342). The routine foreign key is `RESTRICT` so deleting a scheduled routine fails loudly; `app/src/services/routine.service.ts`'s `deleteRoutine` maps the `23503` on `fk_training_schedule_days_routine_template` to `VALIDATION_FAILED { reason: "routine in use", scheduleIds }` rather than a silent `SET NULL` turning a training day into rest unnoticed (D342). "One active per player" is a partial unique index, no pointer column on `players`.

`v_training_schedule_days.routine_minutes` sums the routine's `MINUTES` steps the same way `v_routine_execution` resolves duration — plain arithmetic over stored facts, no engine logic in the view.

Applied to the Neon dev branch on 2026-09-20, and `database/verification/0041_training_schedule_checks.sql` ran against it: ALL 9 CHECKS PASSED (one-active-per-player, both `day_of_week` bounds, duplicate weekday, routine-delete RESTRICT, both cascades, `routine_minutes`, `day_count`). <!-- 2026-09-20 -->

Never edits `0004`/`0011`/`0038`/`0040`.

---

## 0042_training_completions_view.sql

Purpose:

Read model for "has today's scheduled routine been trained": one row per `COMPLETED` training activity with the routine it ran. <!-- 2026-09-22 -->

Contains:

- new `v_training_completions` (activity_id, player_id, routine_template_id, routine_name, completed_at) — `activities` joined to its `activity_configurations` snapshot (0030) and `game_statuses`, filtered to `implementation_key = 'COMPLETED'`

The routine id and name are read from the snapshot JSON, never a template FK, so editing or deleting a routine never rewrites history. The view is day-agnostic: "today" is the player's local day, so the caller filters `completed_at` by an instant (`GET /api/training-sessions/completed?since=`).

View-only; no table, column or constraint changes. Applied; `database/verification/0042_training_completions_view_checks.sql` proves it. <!-- 2026-09-22 -->

Never edits `0005`/`0030`.

---

## 0043_stats_base_views.sql

Purpose:

Base fact views for the detailed statistics pages (`10-Statistics/00-Overview.md` §10, D364). <!-- 2026-09-26 -->

Contains:

- new `v_stats_session_facts` — one row per `COMPLETED` or `ABANDONED` game session, owner-scoped; turn, dart and score counts are rule-free reductions over the owning participant's turns and darts, in separate `LATERAL` subqueries so neither fans the other out; `context_key` is derived (`ROUTINE` when the session's activity has an `activity_configurations` row, else `STANDALONE`), never stored
- new `v_stats_dart_facts` — one row per `VISUAL_BOARD` dart with coordinates, owner-scoped, carrying the session columns every board and intent section filters on
- `idx_exercise_sessions_player_game_completed` — the date-range entry point every statistics query takes

`COUNT`/`SUM` are cast to `integer` so node-postgres does not deliver `NUMERIC` strings. A training exercise session (`NULL` `game_type_id`) and an `ACTIVE` session appear in neither view.

Applied to production by the green `deploy` run on the merge to `main`, 2026-09-26 (D367). `database/verification/0043_stats_base_views_checks.sql` proves the owner-scoping, the `context_key` derivation and the absent rows.

Never edits `0023`/`0033`/`0039`.

---

## 0044_replay_view_coordinates.sql

Purpose:

Let a replay reader resolve which participant a turn belongs to and where each dart landed. <!-- 2026-09-27 -->

Contains:

- rewritten `v_game_replay` (`CREATE OR REPLACE`): adds `participant_id`, `participant_type_key` (new `JOIN participant_types pt ON pt.id = p.participant_type_id`), `location_x`, `location_y`

Widened in place rather than adding a sibling view: nothing in `app/` reads `v_game_replay` yet, and `0023`'s verification counts this view's rows for a session to prove it stays deliberately unfiltered by participant — a widening keeps that row count exact, a sibling view would never exercise it. `participant_type_id` is a NOT NULL foreign key to a single lookup row, so the new join adds no fan-out; `location_x`/`location_y` are darts' own columns (`0017`), already reached by `0016`'s LEFT JOIN to `darts` — the widening reads them, it does not add a join. No `context_key`: that is a session fact, derived once in `v_stats_session_facts` (`0043`), not a per-turn/per-dart fact this view has any business repeating.

`CREATE OR REPLACE VIEW` cannot drop columns, so the four new columns land after the existing 15 and none is dropped or reordered; `migrate:down` instead drops the view and recreates `0016`'s definition verbatim.

View-only; no table, column or constraint changes. Applied; `database/verification/0044_replay_view_coordinates_checks.sql` proves it. <!-- 2026-09-27 -->

Never edits `0009`/`0013`/`0016`.

---

## 0045_stats_routine_views.sql

Purpose:

Routine fact views for the detailed statistics pages (`10-Statistics/00-Overview.md` §8, §10), deriving routine and step identity from the `activity_configurations` snapshot rather than a routine template, so editing or deleting a template can never alter historical statistics. <!-- 2026-09-28 -->

Contains:

- new `v_stats_routine_run_facts` — one row per `COMPLETED`/`ABANDONED` training activity that has an `activity_configurations` row: `routine_key` (the snapshot's `routineTemplateId`, or `'name-' || md5(routineName)` when absent), `step_count` read from the snapshot's own step array, `steps_started`/`steps_completed` counted from the activity's actual step sessions, and a rule-free owner-scoped `dart_count` across every step session
- new `v_stats_routine_step_facts` — one row per `COMPLETED`/`ABANDONED` routine step session whose `routine_step_sequence_number` resolves a snapshot element by that field (never array position): `step_fingerprint` (`md5` of the matched element with `sequenceNumber` removed) and `step_key` (`<sequence_number>-<step_fingerprint>`), plus rule-free owner-scoped `turn_count`/`counted_score`/`dart_count`

The snapshot element is matched with a `LEFT JOIN LATERAL` requiring `jsonb_typeof(e -> 'sequenceNumber') = 'number'` in addition to the text-equal match on `routine_step_sequence_number` — a missing, string (`"2"`), or non-integer (`2.5`) `sequenceNumber` therefore never matches, even when it would otherwise line up by array position (verified live: `database/verification/0045_stats_routine_views_checks.sql` check 10). `step_fingerprint` excludes `sequenceNumber` from its hash, so identical step content at two different positions shares one fingerprint but gets two different `step_key` values; two runs whose step differs only in configuration get two distinct `step_key` values, and two identical runs collapse to one.

View-only; no table, column or constraint changes. Applied; `database/verification/0045_stats_routine_views_checks.sql` proves it. <!-- 2026-09-28 -->

Never edits `0002`/`0005`/`0006`/`0027`/`0030`.

---

## 0046_replay_stages_view.sql

Purpose:

Stage-grain read model for the replay's stage tree, so a parent stage with no turns of its own (SET -> LEG, turns only on legs) still has a row and its children never name a parent missing from the list (#639). <!-- 2026-10-03 -->

Contains:

- new `v_replay_stages` — one row per exercise stage of a session, turns or not: `session_id`, `player_id`, `stage_id`, `parent_stage_id`, `stage_sequence`, `stage_type_key`; owner-scoped through `exercise_sessions`, callers filter by `player_id` and `session_id`

`v_game_replay` is unchanged and keeps serving turn and dart rows.

View-only; no table, column or constraint changes. Applied; `database/verification/0046_replay_stages_view_checks.sql` proves it (D377). <!-- 2026-10-03 -->

Never edits `0016`/`0044`.

---

## 0047_catalog_tags.sql

Purpose:

Make catalog tags real data (they lived only in `docs/game-rules/**` `## Tags` tables, D461) and give each exercise template a difficulty, for the game/exercise cards. <!-- 2026-10-19 -->

Contains:

- new lookups `tag_axes`, `tag_contexts` (`STANDALONE`, `ROUTINE_STEP`) and `tags` (`uq_tags_axis_implementation_key`, `uq_tags_axis_sort_order`, `fk_tags_tag_axis`), SMALLINT ids written by the generated seed `0042_catalog_tags.sql`; no `cardinality` column on `tag_axes` (the generator and its gate enforce "exactly one")
- new typed link tables `game_type_tags` (PK `game_type_id`, `tag_context_id`, `tag_id`) and `exercise_type_tags` (PK `exercise_type_id`, `tag_id`), CASCADE from the type, RESTRICT from `tags`/`tag_contexts`, each with a partial unique index (`uq_game_type_tags_primary`, `uq_exercise_type_tags_primary`) allowing one primary tag per type (and context)
- `exercise_templates.difficulty_tag_id SMALLINT NULL` + `fk_exercise_templates_difficulty_tag` → `tags` (RESTRICT), hand-set by seed `0043_exercise_template_difficulty.sql`
- new `v_catalog_tags` (`entity_kind`, `type_key`, `context_key`, `axis_key`, `tag_key`, `tag_name`, `is_primary`, `sort_order`, `axis_rank` = rank among all tags of the axis; keys only)
- `v_exercise_template_catalog` (`CREATE OR REPLACE`) appends `exercise_type_name`, `game_type_name`, `difficulty_level` (1–4: template's tag, else the owning type's single routine-step Difficulty, else NULL), `exercise_type_description` and `game_type_description` (the type descriptions the picker card blurb reads); existing columns unchanged

No column defaults: the generated seed writes ids and `created_at`/`updated_at = now()` explicitly. `uq_tags_axis_sort_order` keeps the difficulty rank (`row_number()` by `sort_order, id`) deterministic. `migrate:down` restores the `0040` definition of `v_exercise_template_catalog` and drops everything in reverse. Applied. <!-- 2026-10-19 -->

---

## 0048_erase_switching_target_scoring.sql

Purpose:

Erase the `SWITCHING_TARGET_SCORING` exercise type, merged into `SWITCHING`, and every row descending from it, from databases where seed `0024` has already run. The chain's one data-only migration (D472). <!-- 2026-10-20 -->

Contains:

- no schema change: one `DO` block whose statements all select by `implementation_key = 'SWITCHING_TARGET_SCORING'`, never by a hard-coded row id, and each report their `ROW_COUNT` with `RAISE NOTICE`. The block returns early with a notice when the type is absent, so a replay and a fresh chain build are no-ops
- deletes in dependency order: `darts`, then `turns` of the type's sessions (explicit, because `fk_turn_participant` is RESTRICT and participants cascade from the session), the `exercise_sessions` themselves (configurations, stages, participants and idempotency rows cascade), the `routine_steps` naming the type's template, then `exercise_type_tags`, `exercise_templates`, `exercise_ruleset_versions` and `exercise_types`
- `routine_steps` is locked `IN SHARE ROW EXCLUSIVE MODE` first; the minutes a player's routine loses are added back to its first surviving MINUTES step, and a player routine left with no step is deleted with its `training_schedule_days` rows, both naming every routine destroyed (D472, `trg_routine_steps_duration_bounds`/D305)
- surviving steps of an affected routine are renumbered to close the gap in `uq_routine_steps_sequence`: that constraint is not deferrable and is checked after each row, so the numbers are parked above every live value and then ranked back into `1..n` by `row_number() OVER (PARTITION BY routine_template_id ORDER BY sequence_number)`

What the erasure leaves behind, none of it repaired here and each of it named — not merely counted — by a `RAISE NOTICE`, so a production run is auditable rather than silent: an `activities` row whose every session was of this type survives the session delete (`fk_sessions_activity` cascades the child direction only); a routine training among them keeps its `activity_configurations` snapshot, so it still counts in `v_training_completions` and still emits a run in `v_stats_routine_run_facts` with its snapshot `step_count` and zero started, completed and darts, while a standalone run of this type never had that snapshot and is left an empty `activities` row appearing in neither view (both inner-join `activity_configurations`); a renumbered step starts a new `step_key` (`<sequence_number>-<step_fingerprint>`), so its future runs bucket apart from its past ones; and a completed run that had a step of this type now under-reports `steps_completed` and `dart_count` against a `step_count` taken from the immutable snapshot, reading as unfinished. Whether an emptied training should disappear from a player's history is a product decision, not this migration's. <!-- 2026-10-20 -->

`migrate:down` is a comment only: seed `0024` and the type's rules file are deleted in the same commit, so nothing is left to restore from and rolling back past `0048` means restoring a backup. Past step-level history is not rewritten — `activity_configurations` is an immutable snapshot and `v_stats_routine_step_facts` resolves a step through it, never through `routine_steps` — but run-level facts and forward step identity are, as above. Applied; `app/tests/integration/switching-target-scoring-erased.itest.ts` proves it. <!-- 2026-10-20 -->

---

## 0049_ruleset_version_tags.sql

Let a preset card carry its own catalog tags (#1051): Nine Lives is a card on the Around the Clock game type (ruleset `AROUND_THE_CLOCK_V3`) and reads as its own difficulty and format. <!-- 2026-10-22 -->

Contains:

- new typed link table `ruleset_version_tags` (PK `ruleset_version_id`, `tag_id`; `is_primary BOOLEAN NOT NULL DEFAULT FALSE`; `created_at TIMESTAMPTZ NOT NULL`), CASCADE from `ruleset_versions`, RESTRICT from `tags`, partial unique index `uq_ruleset_version_tags_primary` (one primary tag per ruleset version); no context column, a card is always `STANDALONE`,
- `v_catalog_tags` recreated (`DROP VIEW` + `CREATE VIEW`) with a third `UNION ALL` branch: `entity_kind = 'CARD'`, `type_key` the ruleset implementation key, `context_key = 'STANDALONE'`; the `GAME` and `EXERCISE` branches and the column list are unchanged.

No column defaults: the generated seed `0042_catalog_tags.sql` writes `created_at = now()` explicitly. `migrate:down` restores the `0047` view and drops the table. Applied; `app/tests/integration/card-tags.itest.ts` proves the view branch and the primary-tag index. <!-- 2026-10-22 -->

## 0050_template_difficulty_axis.sql

Pin `exercise_templates.difficulty_tag_id` to the DIFFICULTY axis (#1024). The `0047` foreign key referenced `tags(id)` with no axis restriction, so a tag of any other axis was accepted and `v_exercise_template_catalog` silently fell back to the type's difficulty; only seeded system templates were guarded, by an integration test. <!-- 2026-10-24 -->

Contains:

- `uq_tags_id_axis` — `UNIQUE (id, tag_axis_id)` on `tags`, the target a composite foreign key needs; `id` is already unique, so it admits no new row,
- `exercise_templates.difficulty_tag_axis_id SMALLINT` — a `STORED` generated column: `4` (the seeded DIFFICULTY axis id) while `difficulty_tag_id` is set, `NULL` otherwise; never written,
- `fk_exercise_templates_difficulty_tag` replaced by the composite `(difficulty_tag_id, difficulty_tag_axis_id)` → `tags (id, tag_axis_id)` (RESTRICT). `MATCH SIMPLE` skips the check when the tag is `NULL`, so a template without its own difficulty is unaffected.

No data change: seed `0043` sets only DIFFICULTY tags. `migrate:down` restores the single-column foreign key and drops the column and the unique constraint. Applied; `app/tests/integration/template-difficulty-axis.itest.ts` proves a non-DIFFICULTY tag is rejected, a DIFFICULTY tag and `NULL` are accepted, and the generated column equals the seeded axis id. <!-- 2026-10-24 -->

## 0051_turns_kept.sql

Store whether a visit was kept (Follow the Leader). <!-- 2026-10-29 -->

Contains:

- `turns.kept BOOLEAN NOT NULL DEFAULT false`, with a column comment; no CHECK.

No data change: every existing turn reads `false`, as does an upload from a client that omits `kept`. `migrate:down` drops the column. Proved on a scratch Postgres 16 built from the chain (apply, rollback, re-apply, `db:drift:ci`, `db:verify:ci`). <!-- 2026-10-29 -->

## 0052_turns_kept_comment.sql

Correct the meaning `0051`'s column comment gave `turns.kept`. A kept turn is the Follow the Leader leader's dartless keep: when every other seat failed the target, the leader keeps it unchanged instead of throwing; it has no darts and `total_score` 0. `0051` described it as a visit that matched the leader. `0051` is not edited in place (applied-migration rule; no `db:status`/`db:status:prod` proof was available for the D344 carve-out). <!-- 2026-10-30 -->

Contains:

- `COMMENT ON COLUMN turns.kept` replaced; no column, data, constraint or view change.

`migrate:down` restores `0051`'s comment text. Proved on a scratch Postgres 16 built from the chain (migrate, seed, migrate, rollback, re-apply). <!-- 2026-10-30 -->

## 0053_replay_view_kept.sql

Widen `v_game_replay` with the turn's `kept` flag, so the statistics replay rebuilds a stored keep as a keep rather than an empty visit (which replayed as a re-thrown setting dart, with the wrong active seat and phase from that turn on). <!-- 2026-10-30 -->

Contains:

- rewritten `v_game_replay` (`CREATE OR REPLACE`): adds `kept` last, after `location_y`; no new join, row count unchanged, still unfiltered by participant.

`migrate:down` drops the view and recreates `0044`'s definition. `database/verification/0053_replay_view_kept_checks.sql` (4 checks) passed on the scratch database, as did `db:drift:ci`. <!-- 2026-10-30 -->

## 0054_active_sessions_resume_fields.sql

Widen `v_active_sessions` with `is_routine_step` and `configuration`, so `findActiveSessions` reads the resume deck from the view alone instead of joining `exercise_sessions` and `exercise_configurations` in the repository (D442, #893). <!-- 2026-11-08 -->

Contains:

- rewritten `v_active_sessions` (`CREATE OR REPLACE`): adds `is_routine_step` (`routine_step_sequence_number IS NOT NULL`) and `configuration` last; one new `LEFT JOIN exercise_configurations`, unique per session (`uq_exercise_configuration_session`), so no fan-out and row count unchanged.

`migrate:down` drops the view and recreates `0033`'s definition. `database/verification/0054_active_sessions_resume_fields_checks.sql` (4 checks) passed on the scratch database, as did a rollback and re-apply, `db:drift:ci` and `db:introspect`. <!-- 2026-11-08 -->

## 0055_x01_checkout_darts_coordinates.sql

Widen `v_x01_checkout_darts` with each dart's `location_x` and `location_y`, so the inferred-aim statistics fold reads landing coordinates from the same rows as the checkout fold. Facts only: an inferred aim is derived in the application and never stored. <!-- 2026-11-12 -->

Contains:

- rewritten `v_x01_checkout_darts` (`CREATE OR REPLACE`): adds `location_x` and `location_y` last, after `score`; both are `darts` columns the view's `FROM darts` already reaches, so no new join and the row count is unchanged; the view comment names them.

`migrate:down` drops the view and recreates `0039`'s definition. `database/verification/0055_x01_checkout_darts_coordinates_checks.sql` (4 checks) passed on the scratch database, as did a rollback and re-apply and `db:drift:ci`. <!-- 2026-11-12 -->
## 0056_dart_intent_number_without_zone.sql

Drop `chk_dart_target_consistency` from `darts`, so a dart may record an intended target number with no intended zone. Snooker Darts stores a called colour this way: any ring pots it, so naming a ring would store an aim the player never held (D0628). <!-- 2026-12-23 -->

Contains:

- `ALTER TABLE darts DROP CONSTRAINT chk_dart_target_consistency`. `chk_intended_target` (`0006`) still bounds the number to 1–25; the intended-vs-hit views already filter on `intended_zone_id IS NOT NULL`, so ring accuracy is unchanged.

`migrate:down` restores `0007`'s check verbatim and fails while a number-only intent row exists. `database/verification/0056_dart_intent_number_without_zone_checks.sql` (2 catalog checks); no `DATABASE_URL` in the authoring session, so CI runs it. <!-- 2026-12-23 -->

## 0057_dart_declared_results.sql

Adds the `dart_declarations` lookup (SMALLINT ids seeded by `seeds/0090_dart_declarations.sql`: `MISS`, and `HIT_`/`SUNK_` for each Battleship Darts ship) and a nullable `darts.declared_result_id` with `fk_darts_declared_result`, so a dart can store the result another seat declares for it, which the board cannot tell (D0630). Every existing row and every other game stores NULL. `v_game_replay` gains `declared_result_key` last, through a `LEFT JOIN` to the lookup by primary key: no fan-out, row count unchanged. <!-- 2026-12-23 -->

`migrate:down` drops the view and recreates `0053`'s definition verbatim, then drops the foreign key, the column and the lookup. `database/verification/0057_dart_declared_results_checks.sql` (3 checks); no `DATABASE_URL` in the authoring session, so CI runs it. <!-- 2026-12-23 -->

## 0058_dart_picks.sql

Adds `dart_picks`: one row per board number a player picks for a dart (`pick_number` 1–2, `target_number` 1–20), keyed by a UUIDv7 from the service, `fk_dart_picks_dart` with `ON DELETE CASCADE`, `uq_dart_picks_dart_pick` and two checks. Neighbours stores a Double's chosen neighbour and the bulls' chosen numbers there (D0632); every other game writes no rows. `v_game_replay` gains `picked_numbers` last, the dart's picks in order as a `SMALLINT[]` from a correlated `ARRAY(...)` subquery: no fan-out, row count unchanged. <!-- 2026-12-23 -->

`migrate:down` recreates `0057`'s view verbatim, then drops the table. `database/verification/0058_dart_picks_checks.sql` (2 checks); no `DATABASE_URL` in the authoring session, so CI runs it. <!-- 2026-12-23 -->

## 20261228002228_routine_step_key_without_draw_seed.sql

Rewrites `v_stats_routine_step_facts` (`CREATE OR REPLACE`, same columns): `step_fingerprint`, and with it `step_key`, now leaves out `configuration.drawSeed` as well as `sequenceNumber`. The server mints that seed per run, so under `0045` every run of Random Checkout, Double Down and Random Targets was a step of its own and showed no trend (#1706, [pending:draw-seed-is-not-step-identity]). A step without a seed keeps its key. The key is derived on read, so stored runs regroup without a data change. A `configuration` that is not an object is hashed whole, because deleting a named path inside a JSON array raises an error. <!-- 2026-12-28 -->

`migrate:down` recreates `0045`'s definition verbatim. `database/verification/20261228002228_routine_step_key_without_draw_seed_checks.sql` (5 checks) and `app/tests/integration/seeded-step-identity.itest.ts` prove it. <!-- 2026-12-28 -->

# Schema Changes


Schema changes must be introduced through migrations.

Examples:

Adding a column:

```
new migration
↓
ALTER TABLE
↓
constraint update
↓
index update if required
```

Never manually modify production databases.

---

# Migration Atomicity

dbmate wraps each `-- migrate:up` and `-- migrate:down` section in a transaction automatically.

Authors should **not** add explicit `BEGIN`/`COMMIT` inside migration files.

PostgreSQL supports transactional DDL, so a failed migration rolls back cleanly.

If a migration fails:

- changes should rollback
- database should remain consistent

---

# Migration Size

Migrations should be small and focused.

Good:

```
0011_ordering_and_uniqueness.sql
```

Avoid:

```
0011_complete_database_restructure.sql
```

Large migrations are difficult to:

- review
- debug
- rollback

---

# Changing Existing Tables

When modifying an existing table:

Do not:

- edit the original migration after execution
- rewrite history
- remove existing columns without migration planning

Instead:

Create a new migration.

Example:

Existing:

```
0006_runtime_events.sql
```

New change:

```
20270104093000_add_dart_coordinates.sql
```

---

# Data Migrations

Schema migrations and data migrations should be separated when possible.

Avoid:

```
ALTER TABLE players ADD COLUMN nickname;

UPDATE every player record;
```

inside one migration unless tightly coupled.

Prefer:

```
0017_add_nickname_column.sql

0018_migrate_existing_nicknames.sql
```

---

# Reference Data Management

Reference data is managed through seeds.

Examples:

- game statuses
- dart zones
- participant types

Location:

```
database/seeds/
```

Reference seeds must be:

- deterministic
- idempotent
- environment independent

Example:

```sql
INSERT INTO dart_zones (...)
VALUES (...)
ON CONFLICT DO NOTHING;
```

---

# Seed Files

## 0001_reference_data.sql

Controlled lookup values and domain reference entities:

- game statuses, capture modes, input modes, duration types
- participant types, stage types
- game features and game types with feature mappings
- initial ruleset versions
- dart zones

## 0002_default_templates.sql

System-owned default templates:

- default exercise templates (one per game type)
- default configuration presets per game type
- one pre-configured training routine with ordered steps

All seed rows supply explicit fixed identifiers.

## 0007_ruleset_version_capabilities.sql

Declares which capture/input mode combination each older ruleset version supports; a new ruleset declares its rows in its own seed (2026-12-24). Together the seeds mirror `app/src/lib/game/rulesets/capabilities.ts`; a parity test and `database/verification/0007_capability_seed_checks.sql` prove the two agree. Must run before migration `0020` adds the composite foreign key from `exercise_sessions`.

## 0014_exercise_types.sql

The exercise-type catalog, the warm-up exercise ruleset and the `EXERCISE_SECTION` stage type; backfills `exercise_templates.exercise_type_id` and `exercise_sessions.exercise_type_id` for rows that predate the discriminator. Migrations `0031`/`0032` depend on the backfill, so the apply order is `db:migrate` → `db:seed` → `db:migrate`.

## 0016_switching_double_pattern_exercise_types.sql

The `SWITCHING` and `DOUBLE_PATTERN` exercise types and their v1 rulesets. Catalog rows only; the routine that uses them is `0017_balanced_training_routine.sql`, the same split `0014`/`0015` make for `WARM_UP`.

## 0019_exercise_template_ruleset_versions.sql

Backfills `exercise_templates.exercise_ruleset_version_id` (migration `0035`) for the three non-game system templates, so `findRoutineTemplateSteps` joins on the version rather than on the exercise type alone (issue #338). An `UPDATE`, not an insert; versions resolve by `implementation_key`. The Finishing template is absent: it is a `GAME` template and pins a game ruleset version instead.

---

# What Belongs in Seeds

Allowed:

- static definitions
- lookup values
- system configuration
- system-owned templates

Examples:

```
DOUBLE

TREBLE

ACTIVE

501 — Best of 5 Legs
```

---

# What Does Not Belong in Seeds

Never store:

- users
- games
- sessions
- test data
- runtime history

---

# Migration Testing

Before applying migrations:

Validate:

- clean database creation
- migration order
- seed execution
- constraints
- indexes
- views

The complete flow should work:

```
CREATE DATABASE

↓

RUN ALL MIGRATIONS

↓

RUN SEEDS

↓

START APPLICATION
```

---

# Migration Execution (Application Workflow)

Migrations are executed from `app/` using `dbmate` with SQL stored under `database/migrations/`.

Environment contract (sole owner: `11-Neon-Integration.md` §Connection String Rules):

```
DATABASE_URL=<pooled connection string>   # consumed via --url in the npm scripts
# migrations dir is passed as a script flag (--migrations-dir ../database/migrations);
# DBMATE_* env vars are optional overrides only (see app/.env.example)
```

Standard validation: `npm run validate:app` (sole definition: `app/CLAUDE.md`). Seeding is a provisioning step, not validation — `npm run db:seed` runs when creating or resetting an environment (see `11-Neon-Integration.md`). <!-- 2026-07-14 -->

---

# Migration Review Checklist

Every migration review should verify:

## Purpose

- Does the migration have one clear responsibility?

## Ownership

- Does the new data have a clear owner?

## Integrity

- Are constraints required?

## Performance

- Are indexes justified?

## API Impact

- Do views or contracts require changes?

## Historical Impact

- Could existing data become invalid?

---

# AI Agent Migration Rules

AI agents modifying the database must:

1. Inspect existing migrations before creating changes.
2. Never modify executed migrations.
3. Create new migrations with `npm run db:new`.
4. Follow naming conventions.
5. Separate schema and seed changes.
6. Add constraints deliberately.
7. Add indexes only with query justification.
8. Update related documentation.

---

# Migration Anti-Patterns

Avoid:

## Editing Previous Migrations

Bad:

```
Modify 0005_runtime_core.sql after deployment
```

Good:

```
Create 0017_runtime_update.sql
```

---

## Mixing Responsibilities

Bad:

```
Create tables

+

Insert users

+

Create indexes
```

Good:

Separate responsibilities.

---

## Manual Database Changes

Bad:

```
Direct production SQL changes
```

Good:

```
Migration

↓

Review

↓

Deployment
```

---

# Final Principle

Migrations are the historical record of database evolution.

They must be treated as permanent architectural documentation.

A future developer or AI agent should be able to understand how the database evolved by reading the migration history alone.
