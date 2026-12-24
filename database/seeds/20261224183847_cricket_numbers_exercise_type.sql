-- ============================================================
-- Seed: 20261224183847_cricket_numbers_exercise_type.sql
--
-- Purpose:
-- Insert the CRICKET_NUMBERS exercise type, its v1 ruleset and the
-- Cricket Numbers system template, so the exercise appears in the
-- routine builder's catalog (v_exercise_template_catalog) as a
-- routine step. Rules:
-- docs/game-rules/training/exercises/cricket-numbers.md.
--
-- The template pins its ruleset version directly, resolved by
-- implementation_key. The default configuration is empty:
-- the numbers and the three marks are fixed in V1.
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
		'01a2a959-3d5c-771d-8264-c3a61a7f82b1',
		'CRICKET_NUMBERS',
		'Cricket Numbers',
		'Close 20 down to 15 and the bull in order, three marks each. Lap after lap until the time runs out.',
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
		'01a2a959-3d5d-7dc2-bf00-c8df8ee8ad72',
		'01a2a959-3d5c-771d-8264-c3a61a7f82b1',
		'CRICKET_NUMBERS_V1',
		1,
		'Initial Cricket Numbers ruleset: 20, 19, 18, 17, 16, 15 and the bull in order; a single is one mark, a double two and a treble three, the outer bull one and the bullseye two; three marks close a number and the next dart goes at the next one; extra marks do not carry over; a new lap follows the bull; the run ends when the time runs out.',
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
		'01a2a959-3d5d-7dd6-9ed1-6639636ddc1b',
		'01a2a959-3d5c-771d-8264-c3a61a7f82b1',
		(
			SELECT id FROM exercise_ruleset_versions
			WHERE implementation_key = 'CRICKET_NUMBERS_V1'
		),
		NULL,
		'Cricket Numbers',
		'Three marks each on 20 down to 15 and the bull.',
		'{}'::jsonb,
		TRUE,
		now(),
		now()
	) ON CONFLICT (id) DO NOTHING;

COMMIT;
