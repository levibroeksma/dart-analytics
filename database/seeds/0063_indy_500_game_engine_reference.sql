-- ============================================================
-- Seed: 0063_indy_500_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Indy 500 v1: two to four seats count up
-- from 0 to exactly 500 dart by dart, owing a pit stop (a bull)
-- after crossing 100, 200, 300 or 400; a dart that would pass 500
-- busts the visit. Without this seed there is no game type, ruleset
-- version, or preset to start a session from — POST /api/sessions
-- has nothing to look up for INDY_500_V1.
--
-- UUID allocation (continues the 0003 range, next after 0062's
-- Gotcha rows):
-- - 0198f000-...-000000000015 game_types              (INDY_500)
-- - 0198f100-...-00000000002c ruleset_versions        (INDY_500_V1)
-- - 0198f300-...-000000000023 configuration_templates (Indy 500)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — Indy500Config is a strict
-- object of two locked literals, so the preset carries
-- `{"target": 500, "pit_interval": 100}`.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capability: INDY_500_V1 + RECREATIONAL + DETAILED_DARTS and
-- INDY_500_V1 + ANALYTICS + VISUAL_BOARD are declared in
-- seeds/0007_ruleset_version_capabilities.sql, the running ledger.
-- verification/0063_indy_500_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-000000000015',
        'INDY_500',
        'Indy 500',
        'Race to exactly 500. Cross every hundred and hit a bull before your darts count again.',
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
        '0198f100-0000-7000-8000-00000000002c',
        '0198f000-0000-7000-8000-000000000015',
        'INDY_500_V1',
        1,
        'Initial Indy 500 ruleset: two to four seats count up to exactly 500 dart by dart; crossing 100, 200, 300 or 400 owes one pit stop, cleared by either bull for 0; a dart past 500 voids the visit; the dart on exactly 500 wins.',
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
        '0198f300-0000-7000-8000-000000000023',
        '0198f000-0000-7000-8000-000000000015',
        NULL,
        'Indy 500',
        'Target 500, a pit stop at every 100, either bull clears it.',
        '{"target": 500, "pit_interval": 100}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
