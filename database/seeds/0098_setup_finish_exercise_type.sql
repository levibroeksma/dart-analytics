-- database/seeds/0098_setup_finish_exercise_type.sql
--
-- ============================================================
-- Seed: 0098_setup_finish_exercise_type.sql
--
-- Purpose:
-- Insert the SETUP_FINISH exercise type, its v1 ruleset and the
-- Frustration system template, so the exercise appears in the
-- routine builder's catalog (v_exercise_template_catalog) as a
-- routine step. Rules:
-- docs/game-rules/training/exercises/frustration.md.
-- No routine is seeded: V1 is a routine step only.
--
-- The template pins its ruleset version directly (migration
-- 0035's column), resolved by implementation_key like 0019.
-- The default configuration is empty: the targets (D1 to D20, then
-- the bullseye) and the 80-point setup are fixed in V1. The run ends
-- when the bullseye is cleared, or when the routine step's time
-- runs out.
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
		'0199a000-0000-7000-8000-000000000016',
		'SETUP_FINISH',
		'Frustration',
		'Score 80 or more with two darts, then hit the double with the third. Both in one visit move you on, from D1 to D20 and the bullseye.',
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
		'0199a100-0000-7000-8000-000000000016',
		'0199a000-0000-7000-8000-000000000016',
		'SETUP_FINISH_V1',
		1,
		'Initial Frustration ruleset: targets D1 to D20, then the bullseye; two free darts must total 80 or more before the third is thrown at the target; setup and finish in one visit clear it, a failed setup ends the visit after two darts; the run ends when the bullseye is cleared.',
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
		'0199b000-0000-7000-8000-000000000020',
		'0199a000-0000-7000-8000-000000000016',
		(
			SELECT id FROM exercise_ruleset_versions
			WHERE implementation_key = 'SETUP_FINISH_V1'
		),
		NULL,
		'Frustration',
		'Two darts for 80, then the double. D1 to D20, then the bullseye.',
		'{}'::jsonb,
		TRUE,
		now(),
		now()
	) ON CONFLICT (id) DO NOTHING;

COMMIT;
