<!--
status: canonical
scope: database/reference-layer
read-when: adding/changing lookup tables or seeded reference data
updated: 2026-12-24
-->

# Database Specification — Chapter 1: Reference Layer

> Part of the canonical Database Specification (v2.2.0). Cross-layer invariants (identifier/timestamp strategy, ownership model, runtime event and configuration snapshot models) live in `../06-Database-Specification.md`. Content moved verbatim from the v2.1.0 monolith on 2026-07-11.

---

# Reference Layer

## Purpose

The Reference Layer defines the controlled concepts used throughout the application.

Reference data changes infrequently.

It provides stable definitions reused by templates, runtime entities and views.

Reference entities are owned by the application.

Users cannot modify reference data.

---

# Design Principles

Lookup tables must:

- use SMALLINT primary keys
- expose stable implementation keys
- expose human-readable names
- contain only controlled values
- never store user-specific information

Reference entities are seeded through deterministic seed scripts.

Every seed supplies explicit fixed identifiers.

---

# game_types

## Purpose

Defines every supported playable game or exercise.

## Primary Key

UUIDv7

Game types are domain entities, not lookup values. They participate in the domain identifier strategy.

## Key Columns

- id
- implementation_key
- name
- description
- is_published
- created_at
- updated_at

## Relationships

Referenced by:

- ruleset_versions
- exercise_templates
- exercise_sessions

Linked to features through:

- game_type_features

## Design Rationale

Separating game definitions from implementation allows games to be introduced, hidden or published without affecting runtime data.

Seeded game types:

- 501
- TUOD (Ten Up One Down)
- SINGLES_TRAINING
- SCORE_TRAINING

---

# game_features

## Purpose

Defines reusable capabilities supported by game types.

Seeded examples:

- TIMED_MODE
- ROUNDS_MODE
- OPPONENT_SUPPORT
- DARTBOT_SUPPORT
- DOUBLE_OUT

## Primary Key

SMALLINT

## Relationships

Many-to-many with:

- game_types

---

# game_type_features

## Purpose

Associates game types with supported features.

## Primary Key

Composite primary key:

(game_type_id, game_feature_id)

## Relationships

References:

- game_types
- game_features

## Design Rationale

Normalizes feature assignment and allows future expansion without altering game definitions.

---

# game_statuses

## Purpose

Defines the lifecycle states of an activity or exercise session.

## Primary Key

SMALLINT

## Key Columns

- id
- implementation_key
- name
- description
- created_at

## Relationships

Referenced by:

- activities
- exercise_sessions

## Design Rationale

Using a lookup table instead of booleans enables future expansion without schema changes.

Seeded values:

- ACTIVE
- COMPLETED
- ABANDONED

Additional states (for example PAUSED or CANCELLED) can be introduced through new seed rows without schema change.

---

# capture_modes

## Purpose

Defines how much gameplay detail is captured during a session.

Seeded values:

- RECREATIONAL — stores gameplay with minimal required detail
- ANALYTICS — stores detailed dart-level information

## Primary Key

SMALLINT

## Relationships

Referenced by:

- exercise_sessions

## Design Rationale

Capture depth is a per-session fact. Recreational sessions may store turn totals without individual dart rows. Analytics sessions require full intention and result capture for every dart.

Capture mode × input mode matrix: RECREATIONAL + QUICK_SCORE stores turn totals with no dart rows; RECREATIONAL + DETAILED_DARTS stores hit-only dart rows (no intention); ANALYTICS requires full intention + result on every dart regardless of input mode. <!-- 2026-07-13 -->

---

# input_modes

## Purpose

Defines the user interaction style used to enter gameplay.

Seeded values:

- QUICK_SCORE — fast score entry without individual dart capture
- DETAILED_DARTS — individual dart entry for analytics
- VISUAL_BOARD — each dart placed on a drawn board, stored with its coordinates (2026-12-25)

## Primary Key

SMALLINT

## Relationships

Referenced by:

- exercise_sessions

## Design Rationale

Input mode is stored on the session so historical data always records how it was captured. Input mode describes interaction; capture mode describes stored detail.

---

# ruleset_versions

## Purpose

Stores immutable rule definitions for each game type.

## Primary Key

UUIDv7

## Key Columns

- id
- game_type_id
- implementation_key
- version_number
- description
- created_at

## Relationships

References:

- game_types

Referenced by:

- exercise_sessions

## Constraints

- (game_type_id, implementation_key) unique
- (game_type_id, version_number) unique

## Design Rationale

Rules evolve through versioning rather than modification.

Historical gameplay references immutable rule versions.

Rulesets own game limits such as maximum darts per turn and score caps. These limits are enforced by the application, not by database CHECK constraints.

---

# ruleset_version_capabilities (migration 0019)

## Purpose

Declares which capture/input mode combinations each ruleset version's engine actually implements. <!-- 2026-08-08 -->

## Primary Key

Composite: (ruleset_version_id, capture_mode_id, input_mode_id)

## Key Columns

- ruleset_version_id
- capture_mode_id
- input_mode_id
- created_at

## Relationships

References:

- ruleset_versions (RESTRICT)
- capture_modes (RESTRICT)
- input_modes (RESTRICT)

Referenced by:

- exercise_sessions, through the composite `fk_sessions_capability` added in migration `0020`

## Constraints

- `pk_ruleset_version_capabilities` — the composite primary key, which is what makes `fk_sessions_capability` referenceable
- three single-column foreign keys, all `ON DELETE RESTRICT`

## Design Rationale

Capability is keyed on **ruleset version**, not game type: a ruleset version is the immutable unit an engine is written against (D03/D13), so "501 supports the visual board" is only ever true of a particular version of the 501 rules. Keying on game type would make a v2 ruleset inherit v1's capabilities silently.

The declaration exists twice on purpose. `app/src/lib/game/rulesets/capabilities.ts` is the code-side source both runtimes import; the seeds mirror it into this table (`0007` for the older rulesets, each new ruleset in its own seed, 2026-12-24) so migration `0020`'s composite foreign key can make an undeclared combination physically unstorable. A parity test and `database/verification/0007_capability_seed_checks.sql` prove the two agree.

Rows are seeded, not player data — but the ids are UUIDs and SMALLINTs resolved by `implementation_key` at seed time, so this table follows the reference-layer seeding rules rather than D12's SMALLINT lookup-id rule.

---

# dart_zones

## Purpose

Defines every valid dartboard scoring zone.

Seeded values:

- SINGLE (unbanded — recorded by keypad capture, which has no coordinate and cannot know its band)
- INNER_SINGLE (15.9–97mm from the bull centre; coordinate capture resolves to this band or OUTER_SINGLE, never bare SINGLE)
- OUTER_SINGLE (107–162mm from the bull centre)
- DOUBLE
- TREBLE
- OUTER_BULL
- INNER_BULL
- MISS

## Primary Key

SMALLINT

## Relationships

Referenced by:

- darts (intended_zone_id and hit_zone_id)

## Design Rationale

Zones make multipliers derivable instead of stored. A dart references the zone it targeted and the zone it hit; scoring meaning is derived from zone plus target number.

---

# dart_declarations

## Purpose

Defines the results another seat may declare for a dart, which the board cannot tell (`0057`). <!-- 2026-12-23 -->

Seeded values (`seeds/0090_dart_declarations.sql`):

- MISS
- HIT_ and SUNK_ for each Battleship Darts ship: AIRCRAFT_CARRIER, FRIGATE, CRUISER, DESTROYER, SUBMARINE

## Primary Key

SMALLINT

## Relationships

Referenced by:

- darts (declared_result_id, nullable)

## Design Rationale

In Battleship Darts the defender keeps the fleet on paper and calls each dart. The call is a fact nothing else in the log reproduces, so it is stored, and a lookup keeps it to a closed set rather than free text (D0630). <!-- 2026-12-23 -->

---

# participant_types

## Purpose

Defines participant roles within an exercise session.

Seeded values:

- PLAYER
- GUEST
- DARTBOT

## Primary Key

SMALLINT

## Relationships

Referenced by:

- participants

---

# stage_types

## Purpose

Defines the type of stage within an exercise session.

Seeded values:

- MATCH
- SET
- LEG
- ROUND
- EXERCISE_BLOCK
- 6 — `EXERCISE_SECTION` — timed section inside an exercise (a warm-up phase). Written flat, directly
  under the exercise session, with `parent_stage_id` NULL: the session already represents the
  exercise, so no grouping row is created. `EXERCISE_BLOCK` (5) stays reserved for a routine-level
  grouping if one is ever needed.

## Primary Key

SMALLINT

## Relationships

Referenced by:

- exercise_stages

## Design Rationale

A controlled lookup keeps the stage hierarchy generic. Game engines decide which stage types they use; the database does not hard-code per-game structures.

---

# duration_types

## Purpose

Defines how an exercise or routine step is measured.

Seeded values:

- ROUNDS
- MINUTES

## Primary Key

SMALLINT

## Relationships

Intended to be referenced by:

- routine_steps

## Design Rationale

Supporting duration through a reference entity allows additional measurement strategies to be introduced without modifying templates.

---

# exercise_types (migration 0027)

## Purpose

Identifies the kind of exercise being executed (`09-Training/01-Routines.md` §3.4). The exercise type
selects the `ExerciseEngine` and the exercise ruleset responsible for execution.

Examples: `GAME`, `WARM_UP`, and later `SWITCHING`, `DOUBLE_PATTERN`, `CHECKOUT`, `ACCURACY`.

`GAME` is one exercise type among many, not a layer above them.

## Lifecycle

Append-only catalog. A new exercise type ships alongside its ruleset, engine and configuration
schema (§26); existing rows are never edited or removed.

## Primary Key

UUIDv7 — this is a growing catalog, structurally identical to `game_types`, not a fixed structural
enum. SMALLINT stays reserved for enums whose complete membership is known up front (`stage_types`,
`capture_modes`, `input_modes`).

## Key Columns

- id
- implementation_key
- name
- description
- is_published
- created_at
- updated_at

## Relationships

Referenced by:

- exercise_ruleset_versions (RESTRICT on delete)
- exercise_templates (RESTRICT on delete)
- exercise_sessions (RESTRICT on delete)

## Design Rationale

An explicit exercise-type discriminator is what lets a non-game exercise exist at all: before it, a
`NOT NULL game_type_id` forced every exercise into a game abstraction, which `09-Training/01-Routines.md`
§12 explicitly forbids.

Seeded by `0014_exercise_types.sql`.

---

# exercise_ruleset_versions (migration 0027)

## Purpose

Versioned behaviour definitions for exercise types, mirroring `ruleset_versions` for game types.

## Lifecycle

Append-only. A behaviour change is a new version row, never an edit.

## Primary Key

UUIDv7

## Key Columns

- id
- exercise_type_id
- implementation_key
- version_number
- description
- created_at

## Relationships

References:

- exercise_types (RESTRICT on delete)

Referenced by:

- exercise_sessions (RESTRICT on delete)
- exercise_templates, on the composite pair (exercise_type_id, id) (RESTRICT on delete) <!-- 2026-09-17 -->

## Design Rationale

`uq_exercise_ruleset_versions_type_id` on (exercise_type_id, id) exists only to give that composite
foreign key a referenceable target; the primary key already made the pair unique, so the constraint
adds no new restriction (migration 0035). <!-- 2026-09-17 -->

Exercise rulesets and game rulesets are separate components (`09-Training/01-Routines.md` §24), and
§11's execution path (`ExerciseEngine → GameEngine → Game Ruleset`) has both live at once for a
game-backed exercise. A single discriminated `ruleset_versions` table would give an
`exercise_sessions` row one column for two values, so exercise rulesets get their own table and
`ruleset_versions` is left untouched.

Seeded by `0014_exercise_types.sql`.

---

# Catalog tags (migration 0047)

## Purpose

Tags shown on game and exercise cards (and, later, filters). Authored only in the `## Tags` tables
of `docs/game-rules/rulesets/*.md` and `docs/game-rules/training/exercises/*.md`, vocabulary in
`docs/game-rules/TAGS.md`. The generated seed `0042_catalog_tags.sql` (`npm run tags:generate`,
drift-gated) writes every table below; never hand-edit it. <!-- 2026-10-19 -->

## Tables

| Table                  | Primary key                                  | Key columns                                                                                                                                                                                                                                                                                                                                      |
| ---------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `tag_axes`             | `id SMALLINT` (seeded)                       | `implementation_key` (`uq_tag_axes_implementation_key`): `SKILL`, `SESSION_ROLE`, `FORMAT`, `DIFFICULTY`, `MECHANIC`, `PRESSURE`, `FAMILY`; `name`                                                                                                                                                                                               |
| `tag_contexts`         | `id SMALLINT` (seeded)                       | `implementation_key` (`uq_tag_contexts_implementation_key`): `STANDALONE` = 1, `ROUTINE_STEP` = 2; `name`                                                                                                                                                                                                                                        |
| `tags`                 | `id SMALLINT` (seeded)                       | `tag_axis_id` → `tag_axes` (`fk_tags_tag_axis`, RESTRICT); `implementation_key`, unique per axis (`uq_tags_axis_implementation_key`); `name`; `sort_order` (TAGS.md row order within the axis, unique per axis: `uq_tags_axis_sort_order`); `uq_tags_id_axis` on (`id`, `tag_axis_id`) is the target of the composite difficulty-tag FK (`0050`) |
| `game_type_tags`       | (`game_type_id`, `tag_context_id`, `tag_id`) | `game_type_id` → `game_types` (CASCADE); `tag_context_id` → `tag_contexts`, `tag_id` → `tags` (RESTRICT); `is_primary BOOLEAN NOT NULL DEFAULT FALSE`                                                                                                                                                                                            |
| `ruleset_version_tags` | (`ruleset_version_id`, `tag_id`)             | `ruleset_version_id` → `ruleset_versions` (CASCADE); `tag_id` → `tags` (RESTRICT); `is_primary BOOLEAN NOT NULL DEFAULT FALSE` (`0049`, 2026-10-22)                                                                                                                                                                                              |
| `exercise_type_tags`   | (`exercise_type_id`, `tag_id`)               | `exercise_type_id` → `exercise_types` (CASCADE); `tag_id` → `tags` (RESTRICT); `is_primary BOOLEAN NOT NULL DEFAULT FALSE`                                                                                                                                                                                                                       |

## Constraints

- `uq_game_type_tags_primary` — partial unique index on (`game_type_id`, `tag_context_id`) `WHERE is_primary`: at most one primary tag per game type and context.
- `uq_exercise_type_tags_primary` — partial unique index on (`exercise_type_id`) `WHERE is_primary`.
- `uq_ruleset_version_tags_primary` — partial unique index on (`ruleset_version_id`) `WHERE is_primary` (`0049`).
- "Exactly one" Difficulty and Family per block is enforced by the generator and its gate, not the database; `tag_axes` has no cardinality column.

## Design Rationale

Three typed link tables, not EAV or a polymorphic FK: every parent is a UUID domain entity with its
own tables. The context is a lookup (agent guide rule 7), not a `TEXT CHECK` enum; a game is tagged
per context because the Games screen reads `STANDALONE` and the exercise picker reads `ROUTINE_STEP`.
An exercise type is always a routine step, so `exercise_type_tags` has no context column. A game with
no `### Routine step` block gets its Standalone tags minus Family in `ROUTINE_STEP`. Only types with a
`game_types` / `exercise_types` row get link rows. A preset card (a ruleset version with its own rules-file header) is a third entity with `ruleset_version_tags`; a card is always `STANDALONE` and its set replaces its game type's wholesale (`0049`, 2026-10-22). The Games page shows no such card since Nine Lives left it; the rows stay [pending:variation-is-a-setting-not-a] (2026-12-27).

Like every other table, no column has a default: the generated seed writes the ids and
`created_at`/`updated_at = now()` explicitly, and its upserts refresh `updated_at`.

Read through `v_catalog_tags` (Read Model Layer), never directly.

---

# Reference Layer Summary

The Reference Layer provides stable application definitions.

These entities are:

- immutable after publication where applicable
- centrally managed
- reused throughout the data model
- independent of user data
- optimized using SMALLINT identifiers for lookups and UUIDv7 for domain-level reference entities

The remaining layers build upon these controlled definitions.

---
