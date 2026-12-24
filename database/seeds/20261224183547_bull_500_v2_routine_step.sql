-- ============================================================
-- Seed: 20261224183547_bull_500_v2_routine_step.sql
--
-- Purpose:
-- Seed reference data for Bull 500 V2: V1's rules plus an optional time
-- limit (3-30 minutes). A run that reaches 500 before the time is up is
-- followed by a new run; the session keeps the runs completed and the
-- best run (app/src/modules/game/bull-500.engine.module.ts). No new
-- game_types row: BULL_500_V2 is a new ruleset_versions row under the
-- BULL_500 game type an earlier seed already created.
--
-- No new configuration_templates row: the setup controller reuses the
-- existing preset and always supplies duration_type and duration_value
-- through its configOverrides.
--
-- Capability rows: BULL_500_V2 + RECREATIONAL + DETAILED_DARTS and
-- BULL_500_V2 + ANALYTICS + VISUAL_BOARD, mirroring
-- app/src/lib/game/rulesets/capabilities.ts.
--
-- One GAME exercise template for the routine picker, pinned to
-- BULL_500_V2. Its duration_value is a default the step's minutes
-- overwrite at start (ROUTINE_GAME_STEPS, D340).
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
        '01a2a956-7d86-773a-89e7-4f270ef652a3',
        '0198f000-0000-7000-8000-000000000013',
        'BULL_500_V2',
        2,
        'Bull 500 V2: V1''s rules (a bull unlocks the visit, then every 20 scores, first to 500) with an optional time limit of 3 to 30 minutes. In a timed session a completed run is followed by a new one until time is up; the visit open at time up is played out.',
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
            ('BULL_500_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('BULL_500_V2', 'ANALYTICS', 'VISUAL_BOARD')
    ) AS declared(ruleset_key, capture_key, input_key)
    JOIN ruleset_versions rv ON rv.implementation_key = declared.ruleset_key
    JOIN capture_modes cm ON cm.implementation_key = declared.capture_key
    JOIN input_modes im ON im.implementation_key = declared.input_key ON CONFLICT DO NOTHING;

INSERT INTO exercise_templates (
        id,
        exercise_type_id,
        exercise_ruleset_version_id,
        game_type_id,
        game_ruleset_version_id,
        name,
        description,
        default_configuration,
        is_system_template,
        created_at,
        updated_at
    )
VALUES (
        '01a2a956-7d87-7963-9d86-e4aa4e2b2228',
        (SELECT id FROM exercise_types WHERE implementation_key = 'GAME'),
        NULL,
        '0198f000-0000-7000-8000-000000000013',
        '01a2a956-7d86-773a-89e7-4f270ef652a3',
        'Bull 500',
        'Hit a bull to unlock the visit, then score 20s to 500. Runs restart until time is up.',
        '{"target":500,"live_number":20,"duration_type":"MINUTES","duration_value":10}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
