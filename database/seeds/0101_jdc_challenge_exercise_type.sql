-- database/seeds/0101_checkout_tiers_exercise_type.sql
--
-- ============================================================
-- Seed: 0101_checkout_tiers_exercise_type.sql
--
-- Purpose:
-- Insert the JDC_CHALLENGE exercise type, its v1 ruleset and the
-- JDC Challenge system template, so the exercise appears in the
-- routine builder's catalog (v_exercise_template_catalog) as a
-- routine step. Rules:
-- docs/game-rules/training/exercises/jdc-challenge.md.
-- No routine is seeded: V1 is a routine step only.
--
-- The template pins its ruleset version directly (migration
-- 0035's column), resolved by implementation_key like 0019.
-- The default configuration is empty: the three parts and their
-- points are fixed in V1. The run ends after the last dart at 20,
-- or when the routine step's time runs out.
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
		'0199a000-0000-7000-8000-000000000019',
		'JDC_CHALLENGE',
		'JDC Challenge',
		'Shanghai on 10 to 15, one dart at every double and the bullseye, then Shanghai on 15 to 20. One total over 57 darts.',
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
		'0199a100-0000-7000-8000-000000000019',
		'0199a000-0000-7000-8000-000000000019',
		'JDC_CHALLENGE_V1',
		1,
		'Initial JDC Challenge ruleset: three darts at each number from 10 to 15 at board value, 100 extra for a single, double and treble in one visit; one dart at each double from D1 to D20 for 50 and one at the bullseye for 100; three darts at each number from 15 to 20 as in the first part; the run ends after the last dart.',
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
		'0199b000-0000-7000-8000-000000000023',
		'0199a000-0000-7000-8000-000000000019',
		(
			SELECT id FROM exercise_ruleset_versions
			WHERE implementation_key = 'JDC_CHALLENGE_V1'
		),
		NULL,
		'JDC Challenge',
		'The junior grading test: Shanghai, all doubles, Shanghai.',
		'{}'::jsonb,
		TRUE,
		now(),
		now()
	) ON CONFLICT (id) DO NOTHING;

COMMIT;
