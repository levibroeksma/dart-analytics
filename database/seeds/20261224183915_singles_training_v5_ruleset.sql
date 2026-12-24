-- ============================================================
-- Seed: 20261224183915_singles_training_v5_ruleset.sql
--
-- Purpose:
-- Seed reference data for Singles Training V5: V4's settings against
-- the clock, for one player. A run that ends, cleared or failed,
-- starts the next one until the minutes are up; see
-- app/src/modules/game/singles-training.engine.module.ts. No new
-- game_types row: SINGLES_V5 is a new ruleset_versions row under the
-- SINGLES_TRAINING game type an earlier seed already created. No new
-- configuration_templates row: the setup controller reuses the
-- existing presets and supplies every setting through its
-- configOverrides.
--
-- Capability rows: SINGLES_V5 + RECREATIONAL + DETAILED_DARTS and
-- SINGLES_V5 + ANALYTICS + VISUAL_BOARD, mirroring
-- app/src/lib/game/rulesets/capabilities.ts.
--
-- Three GAME exercise templates for the routine picker, pinned to
-- SINGLES_V5: 1-20 plus bull, 1-20 only (PAW), and 180 scoring.
-- default_configuration carries every SinglesV5Config key;
-- duration_value is a default the step's minutes overwrite at start
-- (ROUTINE_GAME_STEPS, D340).
-- ============================================================
BEGIN;
INSERT INTO ruleset_versions (
        id,
        game_type_id,
        implementation_key,
        version_number,
        description,
        created_at
    )
VALUES (
        '01a2a959-aaa0-7487-a0dd-c0b4f9b39428',
        '0198f000-0000-7000-8000-000000000003',
        'SINGLES_V5',
        5,
        'Singles Training V5: V4''s settings against the clock, solo. A run that ends, cleared or failed, starts the next one until 3 to 30 minutes are up; the best run counts.',
        now()
    ) ON CONFLICT (id) DO NOTHING;

INSERT INTO ruleset_version_capabilities (
        ruleset_version_id,
        capture_mode_id,
        input_mode_id,
        created_at
    )
SELECT rv.id,
    cm.id,
    im.id,
    now()
FROM (
        VALUES
            ('SINGLES_V5', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('SINGLES_V5', 'ANALYTICS', 'VISUAL_BOARD')
    ) AS declared(ruleset_key, capture_key, input_key)
    JOIN ruleset_versions rv ON rv.implementation_key = declared.ruleset_key
    JOIN capture_modes cm ON cm.implementation_key = declared.capture_key
    JOIN input_modes im ON im.implementation_key = declared.input_key ON CONFLICT DO NOTHING;

INSERT INTO exercise_templates (id, exercise_type_id, exercise_ruleset_version_id, game_type_id, game_ruleset_version_id, name, description, default_configuration, is_system_template, created_at, updated_at)
VALUES
    ('01a2a959-aaa0-7d44-b25d-a23359807c8c',
     (SELECT id FROM exercise_types WHERE implementation_key = 'GAME'), NULL,
     (SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'),
     (SELECT id FROM ruleset_versions WHERE implementation_key = 'SINGLES_V5'),
     'Singles Training', 'Three darts at each number, 1 to 20 and then the bull. Single 1, double 2, treble 3. Runs restart at 1 until time runs out; your best run counts.',
     '{"order_mode":"LOW_TO_HIGH","target_set":"NUMBERS_AND_BULL","target_order":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,25],"difficulty":"EASY","scoring_mode":"STANDARD","points_single":1,"points_double":2,"points_treble":3,"duration_type":"MINUTES","duration_value":10}'::jsonb,
     TRUE, now(), now()),
    ('01a2a959-aaa0-7406-9180-a0a9f8bd3ed0',
     (SELECT id FROM exercise_types WHERE implementation_key = 'GAME'), NULL,
     (SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'),
     (SELECT id FROM ruleset_versions WHERE implementation_key = 'SINGLES_V5'),
     'Singles Training — PAW', 'Three darts at each number, 1 to 20 without the bull. Single 1, double 2, treble 3. Runs restart at 1 until time runs out; your best run counts.',
     '{"order_mode":"LOW_TO_HIGH","target_set":"NUMBERS_ONLY","target_order":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20],"difficulty":"EASY","scoring_mode":"STANDARD","points_single":1,"points_double":2,"points_treble":3,"duration_type":"MINUTES","duration_value":10}'::jsonb,
     TRUE, now(), now()),
    ('01a2a959-aaa0-7895-9340-e9b1cdee8b40',
     (SELECT id FROM exercise_types WHERE implementation_key = 'GAME'), NULL,
     (SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'),
     (SELECT id FROM ruleset_versions WHERE implementation_key = 'SINGLES_V5'),
     'Singles Training — 180', 'Three darts at each number, 1 to 20. Single and double 1, treble 3, so a perfect run is 180. Runs restart at 1 until time runs out; your best run counts.',
     '{"order_mode":"LOW_TO_HIGH","target_set":"NUMBERS_ONLY","target_order":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20],"difficulty":"EASY","scoring_mode":"ONE_EIGHTY","points_single":1,"points_double":2,"points_treble":3,"duration_type":"MINUTES","duration_value":10}'::jsonb,
     TRUE, now(), now())
ON CONFLICT (id) DO NOTHING;
COMMIT;
