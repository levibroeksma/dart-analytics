-- ============================================================
-- Seed: 0105_singles_training_v4_ruleset.sql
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
-- UUID allocation:
-- - 0198f100-...-000050 ruleset_versions (SINGLES_V4)
--
-- Capability: SINGLES_V4 + RECREATIONAL + DETAILED_DARTS and
-- SINGLES_V4 + ANALYTICS + VISUAL_BOARD are declared in
-- seeds/0007_ruleset_version_capabilities.sql, not here;
-- verification/0007_capability_seed_checks.sql asserts the rows.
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
        '0198f100-0000-7000-8000-000000000050',
        '0198f000-0000-7000-8000-000000000003',
        'SINGLES_V4',
        4,
        'Singles Training V4: adds a Professional difficulty (all 3 darts must hit), a target set of 1-20 without the bull (PAW) and 180 Around the Clock scoring (single 1, double 1, treble 3 on 1-20), alongside V3''s order, difficulty and scoring settings.',
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
