-- ============================================================
-- Seed: 0077_steeplechase_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Steeplechase v1: a race round the board in
-- clockwise order from 20, then the inner bull. A seat clears one
-- segment per visit (the inner single; the treble on the fences 13,
-- 17, 8 and 5) and goes out after three visits in a row without a
-- clear. The first seat to finish wins. Two to four seats.
-- Without this seed there is no game type, ruleset version, or
-- preset to start a session from — POST /api/sessions has nothing
-- to look up for STEEPLECHASE_V1.
--
-- UUID allocation (continues the 0003 range, next after 0076's
-- Shoot Out rows):
-- - 0198f000-...-000000000023 game_types              (STEEPLECHASE)
-- - 0198f100-...-00000000003a ruleset_versions        (STEEPLECHASE_V1)
-- - 0198f300-...-000000000031 configuration_templates (Steeplechase)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — SteeplechaseConfig is an
-- empty strict object (every rule locked), so the preset carries `{}`.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capability: STEEPLECHASE_V1 + ANALYTICS + VISUAL_BOARD only (the
-- inner single band decides a clear; keypad capture records an
-- unbanded SINGLE), declared in seeds/0007_ruleset_version_capabilities.sql.
-- verification/0077_steeplechase_capability_checks.sql asserts it.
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
        '0198f000-0000-7000-8000-000000000023',
        'STEEPLECHASE',
        'Steeplechase',
        'Race round the board clockwise, one segment a visit: the inner single clears, the treble on four fences, the inner bull finishes. Stall three visits and you are out.',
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
        '0198f100-0000-7000-8000-00000000003a',
        '0198f000-0000-7000-8000-000000000023',
        'STEEPLECHASE_V1',
        1,
        'Initial Steeplechase ruleset: two to four seats in setup order; board capture only; every seat runs the course 20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5, then the inner bull; the inner single clears a regular segment, the treble clears the fences 13, 17, 8 and 5, the inner bull finishes; one segment per visit and the clearing dart ends the visit; three visits in a row without a clear puts a seat out; the first seat to finish wins at once; if every seat falls, the furthest wins.',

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
        '0198f300-0000-7000-8000-000000000031',
        '0198f000-0000-7000-8000-000000000023',
        NULL,
        'Steeplechase',
        'Clockwise course, four treble fences, three visits a segment, inner-bull finish.',
        '{}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
