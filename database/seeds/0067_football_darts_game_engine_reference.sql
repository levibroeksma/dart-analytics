-- ============================================================
-- Seed: 0067_football_darts_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Football Darts v1: a 1v1 game. Every
-- visit starts without the ball; either bull wins it, and every
-- double after that in the same visit is one goal. The first seat
-- to 10 goals wins at once.
-- Without this seed there is no game type, ruleset version, or
-- preset to start a session from — POST /api/sessions has nothing
-- to look up for FOOTBALL_DARTS_V1.
--
-- UUID allocation (continues the 0003 range, next after 0066's
-- Hare and Hounds rows):
-- - 0198f000-...-000000000019 game_types              (FOOTBALL_DARTS)
-- - 0198f100-...-000000000030 ruleset_versions        (FOOTBALL_DARTS_V1)
-- - 0198f300-...-000000000027 configuration_templates (Football Darts)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — FootballDartsConfig is a
-- strict object of one locked literal, so the preset carries
-- `{"goals_to_win": 10}`.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capability: FOOTBALL_DARTS_V1 + RECREATIONAL + DETAILED_DARTS and
-- FOOTBALL_DARTS_V1 + ANALYTICS + VISUAL_BOARD are declared in
-- seeds/0007_ruleset_version_capabilities.sql, the running ledger.
-- verification/0067_football_darts_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-000000000019',
        'FOOTBALL_DARTS',
        'Football Darts',
        'Win the ball with the bull, then score a goal with every double in the same visit; first to 10 goals.',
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
        '0198f100-0000-7000-8000-000000000030',
        '0198f000-0000-7000-8000-000000000019',
        'FOOTBALL_DARTS_V1',
        1,
        'Initial Football Darts ruleset: two seats; three darts a visit; every visit starts without possession; either bull gains it; while in possession every double scores one goal; possession ends with the visit; the first seat to 10 goals wins at once.',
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
        '0198f300-0000-7000-8000-000000000027',
        '0198f000-0000-7000-8000-000000000019',
        NULL,
        'Football Darts',
        'First to 10 goals, any double scores with the ball, seat 1 throws first.',
        '{"goals_to_win": 10}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
