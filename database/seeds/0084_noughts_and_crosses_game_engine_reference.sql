-- ============================================================
-- Seed: 0084_noughts_and_crosses_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Noughts and Crosses v1: two seats in
-- setup order, a 3x3 grid of board beds (T9, Small 14, D2 / T5,
-- inner bull, Small 17 / Large 6, T7, D1; Large = inner single,
-- Small = outer single). A dart in a square's exact bed claims it
-- for the thrower; three in a row wins at once, nine claims with no
-- line draw. Without this seed there is no game type, ruleset
-- version, or preset to start a session from — POST /api/sessions
-- has nothing to look up for NOUGHTS_AND_CROSSES_V1.
--
-- UUID allocation (continues the 0003 range, next after 0083's
-- Poker Darts rows):
-- - 0198f000-...-00000000002a game_types              (NOUGHTS_AND_CROSSES)
-- - 0198f100-...-000000000041 ruleset_versions        (NOUGHTS_AND_CROSSES_V1)
-- - 0198f300-...-000000000038 configuration_templates (Noughts and Crosses)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — NoughtsAndCrossesConfig is a
-- strict empty object: the grid and every rule are locked.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capabilities: NOUGHTS_AND_CROSSES_V1 + ANALYTICS + VISUAL_BOARD only
-- (Small and Large squares are the outer and inner single bands,
-- which keypad entry cannot tell apart), declared in
-- seeds/0007_ruleset_version_capabilities.sql.
-- verification/0084_noughts_and_crosses_capability_checks.sql asserts it.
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
        '0198f000-0000-7000-8000-00000000002a',
        'NOUGHTS_AND_CROSSES',
        'Noughts and Crosses',
        'Tic-tac-toe on the board: hit a square''s exact bed to claim it; three in a row wins.',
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
        '0198f100-0000-7000-8000-000000000041',
        '0198f000-0000-7000-8000-00000000002a',
        'NOUGHTS_AND_CROSSES_V1',
        1,
        'Initial Noughts and Crosses ruleset: two seats in setup order (seat 1 X, seat 2 O); a 3x3 grid of beds, treble 9, outer single 14, double 2 / treble 5, inner bull, outer single 17 / inner single 6, treble 7, double 1; a dart in a square''s exact bed claims it for the thrower if unclaimed, and a claimed square is kept; up to three darts a visit, several claims a visit allowed; three in a row, column or diagonal wins at once; all nine claimed with no line is a draw.',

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
        '0198f300-0000-7000-8000-000000000038',
        '0198f000-0000-7000-8000-00000000002a',
        NULL,
        'Noughts and Crosses',
        'Preset grid, three in a row wins.',
        '{}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
