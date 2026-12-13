-- ============================================================
-- Seed: 0073_overs_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Overs v1: beat your own last visit or
-- lose a life. A seat's first visit sets its target; each later
-- visit must total strictly more, and either way the total becomes
-- the new target. Three lives; out at none. The last seat with a
-- life at a round's end wins; if every seat left loses its last
-- life in one round, each gets one back.
-- Without this seed there is no game type, ruleset version, or
-- preset to start a session from — POST /api/sessions has nothing
-- to look up for OVERS_V1.
--
-- UUID allocation (continues the 0003 range, next after 0072's
-- DOLF rows):
-- - 0198f000-...-00000000001f game_types              (OVERS)
-- - 0198f100-...-000000000036 ruleset_versions        (OVERS_V1)
-- - 0198f300-...-00000000002d configuration_templates (Overs)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — OversConfig is a
-- strict object of the locked life count, so the preset carries
-- `{"lives": 3}`.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capability: OVERS_V1 + RECREATIONAL + QUICK_SCORE and
-- OVERS_V1 + ANALYTICS + VISUAL_BOARD are declared in
-- seeds/0007_ruleset_version_capabilities.sql, the running ledger.
-- verification/0073_overs_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-00000000001f',
        'OVERS',
        'Overs',
        'Beat your own last visit or lose a life. Three lives; the last seat standing wins.',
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
        '0198f100-0000-7000-8000-000000000036',
        '0198f000-0000-7000-8000-00000000001f',
        'OVERS_V1',
        1,
        'Initial Overs ruleset: two seats; three-dart visits scored as the board total, entered as a keypad total or on the board; a seat''s first visit sets its own target with no life lost; a later visit strictly above the target beats it, equal or below fails and costs a life; either way the total becomes the target; three lives, out at none; a round is one visit from every seat still in; the last seat with a life at a round''s end wins; if every seat in a round loses its last life in it, each gets one back.',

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
        '0198f300-0000-7000-8000-00000000002d',
        '0198f000-0000-7000-8000-00000000001f',
        NULL,
        'Overs',
        'Three lives, beat your own last visit.',
        '{"lives": 3}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
