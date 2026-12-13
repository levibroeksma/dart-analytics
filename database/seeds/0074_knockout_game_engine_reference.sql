-- ============================================================
-- Seed: 0074_knockout_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Knockout v1: match or beat the target or
-- take a strike. Seat 1's opening visit sets the first target; a
-- later visit equal to or above it survives and becomes the new
-- target; a lower visit takes a strike and leaves the target. Out at
-- three strikes; the last seat standing wins. Three or four seats.
-- Without this seed there is no game type, ruleset version, or
-- preset to start a session from — POST /api/sessions has nothing
-- to look up for KNOCKOUT_V1.
--
-- UUID allocation (continues the 0003 range, next after 0073's
-- Overs rows):
-- - 0198f000-...-000000000020 game_types              (KNOCKOUT)
-- - 0198f100-...-000000000037 ruleset_versions        (KNOCKOUT_V1)
-- - 0198f300-...-00000000002e configuration_templates (Knockout)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — KnockoutConfig is a
-- strict object of the locked strike count, so the preset carries
-- `{"strikes": 3}`.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capability: KNOCKOUT_V1 + RECREATIONAL + QUICK_SCORE and
-- KNOCKOUT_V1 + ANALYTICS + VISUAL_BOARD are declared in
-- seeds/0007_ruleset_version_capabilities.sql, the running ledger.
-- verification/0074_knockout_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-000000000020',
        'KNOCKOUT',
        'Knockout',
        'Match or beat the target or take a strike. Three strikes and you are out; the last seat standing wins.',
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
        '0198f100-0000-7000-8000-000000000037',
        '0198f000-0000-7000-8000-000000000020',
        'KNOCKOUT_V1',
        1,
        'Initial Knockout ruleset: three or four seats in setup order; three-dart visits scored as the board total, entered as a keypad total or on the board; seat 1''s opening visit sets the shared target with no strike; a later visit equal to or above the target survives and becomes the new target; a lower visit takes a strike and leaves the target; out at three strikes, and play passes to the next seat still in; the last seat standing wins.',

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
        '0198f300-0000-7000-8000-00000000002e',
        '0198f000-0000-7000-8000-000000000020',
        NULL,
        'Knockout',
        'Out at three strikes, match or beat the target.',
        '{"strikes": 3}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
