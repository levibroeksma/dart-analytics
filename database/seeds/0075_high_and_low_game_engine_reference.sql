-- ============================================================
-- Seed: 0075_high_and_low_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for High and Low v1: beat the last score or
-- lose a life. Seat 1's opening visit sets the first target; a later
-- visit strictly above it becomes the new target; a tie or lower
-- visit costs a life and that seat re-throws to set a fresh target.
-- Out at zero lives; the last seat with a life wins. Two to four seats.
-- Without this seed there is no game type, ruleset version, or
-- preset to start a session from — POST /api/sessions has nothing
-- to look up for HIGH_AND_LOW_V1.
--
-- UUID allocation (continues the 0003 range, next after 0074's
-- Knockout rows):
-- - 0198f000-...-000000000021 game_types              (HIGH_AND_LOW)
-- - 0198f100-...-000000000038 ruleset_versions        (HIGH_AND_LOW_V1)
-- - 0198f300-...-00000000002f configuration_templates (High and Low)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — HighAndLowConfig is a
-- strict object of the locked life count, so the preset carries
-- `{"lives": 3}`.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capability: HIGH_AND_LOW_V1 + RECREATIONAL + QUICK_SCORE and
-- HIGH_AND_LOW_V1 + ANALYTICS + VISUAL_BOARD are declared in
-- seeds/0007_ruleset_version_capabilities.sql, the running ledger.
-- verification/0075_high_and_low_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-000000000021',
        'HIGH_AND_LOW',
        'High and Low',
        'Beat the last score or lose a life and throw a fresh target. Out at zero lives; the last player with a life wins.',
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
        '0198f100-0000-7000-8000-000000000038',
        '0198f000-0000-7000-8000-000000000021',
        'HIGH_AND_LOW_V1',
        1,
        'Initial High and Low ruleset: two to four seats in setup order; three-dart visits scored as the board total, entered as a keypad total or on the board; seat 1''s opening visit sets the shared target; a later visit strictly above the target becomes the new target; a tie or lower visit costs a life and the same seat re-throws to set a fresh target; a seat on no lives goes out after its re-throw, or at once when one seat with lives is left; play passes to the next seat still in; the last seat with a life wins.',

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
        '0198f300-0000-7000-8000-00000000002f',
        '0198f000-0000-7000-8000-000000000021',
        NULL,
        'High and Low',
        'Three lives, beat the target strictly.',
        '{"lives": 3}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
