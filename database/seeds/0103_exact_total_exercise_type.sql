-- database/seeds/0103_exact_total_exercise_type.sql
--
-- ============================================================
-- Seed: 0103_exact_total_exercise_type.sql
--
-- Purpose:
-- Insert the EXACT_TOTAL exercise type, its v1 ruleset and the
-- Nine Dart Century system template, so the exercise appears in the
-- routine builder's catalog (v_exercise_template_catalog) as a
-- routine step. Rules:
-- docs/game-rules/training/exercises/nine-dart-century.md.
-- No routine is seeded: V1 is a routine step only.
--
-- The template pins its ruleset version directly (migration
-- 0035's column), resolved by implementation_key like 0019.
-- The default configuration is empty: the total of 100 and the
-- nine darts per attempt are fixed in V1. Attempts repeat until
-- the routine step's time runs out.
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
		'0199a000-0000-7000-8000-00000000001b',
		'EXACT_TOTAL',
		'Nine Dart Century',
		'Score exactly 100 within nine darts, no double needed. Over 100 fails the attempt. Repeat until the time runs out.',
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
		'0199a100-0000-7000-8000-00000000001b',
		'0199a000-0000-7000-8000-00000000001b',
		'EXACT_TOTAL_V1',
		1,
		'Initial Exact Total ruleset: an attempt is up to three visits of three darts, free aim, no double-out; exactly 100 succeeds and passing 100 fails, both at once; under 100 after nine darts fails; every end starts a new attempt at 0; the run ends when the time runs out.',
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
		'0199b000-0000-7000-8000-000000000025',
		'0199a000-0000-7000-8000-00000000001b',
		(
			SELECT id FROM exercise_ruleset_versions
			WHERE implementation_key = 'EXACT_TOTAL_V1'
		),
		NULL,
		'Nine Dart Century',
		'Exactly 100 in nine darts, as often as you can.',
		'{}'::jsonb,
		TRUE,
		now(),
		now()
	) ON CONFLICT (id) DO NOTHING;

COMMIT;
