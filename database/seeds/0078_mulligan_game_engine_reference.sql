-- ============================================================
-- Seed: 0078_mulligan_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Mulligan v1: a race down a list of six
-- numbers, set in order at setup, then the bull. Only a treble of
-- the current number is a mark; three marks close it and the next
-- number opens for the next dart. Either bull after the six numbers
-- wins at once. Two to four seats.
-- Without this seed there is no game type, ruleset version, or
-- preset to start a session from — POST /api/sessions has nothing
-- to look up for MULLIGAN_V1.
--
-- UUID allocation (continues the 0003 range, next after 0077's
-- Steeplechase rows):
-- - 0198f000-...-000000000024 game_types              (MULLIGAN)
-- - 0198f100-...-00000000003b ruleset_versions        (MULLIGAN_V1)
-- - 0198f300-...-000000000032 configuration_templates (Mulligan)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — MulliganConfig is a strict
-- object of the six different numbers (1-20) in closing order. The
-- preset carries 20 down to 15; setup lets the player change them.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capabilities: MULLIGAN_V1 + RECREATIONAL + DETAILED_DARTS and
-- MULLIGAN_V1 + ANALYTICS + VISUAL_BOARD (a mark is read off each
-- dart's ring; a visit total cannot carry it), declared in
-- seeds/0007_ruleset_version_capabilities.sql.
-- verification/0078_mulligan_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-000000000024',
        'MULLIGAN',
        'Mulligan',
        'Three trebles on each of six numbers in order, then the bull. First to the bull wins.',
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
        '0198f100-0000-7000-8000-00000000003b',
        '0198f000-0000-7000-8000-000000000024',
        'MULLIGAN_V1',
        1,
        'Initial Mulligan ruleset: two to four seats in setup order; six different numbers (1-20) set in closing order at setup, then the bull; a mark is a treble of the current number, three marks close it and the next number is current for the next dart, marks carry between visits; any other dart counts for nothing; visits of three darts; either bull after the six numbers wins at once.',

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
        '0198f300-0000-7000-8000-000000000032',
        '0198f000-0000-7000-8000-000000000024',
        NULL,
        'Mulligan',
        'Six numbers in order, three trebles each, then the bull.',
        '{"numbers": [20, 19, 18, 17, 16, 15]}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
