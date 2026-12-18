-- ============================================================
-- Seed: 0080_bingo_darts_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Bingo Darts v1: two to four seats, each
-- dealt a card of five numbers from 1-20 at setup, no number on two
-- cards. A dart on the thrower's own card marks its number (single
-- 1, double 2, treble 3); three marks close it, extra marks are
-- lost. The first seat to close its whole card wins at once.
-- Without this seed there is no game type, ruleset version, or
-- preset to start a session from — POST /api/sessions has nothing
-- to look up for BINGO_DARTS_V1.
--
-- UUID allocation (continues the 0003 range, next after 0079's
-- Scram rows):
-- - 0198f000-...-000000000026 game_types              (BINGO_DARTS)
-- - 0198f100-...-00000000003d ruleset_versions        (BINGO_DARTS_V1)
-- - 0198f300-...-000000000034 configuration_templates (Bingo Darts)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — BingoDartsConfig is a
-- strict object of `cards`, one per seat in seat order. Setup deals
-- fresh cards at Start and sends them as overrides; the preset holds
-- a valid two-seat deal so the template itself parses.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capabilities: BINGO_DARTS_V1 + RECREATIONAL + DETAILED_DARTS and
-- BINGO_DARTS_V1 + ANALYTICS + VISUAL_BOARD (a mark is read off each
-- dart's number and ring; a visit total cannot carry it), declared
-- in seeds/0007_ruleset_version_capabilities.sql.
-- verification/0080_bingo_darts_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-000000000026',
        'BINGO_DARTS',
        'Bingo Darts',
        'Each player is dealt five numbers; three marks close a number. First to close the whole card wins.',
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
        '0198f100-0000-7000-8000-00000000003d',
        '0198f000-0000-7000-8000-000000000026',
        'BINGO_DARTS_V1',
        1,
        'Initial Bingo Darts ruleset: two to four seats in setup order; each seat is dealt a card of five different numbers from 1-20 at setup, no number on two cards; a dart on the thrower''s own card marks that number, single 1, double 2, treble 3; three marks close a number and extra marks are lost; darts off the card, the bull and misses count for nothing; numbers close in any order; visits of three darts; the first seat to close its whole card wins at once.',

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
        '0198f300-0000-7000-8000-000000000034',
        '0198f000-0000-7000-8000-000000000026',
        NULL,
        'Bingo Darts',
        'Five numbers a card, dealt at random; first to close the card wins.',
        '{"cards": [[2, 7, 11, 15, 19], [4, 8, 13, 17, 20]]}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
