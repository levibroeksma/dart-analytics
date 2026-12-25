-- ============================================================
-- Seed: 20261224183828_cricket_routine_template.sql
--
-- Purpose:
-- One GAME exercise template for the routine picker, pinned to
-- CRICKET_V3 (the cricket_v3_ruleset seed). duration_value is a
-- default the step's minutes overwrite at start (ROUTINE_GAME_STEPS,
-- D340).
-- ============================================================
BEGIN;

INSERT INTO exercise_templates (id, exercise_type_id, exercise_ruleset_version_id, game_type_id, game_ruleset_version_id, name, description, default_configuration, is_system_template, created_at, updated_at)
VALUES
    ('01a2a958-f04b-737c-9ae8-ee2c2b29db39',
     (SELECT id FROM exercise_types WHERE implementation_key = 'GAME'), NULL,
     (SELECT id FROM game_types WHERE implementation_key = 'CRICKET'),
     (SELECT rv.id FROM ruleset_versions rv JOIN game_types gt ON gt.id = rv.game_type_id WHERE gt.implementation_key = 'CRICKET' AND rv.implementation_key = 'CRICKET_V3'),
     'Cricket', 'Close 20 to 15 and the bull with three marks each, in any order. Every close-out starts a new run on a clean board until time runs out.',
     '{"duration_type":"MINUTES","duration_value":10}'::jsonb,
     TRUE, now(), now())
ON CONFLICT (id) DO NOTHING;

COMMIT;
