-- ============================================================
-- Seed: 20261224183849_pre_match_warm_up_routine.sql
--
-- Purpose:
-- Insert the Pre-Match Warm-Up system routine, 3 steps and
-- 20 minutes: 10 minutes on the twenties, 5 of Cricket Numbers
-- and 5 of Double Down. Rules:
-- docs/game-rules/training/routines/pre-match-warm-up.md.
--
-- Step 1 needs a WARM_UP template of its own, "Twenties
-- Warm-Up": one section on the 20, with no dart input. It pins
-- WARM_UP_V1, so no engine or type changes. Steps 2 and 3 use
-- the templates of the two seeds before this one.
-- ============================================================
BEGIN;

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
		'01a2a959-3ef9-7f57-836a-b37b4f41e100',
		'0199a000-0000-7000-8000-000000000002',
		(
			SELECT id FROM exercise_ruleset_versions
			WHERE implementation_key = 'WARM_UP_V1'
		),
		NULL,
		'Twenties Warm-Up',
		'Loosen up on the 20. Nothing is recorded.',
		'{"phases":[{"name":"Twenties","targets":[20],"weight":1}]}'::jsonb,
		TRUE,
		now(),
		now()
	) ON CONFLICT (id) DO NOTHING;

INSERT INTO routine_templates (
		id,
		player_id,
		name,
		description,
		is_system_template,
		created_at,
		updated_at
	)
VALUES (
		'01a2a959-3efa-782b-af76-1305f3e34c62',
		NULL,
		'Pre-Match Warm-Up',
		'Loosen up on the twenties, close the cricket numbers, then finish a few common outshots.',
		TRUE,
		now(),
		now()
	) ON CONFLICT (id) DO NOTHING;

INSERT INTO routine_steps (
		id,
		routine_template_id,
		exercise_template_id,
		sequence_number,
		duration_type_id,
		duration_value,
		configuration,
		created_at
	)
VALUES
	(
		'01a2a959-3efa-7ca9-987b-d9758566b320',
		'01a2a959-3efa-782b-af76-1305f3e34c62',
		'01a2a959-3ef9-7f57-836a-b37b4f41e100',
		1,
		2,
		10,
		NULL,
		now()
	),
	(
		'01a2a959-3efa-73ce-a4f4-c5fb1c8b442a',
		'01a2a959-3efa-782b-af76-1305f3e34c62',
		'01a2a959-3d5d-7dd6-9ed1-6639636ddc1b',
		2,
		2,
		5,
		NULL,
		now()
	),
	(
		'01a2a959-3efa-7d79-8a91-1e083c3e6bc6',
		'01a2a959-3efa-782b-af76-1305f3e34c62',
		'01a2a959-3e2c-72b6-aabc-eda76fedcdef',
		3,
		2,
		5,
		NULL,
		now()
	) ON CONFLICT (id) DO NOTHING;

COMMIT;
