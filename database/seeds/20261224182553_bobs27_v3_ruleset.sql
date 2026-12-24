-- ============================================================
-- Seed: 20261224182553_bobs27_v3_ruleset.sql
--
-- Purpose:
-- Seed reference data for Bob's 27 V3: V2's Easy run against a
-- 3 to 30 minute clock, so the game can be a routine step — see
-- app/src/modules/game/bobs27.engine.module.ts. No new game_types
-- row: BOBS27_V3 is a new ruleset_versions row under the BOBS27
-- game type 0003 already seeded.
--
-- No new configuration_templates row: no setup screen starts a V3
-- session. The routine's exercise template carries its configuration
-- (20261224182554_thirty_minute_session_routine.sql).
--
-- Capability rows mirror app/src/lib/game/rulesets/capabilities.ts.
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
        '01a2a94d-6c74-78e3-a94a-80fcaeb03f45',
        '0198f000-0000-7000-8000-000000000005',
        'BOBS27_V3',
        3,
        'Bob''s 27 V3: Easy against a clock — one run that ends after the bull visit or when 3 to 30 minutes run out, whichever comes first.',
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
            ('BOBS27_V3', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('BOBS27_V3', 'ANALYTICS', 'VISUAL_BOARD')
    ) AS declared(ruleset_key, capture_key, input_key)
    JOIN ruleset_versions rv ON rv.implementation_key = declared.ruleset_key
    JOIN capture_modes cm ON cm.implementation_key = declared.capture_key
    JOIN input_modes im ON im.implementation_key = declared.input_key ON CONFLICT DO NOTHING;
COMMIT;
