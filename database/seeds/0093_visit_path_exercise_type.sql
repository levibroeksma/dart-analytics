-- database/seeds/0093_visit_path_exercise_type.sql
--
-- ============================================================
-- Seed: 0093_visit_path_exercise_type.sql
--
-- Purpose:
-- Insert the VISIT_PATH exercise type, its v1 ruleset and the
-- 170 Practice system template, so the exercise appears in the
-- routine builder's catalog (v_exercise_template_catalog) as a
-- routine step. Rules:
-- docs/game-rules/training/exercises/170-practice.md.
-- No routine is seeded: V1 is a routine step only.
--
-- The template pins its ruleset version directly (migration
-- 0035's column), resolved by implementation_key like 0019.
-- The default configuration is empty: the T20, T20, bullseye
-- path is fixed in V1. Duration is the routine step's; attempts
-- keep starting until it runs out.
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
		'0199a000-0000-7000-8000-000000000011',
		'VISIT_PATH',
		'170 Practice',
		'Throw the maximum checkout: T20, T20, bullseye in one visit. All three darts are thrown every attempt; an attempt is a checkout only when every dart hits its own target.',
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
		'0199a100-0000-7000-8000-000000000011',
		'0199a000-0000-7000-8000-000000000011',
		'VISIT_PATH_V1',
		1,
		'Initial 170 Practice ruleset: one visit per attempt on the fixed path T20, T20, bullseye; all three darts thrown; attempts continue until the step time runs out.',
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
		'0199b000-0000-7000-8000-00000000001b',
		'0199a000-0000-7000-8000-000000000011',
		(
			SELECT id FROM exercise_ruleset_versions
			WHERE implementation_key = 'VISIT_PATH_V1'
		),
		NULL,
		'170 Practice',
		'T20, T20, bullseye in one visit, again and again.',
		'{}'::jsonb,
		TRUE,
		now(),
		now()
	) ON CONFLICT (id) DO NOTHING;

COMMIT;
