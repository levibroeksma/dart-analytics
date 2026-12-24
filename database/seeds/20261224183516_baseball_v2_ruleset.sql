-- ============================================================
-- Seed: 20261224183516_baseball_v2_ruleset.sql
--
-- Purpose:
-- Seed reference data for Baseball Darts V2: the solo timed mode, in
-- which games of nine innings repeat until the clock ends — see
-- app/src/modules/game/baseball.engine.module.ts. No new game_types
-- row: BASEBALL_V2 is a new ruleset_versions row under the BASEBALL
-- game type an earlier seed already created.
--
-- No new configuration_templates row: the setup controller reuses the
-- nine-innings preset and always supplies duration_type and
-- duration_value through its configOverrides.
--
-- One GAME exercise template offers the timed mode as a routine step.
-- The step's minutes replace duration_value when the step starts.
--
-- Capability rows: BASEBALL_V2 + RECREATIONAL + DETAILED_DARTS and
-- BASEBALL_V2 + ANALYTICS + VISUAL_BOARD, mirroring
-- app/src/lib/game/rulesets/capabilities.ts.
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
        '01a2a956-0682-7242-a11a-dacb9825d714',
        '0198f000-0000-7000-8000-00000000000c',
        'BASEBALL_V2',
        2,
        'Baseball Darts V2: the solo timed mode. Games of nine innings, scored as in V1, repeat for 3-30 minutes; the visit at the board when time runs out is played out. The best finished game counts.',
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
            ('BASEBALL_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('BASEBALL_V2', 'ANALYTICS', 'VISUAL_BOARD')
    ) AS declared(ruleset_key, capture_key, input_key)
    JOIN ruleset_versions rv ON rv.implementation_key = declared.ruleset_key
    JOIN capture_modes cm ON cm.implementation_key = declared.capture_key
    JOIN input_modes im ON im.implementation_key = declared.input_key ON CONFLICT DO NOTHING;

INSERT INTO exercise_templates (id, exercise_type_id, exercise_ruleset_version_id, game_type_id, game_ruleset_version_id, name, description, default_configuration, is_system_template, created_at, updated_at)
VALUES
    ('01a2a956-0683-7e76-b644-760aae08feb9',
     (SELECT id FROM exercise_types WHERE implementation_key = 'GAME'), NULL,
     (SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'),
     (SELECT id FROM ruleset_versions WHERE implementation_key = 'BASEBALL_V2'),
     'Baseball Darts', 'Nine innings, three darts at the inning''s number: single 1 run, double 2, treble 3. A new game starts after inning 9 until time runs out. Your best game counts.',
     '{"duration_type":"MINUTES","duration_value":10}'::jsonb,
     TRUE, now(), now())
ON CONFLICT (id) DO NOTHING;
COMMIT;
