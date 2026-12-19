-- ============================================================
-- Seed: 0081_blackjack_darts_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Blackjack Darts v1: two to four seats in
-- setup order, one round. Each seat throws one visit of up to three
-- darts, adding board scores, and may stick after any dart; over 21
-- is a bust. 21 within two darts is a Blackjack and beats a plain
-- 21, then the higher total wins; a shared best hand is a draw.
-- Without this seed there is no game type, ruleset version, or
-- preset to start a session from — POST /api/sessions has nothing
-- to look up for BLACKJACK_DARTS_V1.
--
-- UUID allocation (continues the 0003 range, next after 0080's
-- Bingo Darts rows):
-- - 0198f000-...-000000000027 game_types              (BLACKJACK_DARTS)
-- - 0198f100-...-00000000003e ruleset_versions        (BLACKJACK_DARTS_V1)
-- - 0198f300-...-000000000035 configuration_templates (Blackjack Darts)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — BlackjackDartsConfig is a
-- strict empty object: every rule is locked.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capabilities: BLACKJACK_DARTS_V1 + RECREATIONAL + DETAILED_DARTS and
-- BLACKJACK_DARTS_V1 + ANALYTICS + VISUAL_BOARD (a stick and a
-- two-dart 21 are read off the darts thrown; a visit total cannot
-- carry them), declared in seeds/0007_ruleset_version_capabilities.sql.
-- verification/0081_blackjack_darts_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-000000000027',
        'BLACKJACK_DARTS',
        'Blackjack Darts',
        'One visit each, sticking after any dart; closest to 21 without going over wins, a two-dart 21 best of all.',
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
        '0198f100-0000-7000-8000-00000000003e',
        '0198f000-0000-7000-8000-000000000027',
        'BLACKJACK_DARTS_V1',
        1,
        'Initial Blackjack Darts ruleset: two to four seats in setup order, one round; each seat throws one visit of one to three darts, adding each dart''s board score, and may stick after any dart; a total over 21 is a bust and ends the visit at once; exactly 21 within the first two darts is a Blackjack, after the third a plain 21; Blackjack ranks above 21, above totals 20 to 0, above a bust; the single best hand wins, a shared best hand is a draw.',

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
        '0198f300-0000-7000-8000-000000000035',
        '0198f000-0000-7000-8000-000000000027',
        NULL,
        'Blackjack Darts',
        'Target 21, one visit each, stick after any dart.',
        '{}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
