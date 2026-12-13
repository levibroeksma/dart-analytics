-- ============================================================
-- Seed: 0072_dolf_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for DOLF v1: a 1v1 game of twenty holes,
-- hole n at number n, par 0. Each counted dart scores against the
-- hole's number: treble -2, double -1, either single 0, any other
-- dart +1. An inner bull scores 0 and earns two extra darts
-- (stacking); an outer bull is thrown again and counts nothing.
-- The lowest total wins; level lowest totals are a tie.
-- Without this seed there is no game type, ruleset version, or
-- preset to start a session from — POST /api/sessions has nothing
-- to look up for DOLF_V1.
--
-- UUID allocation (continues the 0003 range, next after 0071's
-- Bowling Darts rows):
-- - 0198f000-...-00000000001e game_types              (DOLF)
-- - 0198f100-...-000000000035 ruleset_versions        (DOLF_V1)
-- - 0198f300-...-00000000002c configuration_templates (DOLF)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — DolfConfig is a
-- strict object of the locked hole count, so the preset carries
-- `{"holes": 20}`.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capability: DOLF_V1 + RECREATIONAL + DETAILED_DARTS and
-- DOLF_V1 + ANALYTICS + VISUAL_BOARD are declared in
-- seeds/0007_ruleset_version_capabilities.sql, the running ledger.
-- verification/0072_dolf_capability_checks.sql asserts them.
-- ============================================================
BEGIN;
-- ============================================================
-- Game type
-- ============================================================
INSERT INTO game_types (
        id,
        implementation_key,
        name,
        description,
        is_published,
        created_at,
        updated_at
    )
VALUES (
        '0198f000-0000-7000-8000-00000000001e',
        'DOLF',
        'DOLF',
        'Golf on the dartboard: twenty holes against par, eagles and birdies under, bogeys over. Lowest total wins.',
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
-- ============================================================
-- Ruleset version
-- ============================================================
INSERT INTO ruleset_versions (
        id,
        game_type_id,
        implementation_key,
        version_number,
        description,
        created_at
    )
VALUES (
        '0198f100-0000-7000-8000-000000000035',
        '0198f000-0000-7000-8000-00000000001e',
        'DOLF_V1',
        1,
        'Initial DOLF ruleset: two seats; twenty holes, hole n at number n, par 0; three counted darts a hole: treble -2, double -1, either single 0, any other dart (off-board included) +1; an inner bull scores 0 and earns two extra darts, stacking; an outer bull is thrown again and counts nothing; every seat plays each hole in seat order; lowest total wins; level lowest totals are a tie with no winner.',
        now()
    ) ON CONFLICT (id) DO NOTHING;
-- ============================================================
-- Configuration preset
-- ============================================================
INSERT INTO configuration_templates (
        id,
        game_type_id,
        player_id,
        name,
        description,
        configuration,
        is_system_template,
        created_at,
        updated_at
    )
VALUES (
        '0198f300-0000-7000-8000-00000000002c',
        '0198f000-0000-7000-8000-00000000001e',
        NULL,
        'DOLF',
        'Twenty holes against par, bull bonus on.',
        '{"holes": 20}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
