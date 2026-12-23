-- database/seeds/0096_bull_run_exercise_type.sql
--
-- ============================================================
-- Seed: 0096_bull_run_exercise_type.sql
--
-- Purpose:
-- Insert the BULL_RUN exercise type, its v1 ruleset and the
-- Bullseye 500 system template, so the exercise appears in the
-- routine builder's catalog (v_exercise_template_catalog) as a
-- routine step. Rules:
-- docs/game-rules/training/exercises/bullseye-500.md.
-- No routine is seeded: V1 is a routine step only.
--
-- The template pins its ruleset version directly (migration
-- 0035's column), resolved by implementation_key like 0019.
-- The default configuration is empty: the target (the bull) and
-- the goal (500) are fixed in V1. The run ends when the running
-- total reaches 500, or when the routine step's time runs out.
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
		'0199a000-0000-7000-8000-000000000014',
		'BULL_RUN',
		'Bullseye 500',
		'Build 500 on the bull without a miss: the outer bull adds 25 and the bullseye 50, and any other dart sends the total back to 0.',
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
		'0199a100-0000-7000-8000-000000000014',
		'0199a000-0000-7000-8000-000000000014',
		'BULL_RUN_V1',
		1,
		'Initial Bullseye 500 ruleset: every dart at the bull; outer bull 25, bullseye 50; a miss resets the running total to 0; the run ends when the total reaches 500 or passes it.',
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
		'0199b000-0000-7000-8000-00000000001e',
		'0199a000-0000-7000-8000-000000000014',
		(
			SELECT id FROM exercise_ruleset_versions
			WHERE implementation_key = 'BULL_RUN_V1'
		),
		NULL,
		'Bullseye 500',
		'500 on the bull, and one miss resets it.',
		'{}'::jsonb,
		TRUE,
		now(),
		now()
	) ON CONFLICT (id) DO NOTHING;

COMMIT;
