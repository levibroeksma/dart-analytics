-- database/seeds/0095_marks_to_close_exercise_type.sql
--
-- ============================================================
-- Seed: 0095_marks_to_close_exercise_type.sql
--
-- Purpose:
-- Insert the MARKS_TO_CLOSE exercise type, its v1 ruleset and the
-- A1 Routine system template, so the exercise appears in the
-- routine builder's catalog (v_exercise_template_catalog) as a
-- routine step. Rules:
-- docs/game-rules/training/exercises/a1-routine.md.
-- No routine is seeded: V1 is a routine step only.
--
-- The template pins its ruleset version directly (migration
-- 0035's column), resolved by implementation_key like 0019.
-- The default configuration is empty: the targets (20 down to
-- 13, then the bull), five marks to close and the two-hit
-- threshold are fixed in V1. The run ends when every target is
-- closed, or when the routine step's time runs out.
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
		'0199a000-0000-7000-8000-000000000013',
		'MARKS_TO_CLOSE',
		'A1 Routine',
		'Group around the top of the board: one visit at each open target from 20 down to 13, then the bull, every round. With two or more darts on target, each hit is a mark; five marks close a target.',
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
		'0199a100-0000-7000-8000-000000000013',
		'0199a000-0000-7000-8000-000000000013',
		'MARKS_TO_CLOSE_V1',
		1,
		'Initial A1 Routine ruleset: targets 20 to 13 and the bull (either bull), any bed counts; a visit with 2+ hits adds a mark per hit, capped at 5; closed targets are skipped; the run ends when all nine are closed.',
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
		'0199b000-0000-7000-8000-00000000001d',
		'0199a000-0000-7000-8000-000000000013',
		(
			SELECT id FROM exercise_ruleset_versions
			WHERE implementation_key = 'MARKS_TO_CLOSE_V1'
		),
		NULL,
		'A1 Routine',
		'Five marks on 20 to 13 and the bull, two hits a visit.',
		'{}'::jsonb,
		TRUE,
		now(),
		now()
	) ON CONFLICT (id) DO NOTHING;

COMMIT;
