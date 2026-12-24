-- ============================================================
-- Seed: 20261224182554_thirty_minute_session_routine.sql
--
-- Purpose:
-- Insert the system routine "Thirty-Minute Session"
-- (docs/game-rules/training/routines/thirty-minute-session.md) and
-- the two GAME exercise templates it needs: Bob's 27 pinned to
-- BOBS27_V3 and Speed 501 pinned to 501_V3. Both templates also
-- show in the routine builder's picker.
--
-- Steps 1 and 2 reuse seeded templates: "Around the Clock — 1 dart"
-- (0028) and "Score Training (timed)" (0022).
--
-- Every duration_value in a default_configuration is a default the
-- step's own minutes overwrite at start (ROUTINE_GAME_STEPS).
--
-- Must sort after 20261224182553_bobs27_v3_ruleset.sql, which seeds
-- the BOBS27_V3 row the first template looks up.
-- ============================================================
BEGIN;

INSERT INTO exercise_templates (id, exercise_type_id, exercise_ruleset_version_id, game_type_id, game_ruleset_version_id, name, description, default_configuration, is_system_template, created_at, updated_at)
VALUES
    ('01a2a94d-7154-7521-8f22-ad3f5a296bc7',
     (SELECT id FROM exercise_types WHERE implementation_key = 'GAME'), NULL,
     (SELECT id FROM game_types WHERE implementation_key = 'BOBS27'),
     (SELECT rv.id FROM ruleset_versions rv JOIN game_types gt ON gt.id = rv.game_type_id WHERE gt.implementation_key = 'BOBS27' AND rv.implementation_key = 'BOBS27_V3'),
     'Bob''s 27 (timed)', 'Every double from 1 to 20, then the bull, 3 darts each. Start at 27; a hit adds, a blank visit subtracts. The run ends after the bull or when the time is up.',
     '{"start_score":27,"bull_hit_value":50,"miss_penalty_multiplier":1,"mode":"EASY","duration_type":"MINUTES","duration_value":10}'::jsonb,
     TRUE, now(), now()),
    ('01a2a94d-7154-79c5-8770-8e556e6e0747',
     (SELECT id FROM exercise_types WHERE implementation_key = 'GAME'), NULL,
     (SELECT id FROM game_types WHERE implementation_key = '501'),
     (SELECT rv.id FROM ruleset_versions rv JOIN game_types gt ON gt.id = rv.game_type_id WHERE gt.implementation_key = '501' AND rv.implementation_key = '501_V3'),
     'Speed 501', 'As many 501 legs as you can finish before the time is up. Double out; an unfinished leg does not count.',
     '{"starting_score":501,"check_in":"STRAIGHT_IN","check_out":"DOUBLE_OUT","max_darts_per_turn":3,"max_visit_score":180,"duration_type":"MINUTES","duration_value":5,"legs":null,"sets":null,"win_by_two":null}'::jsonb,
     TRUE, now(), now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO routine_templates (id, player_id, name, description, is_system_template, created_at, updated_at)
VALUES (
        '01a2a94c-9c60-72d5-9471-a09a36d7ce2c',
        NULL,
        'Thirty-Minute Session',
        'Loosen up, score, hit doubles, then play 501 against the clock — 30 minutes.',
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;

INSERT INTO routine_steps (id, routine_template_id, exercise_template_id, sequence_number, duration_type_id, duration_value, configuration, created_at)
VALUES
    ('01a2a94d-7154-7da7-8ec3-28398764d355', '01a2a94c-9c60-72d5-9471-a09a36d7ce2c', '0199b000-0000-7000-8000-00000000000b', 1, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 5, NULL, now()),
    ('01a2a94d-7154-7823-a951-92bd1a5e7c20', '01a2a94c-9c60-72d5-9471-a09a36d7ce2c', '0199b000-0000-7000-8000-000000000005', 2, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    ('01a2a94d-7154-7884-b792-41cebe86b4fa', '01a2a94c-9c60-72d5-9471-a09a36d7ce2c', '01a2a94d-7154-7521-8f22-ad3f5a296bc7', 3, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    ('01a2a94c-9c61-7e5c-bf9f-c2c3341df5c5', '01a2a94c-9c60-72d5-9471-a09a36d7ce2c', '01a2a94d-7154-79c5-8770-8e556e6e0747', 4, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 5, NULL, now())
ON CONFLICT (id) DO NOTHING;

COMMIT;
