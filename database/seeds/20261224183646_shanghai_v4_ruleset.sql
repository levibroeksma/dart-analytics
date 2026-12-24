-- ============================================================
-- Seed: 20261224183646_shanghai_v4_ruleset.sql
--
-- Purpose:
-- Seed reference data for Shanghai V4: V3's settings plus a timed
-- solo mode. A timed game restarts the round range until the minutes
-- are up, always score-only — see
-- app/src/modules/game/shanghai.engine.module.ts. No new game_types
-- row: SHANGHAI_V4 is a new ruleset_versions row under the SHANGHAI
-- game type an earlier seed created.
--
-- No new configuration_templates row: the setup controller reuses
-- the existing presets and always supplies every V4 field through
-- its configOverrides.
--
-- Capability rows: SHANGHAI_V4 + RECREATIONAL + DETAILED_DARTS and
-- SHANGHAI_V4 + ANALYTICS + VISUAL_BOARD, mirroring
-- app/src/lib/game/rulesets/capabilities.ts.
--
-- Two GAME exercise templates for the routine picker, pinned to
-- SHANGHAI_V4: rounds 1-10 and 11-20. default_configuration carries
-- all six ShanghaiV4Config keys and is valid as seeded;
-- duration_value is a default the step's minutes overwrite at start
-- (ROUTINE_GAME_STEPS). Their difficulty is the type's single
-- routine-step Difficulty, so difficulty_tag_id stays NULL.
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
        '01a2a957-650e-76dc-bb60-1c691352a82c',
        '0198f000-0000-7000-8000-000000000007',
        'SHANGHAI_V4',
        4,
        'Shanghai V4: adds a timed solo mode that restarts the round range until the minutes are up, score-only, alongside every V3 setting.',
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
            ('SHANGHAI_V4', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('SHANGHAI_V4', 'ANALYTICS', 'VISUAL_BOARD')
    ) AS declared(ruleset_key, capture_key, input_key)
    JOIN ruleset_versions rv ON rv.implementation_key = declared.ruleset_key
    JOIN capture_modes cm ON cm.implementation_key = declared.capture_key
    JOIN input_modes im ON im.implementation_key = declared.input_key ON CONFLICT DO NOTHING;

INSERT INTO exercise_templates (id, exercise_type_id, exercise_ruleset_version_id, game_type_id, game_ruleset_version_id, name, description, default_configuration, is_system_template, created_at, updated_at)
VALUES
    ('01a2a957-650f-79fa-8647-6a6c00702519',
     (SELECT id FROM exercise_types WHERE implementation_key = 'GAME'), NULL,
     (SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'),
     (SELECT id FROM ruleset_versions WHERE implementation_key = 'SHANGHAI_V4'),
     'Shanghai — 1 to 10', 'Three darts at each number from 1 to 10. Only the round''s own number scores. A new run starts until time runs out; your best run counts.',
     '{"difficulty":"NORMAL","range_start":1,"range_end":10,"instant_win":false,"duration_type":"MINUTES","duration_value":10}'::jsonb,
     TRUE, now(), now()),
    ('01a2a957-650f-7a5e-841b-fee1cf2e86b9',
     (SELECT id FROM exercise_types WHERE implementation_key = 'GAME'), NULL,
     (SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'),
     (SELECT id FROM ruleset_versions WHERE implementation_key = 'SHANGHAI_V4'),
     'Shanghai — 11 to 20', 'Three darts at each number from 11 to 20. Only the round''s own number scores. A new run starts until time runs out; your best run counts.',
     '{"difficulty":"NORMAL","range_start":11,"range_end":20,"instant_win":false,"duration_type":"MINUTES","duration_value":10}'::jsonb,
     TRUE, now(), now())
ON CONFLICT (id) DO NOTHING;
COMMIT;
