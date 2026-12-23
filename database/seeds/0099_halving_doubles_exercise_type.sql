-- database/seeds/0099_halving_doubles_exercise_type.sql
--
-- ============================================================
-- Seed: 0099_halving_doubles_exercise_type.sql
--
-- Purpose:
-- Insert the HALVING_DOUBLES exercise type, its v1 ruleset and the
-- Halving Doubles system template, so the exercise appears in the
-- routine builder's catalog (v_exercise_template_catalog) as a
-- routine step. Rules:
-- docs/game-rules/training/exercises/halving-doubles.md.
-- No routine is seeded: V1 is a routine step only.
--
-- The template pins its ruleset version directly (migration
-- 0035's column), resolved by implementation_key like 0019.
-- The default configuration is empty: the ten even doubles, D20 to
-- D2, and the points are fixed in V1. The run ends after D2, or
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
		'0199a000-0000-7000-8000-000000000017',
		'HALVING_DOUBLES',
		'Halving Doubles',
		'Three darts at each even double, D20 down to D2. A single halves what is left, so follow the split. Finish early for 3, 2 or 1 points; a failed double costs its value.',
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
		'0199a100-0000-7000-8000-000000000017',
		'0199a000-0000-7000-8000-000000000017',
		'HALVING_DOUBLES_V1',
		1,
		'Initial Halving Doubles ruleset: one visit at each even double, D20 to D2; the single of the target halves the remaining and an odd half fails the visit; a finish scores 3, 2 or 1 by dart, a failed double costs its face value; the run ends after D2.',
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
		'0199b000-0000-7000-8000-000000000021',
		'0199a000-0000-7000-8000-000000000017',
		(
			SELECT id FROM exercise_ruleset_versions
			WHERE implementation_key = 'HALVING_DOUBLES_V1'
		),
		NULL,
		'Halving Doubles',
		'Follow the split on the even doubles, D20 down to D2.',
		'{}'::jsonb,
		TRUE,
		now(),
		now()
	) ON CONFLICT (id) DO NOTHING;

COMMIT;
