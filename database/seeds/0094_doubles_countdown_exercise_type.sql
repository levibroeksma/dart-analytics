-- database/seeds/0094_doubles_countdown_exercise_type.sql
--
-- ============================================================
-- Seed: 0094_doubles_countdown_exercise_type.sql
--
-- Purpose:
-- Insert the DOUBLES_COUNTDOWN exercise type, its v1 ruleset and the
-- 420 system template, so the exercise appears in the
-- routine builder's catalog (v_exercise_template_catalog) as a
-- routine step. Rules:
-- docs/game-rules/training/exercises/420.md.
-- No routine is seeded: V1 is a routine step only.
--
-- The template pins its ruleset version directly (migration
-- 0035's column), resolved by implementation_key like 0019.
-- The default configuration is empty: the start (420) and the
-- path (D1 to D20, then the bullseye) are fixed in V1. The run
-- ends after round 21, or when the routine step's time runs out.
-- ============================================================
BEGIN;

INSERT INTO exercise_types (
		id,
		implementation_key,
		name,
		description,
		is_published,
		created_at,
		updated_at
	)
VALUES (
		'0199a000-0000-7000-8000-000000000012',
		'DOUBLES_COUNTDOWN',
		'420',
		'Count down from 420: three darts at each double from D1 to D20, then the bullseye. Every hit subtracts its board score; one hit on each double reaches zero.',
		TRUE,
		now(),
		now()
	) ON CONFLICT (id) DO NOTHING;

INSERT INTO exercise_ruleset_versions (
		id,
		exercise_type_id,
		implementation_key,
		version_number,
		description,
		created_at
	)
VALUES (
		'0199a100-0000-7000-8000-000000000012',
		'0199a000-0000-7000-8000-000000000012',
		'DOUBLES_COUNTDOWN_V1',
		1,
		'Initial 420 ruleset: start at 420; one visit of three darts at each of D1 to D20 then the bullseye; a hit subtracts its board score, the outer bull does not count; the run ends after round 21.',
		now()
	) ON CONFLICT (id) DO NOTHING;

INSERT INTO exercise_templates (
		id,
		exercise_type_id,
		exercise_ruleset_version_id,
		game_type_id,
		name,
		description,
		default_configuration,
		is_system_template,
		created_at,
		updated_at
	)
VALUES (
		'0199b000-0000-7000-8000-00000000001c',
		'0199a000-0000-7000-8000-000000000012',
		(
			SELECT id FROM exercise_ruleset_versions
			WHERE implementation_key = 'DOUBLES_COUNTDOWN_V1'
		),
		NULL,
		'420',
		'Count down from 420 around the doubles.',
		'{}'::jsonb,
		TRUE,
		now(),
		now()
	) ON CONFLICT (id) DO NOTHING;

COMMIT;
