-- ============================================================
-- Seed: 20261224183827_cricket_v3_ruleset.sql
--
-- Purpose:
-- Seed reference data for Cricket V3: solo runs against the clock —
-- see app/src/modules/game/cricket.engine.module.ts. No new
-- game_types row: CRICKET_V3 is a new ruleset_versions row under the
-- CRICKET game type an earlier seed created.
--
-- No new configuration_templates row: the setup controller always
-- supplies the duration through its configOverrides.
--
-- Capability rows: CRICKET_V3 + RECREATIONAL + DETAILED_DARTS and
-- CRICKET_V3 + ANALYTICS + VISUAL_BOARD, mirroring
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
        '01a2a958-ef45-7a5d-aae7-a9a7770005a8',
        '0198f000-0000-7000-8000-00000000000a',
        'CRICKET_V3',
        3,
        'Cricket V3: solo against the clock, 3 to 30 minutes. Closing every objective starts a new run until time is up; the visit in hand is played out.',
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
            ('CRICKET_V3', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('CRICKET_V3', 'ANALYTICS', 'VISUAL_BOARD')
    ) AS declared(ruleset_key, capture_key, input_key)
    JOIN ruleset_versions rv ON rv.implementation_key = declared.ruleset_key
    JOIN capture_modes cm ON cm.implementation_key = declared.capture_key
    JOIN input_modes im ON im.implementation_key = declared.input_key ON CONFLICT DO NOTHING;
COMMIT;
