-- ============================================================
-- Seed: 20261225231354_random_targets_exercise_type.sql
--
-- Purpose:
-- Insert the RANDOM_TARGETS exercise type, its v1 ruleset and the
-- Random Targets system template, so the exercise appears in the
-- routine builder's catalog (v_exercise_template_catalog) as a
-- routine step. Rules:
-- docs/game-rules/training/exercises/random-targets.md.
--
-- The template pins its ruleset version directly, resolved by
-- implementation_key. The default configuration is empty:
-- the full board is drawn from in V1 and the server mints
-- drawSeed for each run.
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
		'01a2af7b-78fe-7e7b-ae02-d8a0a96e313b',
		'RANDOM_TARGETS',
		'Random Targets',
		'Three random targets every visit, one per dart, anywhere on the board. Only the exact bed counts.',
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
		'01a2af7b-78ff-7798-8b18-5dafad91d53e',
		'01a2af7b-78fe-7e7b-ae02-d8a0a96e313b',
		'RANDOM_TARGETS_V1',
		1,
		'Initial Random Targets ruleset: every visit draws three beds from the 62 of the board, no number twice in a visit, one per dart; a dart hits only in its own bed, a single in either single ring; the run ends when the time runs out.',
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
		'01a2af7b-78ff-7c04-8adf-7c3c531213d5',
		'01a2af7b-78fe-7e7b-ae02-d8a0a96e313b',
		(
			SELECT id FROM exercise_ruleset_versions
			WHERE implementation_key = 'RANDOM_TARGETS_V1'
		),
		NULL,
		'Random Targets',
		'Three new targets every visit. Hit each one with its own dart.',
		'{}'::jsonb,
		TRUE,
		now(),
		now()
	) ON CONFLICT (id) DO NOTHING;

COMMIT;
