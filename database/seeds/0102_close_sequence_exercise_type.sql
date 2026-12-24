-- database/seeds/0102_close_sequence_exercise_type.sql
--
-- ============================================================
-- Seed: 0102_close_sequence_exercise_type.sql
--
-- Purpose:
-- Insert the CLOSE_SEQUENCE exercise type, its v1 ruleset and the
-- Mikko's Megatrain system template, so the exercise appears in the
-- routine builder's catalog (v_exercise_template_catalog) as a
-- routine step. Rules:
-- docs/game-rules/training/exercises/mikkos-megatrain.md.
-- No routine is seeded: V1 is a routine step only.
--
-- The template pins its ruleset version directly (migration
-- 0035's column), resolved by implementation_key like 0019.
-- The default configuration is empty: the twenty targets and the
-- two hits that close one are fixed in V1. The run ends when the
-- bullseye closes, or when the routine step's time runs out.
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
		'0199a000-0000-7000-8000-00000000001a',
		'CLOSE_SEQUENCE',
		'Mikko''s Megatrain',
		'Close twenty targets in order, treble 20 before every other one, with two hits in a visit. Fewest darts wins.',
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
		'0199a100-0000-7000-8000-00000000001a',
		'0199a000-0000-7000-8000-00000000001a',
		'CLOSE_SEQUENCE_V1',
		1,
		'Initial Close Sequence ruleset: treble 20 alternates with D20, D18, T19, D16, T18, D12, D10, T17, D8 and the bullseye; two hits in a visit of three darts close a target; a hit with only the last dart carries over and the next visit''s first dart may complete it; the run ends when the bullseye closes.',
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
		'0199b000-0000-7000-8000-000000000024',
		'0199a000-0000-7000-8000-00000000001a',
		(
			SELECT id FROM exercise_ruleset_versions
			WHERE implementation_key = 'CLOSE_SEQUENCE_V1'
		),
		NULL,
		'Mikko''s Megatrain',
		'Twenty targets, treble 20 at every other stop, two hits to close each.',
		'{}'::jsonb,
		TRUE,
		now(),
		now()
	) ON CONFLICT (id) DO NOTHING;

COMMIT;
