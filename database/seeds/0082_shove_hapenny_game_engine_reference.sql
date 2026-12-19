-- ============================================================
-- Seed: 0082_shove_hapenny_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Shove Ha'penny v1: two seats in setup
-- order closing beds 1 to 9. A dart on a bed marks it (single 1,
-- double 2, treble 3); three marks close a bed and the surplus is
-- gifted to the opponent's same bed, any past its three lost. The
-- first seat to close all nine beds wins at once; a dart closing
-- both seats' last bed wins for the thrower.
-- Without this seed there is no game type, ruleset version, or
-- preset to start a session from — POST /api/sessions has nothing
-- to look up for SHOVE_HAPENNY_V1.
--
-- UUID allocation (continues the 0003 range, next after 0081's
-- Blackjack Darts rows):
-- - 0198f000-...-000000000028 game_types              (SHOVE_HAPENNY)
-- - 0198f100-...-00000000003f ruleset_versions        (SHOVE_HAPENNY_V1)
-- - 0198f300-...-000000000036 configuration_templates (Shove Ha'penny)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — ShoveHapennyConfig is a
-- strict empty object: every rule is locked.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capabilities: SHOVE_HAPENNY_V1 + RECREATIONAL + DETAILED_DARTS and
-- SHOVE_HAPENNY_V1 + ANALYTICS + VISUAL_BOARD (a mark is read off
-- each dart's number and ring; a visit total cannot carry it),
-- declared in seeds/0007_ruleset_version_capabilities.sql.
-- verification/0082_shove_hapenny_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-000000000028',
        'SHOVE_HAPENNY',
        'Shove Ha''penny',
        'Close beds 1 to 9 with three marks each; surplus marks are gifted to your opponent. First to close all nine wins.',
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
        '0198f100-0000-7000-8000-00000000003f',
        '0198f000-0000-7000-8000-000000000028',
        'SHOVE_HAPENNY_V1',
        1,
        'Initial Shove Ha''penny ruleset: two seats in setup order; beds 1 to 9; a dart on a bed marks it, single 1, double 2, treble 3; three marks close a bed; marks past what the thrower''s bed needs are gifted to the opponent''s same bed, and marks past the opponent''s three are lost; darts on 10 to 20, the bull and misses count for nothing; visits of three darts; the first seat to close all nine beds wins at once, and a dart that closes both seats'' last bed wins for the thrower.',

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
        '0198f300-0000-7000-8000-000000000036',
        '0198f000-0000-7000-8000-000000000028',
        NULL,
        'Shove Ha''penny',
        'Beds 1 to 9, three marks each, surplus gifted.',
        '{}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
