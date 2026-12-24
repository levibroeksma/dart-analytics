-- database/seeds/0100_checkout_tiers_exercise_type.sql
--
-- ============================================================
-- Seed: 0100_checkout_tiers_exercise_type.sql
--
-- Purpose:
-- Insert the CHECKOUT_TIERS exercise type, its v1 ruleset and the
-- Hubbe system template, so the exercise appears in the
-- routine builder's catalog (v_exercise_template_catalog) as a
-- routine step. Rules:
-- docs/game-rules/training/exercises/hubbe.md.
-- No routine is seeded: V1 is a routine step only.
--
-- The template pins its ruleset version directly (migration
-- 0035's column), resolved by implementation_key like 0019.
-- The default configuration is empty: the outshots 101 to 130 and
-- the tier points are fixed in V1. The run ends after 130, or when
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
		'0199a000-0000-7000-8000-000000000018',
		'CHECKOUT_TIERS',
		'Hubbe',
		'Three darts at each outshot from 101 to 130. A checkout scores 5, a missed finish 3, a double left with no dart to throw 1.',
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
		'0199a100-0000-7000-8000-000000000018',
		'0199a000-0000-7000-8000-000000000018',
		'CHECKOUT_TIERS_V1',
		1,
		'Initial Hubbe ruleset: one visit at each outshot from 101 to 130, double-out; a checkout scores 5, a visit with a dart thrown at a one-dart finish 3, a visit whose last dart leaves one 1, any other 0; an overshoot ends the visit; the run ends after 130.',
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
		'0199b000-0000-7000-8000-000000000022',
		'0199a000-0000-7000-8000-000000000018',
		(
			SELECT id FROM exercise_ruleset_versions
			WHERE implementation_key = 'CHECKOUT_TIERS_V1'
		),
		NULL,
		'Hubbe',
		'High finishes from 101 to 130, with points for a good setup.',
		'{}'::jsonb,
		TRUE,
		now(),
		now()
	) ON CONFLICT (id) DO NOTHING;

COMMIT;
