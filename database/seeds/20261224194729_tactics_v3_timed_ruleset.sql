-- ============================================================
-- Seed: 20261224194729_tactics_v3_timed_ruleset.sql
--
-- Purpose:
-- Seed reference data for Tactics V3: a solo run on a clock. Closing
-- all nine objectives starts a new run until the minutes are up — see
-- app/src/modules/game/tactics.engine.module.ts. No new game_types
-- row: TACTICS_V3 is a new ruleset_versions row under the TACTICS
-- game type seed 0034 created.
--
-- One GAME exercise template pins TACTICS_V3, so a routine can run it
-- as a step; the step's minutes overwrite duration_value at start
-- (ROUTINE_GAME_STEPS, D340).
--
-- No new configuration_templates row: the setup controller reuses
-- 0034's preset and supplies both V3 fields through configOverrides.
--
-- Capability rows: TACTICS_V3 + RECREATIONAL + DETAILED_DARTS and
-- TACTICS_V3 + ANALYTICS + VISUAL_BOARD, mirroring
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
        '01a2a998-20d4-730e-a878-3b55740e0bf1',
        '0198f000-0000-7000-8000-00000000000b',
        'TACTICS_V3',
        3,
        'Tactics V3: a solo run on a clock — closing all nine objectives starts a new run on a clean board until the minutes are up.',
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
            ('TACTICS_V3', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('TACTICS_V3', 'ANALYTICS', 'VISUAL_BOARD')
    ) AS declared(ruleset_key, capture_key, input_key)
    JOIN ruleset_versions rv ON rv.implementation_key = declared.ruleset_key
    JOIN capture_modes cm ON cm.implementation_key = declared.capture_key
    JOIN input_modes im ON im.implementation_key = declared.input_key ON CONFLICT DO NOTHING;

INSERT INTO exercise_templates (id, exercise_type_id, exercise_ruleset_version_id, game_type_id, game_ruleset_version_id, name, description, default_configuration, is_system_template, created_at, updated_at)
VALUES
    ('01a2a998-20d5-7e85-bbb7-cf32fb54108e',
     (SELECT id FROM exercise_types WHERE implementation_key = 'GAME'), NULL,
     '0198f000-0000-7000-8000-00000000000b',
     '01a2a998-20d4-730e-a878-3b55740e0bf1',
     'Tactics', 'Close 20 to 15, the bull, Doubles and Triples. Closed all nine? Start again until time runs out.',
     '{"duration_type":"MINUTES","duration_value":10}'::jsonb,
     TRUE, now(), now())
ON CONFLICT (id) DO NOTHING;

UPDATE exercise_templates SET difficulty_tag_id = (SELECT t.id FROM tags t JOIN tag_axes a ON a.id = t.tag_axis_id WHERE a.implementation_key = 'DIFFICULTY' AND t.implementation_key = 'ADVANCED') WHERE id = '01a2a998-20d5-7e85-bbb7-cf32fb54108e';

COMMIT;
