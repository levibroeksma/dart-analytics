-- database/seeds/0097_checkout_pyramid_exercise_type.sql
--
-- ============================================================
-- Seed: 0097_checkout_pyramid_exercise_type.sql
--
-- Purpose:
-- Insert the CHECKOUT_PYRAMID exercise type, its v1 ruleset and the
-- Finishing Pyramid system template, so the exercise appears in the
-- routine builder's catalog (v_exercise_template_catalog) as a
-- routine step. Rules:
-- docs/game-rules/training/exercises/finishing-pyramid.md.
-- No routine is seeded: V1 is a routine step only.
--
-- The template pins its ruleset version directly (migration
-- 0035's column), resolved by implementation_key like 0019.
-- The default configuration is empty: the levels (60 to 170 in
-- tens) are fixed in V1. The run ends when 170 is checked out, or
-- when the routine step's time runs out.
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
		'0199a000-0000-7000-8000-000000000015',
		'CHECKOUT_PYRAMID',
		'Finishing Pyramid',
		'Check out 60 in one visit, then 70, then 80, up to 170. Finish on a double or the bullseye; a failed visit retries the same score.',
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
		'0199a100-0000-7000-8000-000000000015',
		'0199a000-0000-7000-8000-000000000015',
		'CHECKOUT_PYRAMID_V1',
		1,
		'Initial Finishing Pyramid ruleset: start scores 60 to 170 in tens, one three-dart visit per attempt, X01 double-out; a checkout moves up a level and a failed attempt keeps it; the run ends when 170 is checked out.',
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
		'0199b000-0000-7000-8000-00000000001f',
		'0199a000-0000-7000-8000-000000000015',
		(
			SELECT id FROM exercise_ruleset_versions
			WHERE implementation_key = 'CHECKOUT_PYRAMID_V1'
		),
		NULL,
		'Finishing Pyramid',
		'Check out 60, 70, 80, up to 170, one visit at a time.',
		'{}'::jsonb,
		TRUE,
		now(),
		now()
	) ON CONFLICT (id) DO NOTHING;

COMMIT;
