-- ============================================================
-- Seed: 20261224161254_singles_training_v4_ruleset.sql
--
-- Purpose:
-- Seed reference data for Singles Training V4: V3's order, difficulty
-- and scoring settings plus a fourth difficulty (Professional), a
-- target set without the bull (PAW) and 180 Around the Clock scoring —
-- see app/src/modules/game/singles-training.engine.module.ts. No new
-- game_types row: SINGLES_V4 is a new ruleset_versions row under the
-- SINGLES_TRAINING game type an earlier seed already created.
--
-- No new configuration_templates row: the setup controller reuses the
-- existing presets and always supplies order_mode, target_set,
-- target_order, difficulty and scoring_mode through its
-- configOverrides.
--
-- Capability rows: SINGLES_V4 + RECREATIONAL + DETAILED_DARTS and
-- SINGLES_V4 + ANALYTICS + VISUAL_BOARD, mirroring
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
        '01a2a8d3-abf3-704a-aacb-e8e45f5c3cb3',
        '0198f000-0000-7000-8000-000000000003',
        'SINGLES_V4',
        4,
        'Singles Training V4: adds a Professional difficulty (all 3 darts must hit), a target set of 1-20 without the bull (PAW) and 180 Around the Clock scoring (single 1, double 1, treble 3 on 1-20), alongside V3''s order, difficulty and scoring settings.',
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
            ('SINGLES_V4', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('SINGLES_V4', 'ANALYTICS', 'VISUAL_BOARD')
    ) AS declared(ruleset_key, capture_key, input_key)
    JOIN ruleset_versions rv ON rv.implementation_key = declared.ruleset_key
    JOIN capture_modes cm ON cm.implementation_key = declared.capture_key
    JOIN input_modes im ON im.implementation_key = declared.input_key ON CONFLICT DO NOTHING;
COMMIT;
