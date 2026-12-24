-- ============================================================
-- Seed: 20261224183848_double_down_exercise_type.sql
--
-- Purpose:
-- Insert the DOUBLE_DOWN exercise type, its v1 ruleset and the
-- Double Down system template, so the exercise appears in the
-- routine builder's catalog (v_exercise_template_catalog) as a
-- routine step. Rules:
-- docs/game-rules/training/exercises/double-down.md.
--
-- The template pins its ruleset version directly, resolved by
-- implementation_key. The default configuration is empty:
-- the range is fixed in V1 and the server mints drawSeed for
-- each run.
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
		'01a2a959-3e2b-7be8-9d12-0036011c044c',
		'DOUBLE_DOWN',
		'Double Down',
		'One outshot from 41 to 80 at a time, one visit per try. It stays until you check it out.',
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
		'01a2a959-3e2c-7c70-b9e0-09f2f55c85c2',
		'01a2a959-3e2b-7be8-9d12-0036011c044c',
		'DOUBLE_DOWN_V1',
		1,
		'Initial Double Down ruleset: an outshot drawn from 41 to 80, one visit of three darts per try, double-out; a failed try keeps the outshot and a checkout draws a different one; the run ends when the time runs out.',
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
		'01a2a959-3e2c-72b6-aabc-eda76fedcdef',
		'01a2a959-3e2b-7be8-9d12-0036011c044c',
		(
			SELECT id FROM exercise_ruleset_versions
			WHERE implementation_key = 'DOUBLE_DOWN_V1'
		),
		NULL,
		'Double Down',
		'Check out 41 to 80. Miss, and the same outshot comes back.',
		'{}'::jsonb,
		TRUE,
		now(),
		now()
	) ON CONFLICT (id) DO NOTHING;

COMMIT;
