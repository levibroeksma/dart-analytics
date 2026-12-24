-- ============================================================
-- Seed: 20261224183850_doubles_training_v3_ruleset.sql
--
-- Purpose:
-- Seed reference data for Doubles Training V3: Easy or Hard against
-- the clock for one player, a finished run starting again on the
-- first target until the time is up — see
-- app/src/modules/game/doubles-training.engine.module.ts. No new
-- game_types row: DOUBLES_TRAINING_V3 is a new ruleset_versions row
-- under the DOUBLES_TRAINING game type an earlier seed already
-- created.
--
-- No new configuration_templates row: the setup controller reuses the
-- V1 preset as its templateRef and supplies mode, order_mode,
-- target_order, duration_type and duration_value through its
-- configOverrides.
--
-- Capability rows: DOUBLES_TRAINING_V3 + RECREATIONAL + DETAILED_DARTS
-- and DOUBLES_TRAINING_V3 + ANALYTICS + VISUAL_BOARD, mirroring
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
        '01a2a959-4a5b-73de-a495-6d367c65c7f4',
        '0198f000-0000-7000-8000-000000000006',
        'DOUBLES_TRAINING_V3',
        3,
        'Doubles Training V3: Easy or Hard against the clock for one player; a finished run starts again on the first target until 3 to 30 minutes are up.',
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
            ('DOUBLES_TRAINING_V3', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('DOUBLES_TRAINING_V3', 'ANALYTICS', 'VISUAL_BOARD')
    ) AS declared(ruleset_key, capture_key, input_key)
    JOIN ruleset_versions rv ON rv.implementation_key = declared.ruleset_key
    JOIN capture_modes cm ON cm.implementation_key = declared.capture_key
    JOIN input_modes im ON im.implementation_key = declared.input_key ON CONFLICT DO NOTHING;
COMMIT;
