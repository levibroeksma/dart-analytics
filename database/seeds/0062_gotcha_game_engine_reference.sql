-- ============================================================
-- Seed: 0062_gotcha_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Gotcha v1: two seats count up from 0 to
-- exactly 301 on visit totals; a visit that would pass 301 is a
-- bust, and ending a visit on an opponent's total resets that
-- opponent to 0. Without this seed there is no game type, ruleset
-- version, or preset to start a session from — POST /api/sessions
-- has nothing to look up for GOTCHA_V1.
--
-- UUID allocation (continues the 0003 range, next after 0061's
-- Bull 500 rows):
-- - 0198f000-...-000000000014 game_types              (GOTCHA)
-- - 0198f100-...-00000000002b ruleset_versions        (GOTCHA_V1)
-- - 0198f300-...-000000000022 configuration_templates (Gotcha)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — GotchaConfig is a strict
-- object of one locked literal, so the preset carries
-- `{"target": 301}`.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capability: GOTCHA_V1 + RECREATIONAL + QUICK_SCORE and
-- GOTCHA_V1 + ANALYTICS + VISUAL_BOARD are declared in
-- seeds/0007_ruleset_version_capabilities.sql, the running ledger.
-- verification/0062_gotcha_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-000000000014',
        'GOTCHA',
        'Gotcha',
        'Count up to exactly 301. Bust past it; end a visit on an opponent''s total and they go back to 0.',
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
        '0198f100-0000-7000-8000-00000000002b',
        '0198f000-0000-7000-8000-000000000014',
        'GOTCHA_V1',
        1,
        'Initial Gotcha ruleset: two seats, count up to exactly 301 on visit totals, a visit past 301 busts, a visit ending on an opponent''s total resets that opponent to 0; first to exactly 301 wins.',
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
        '0198f300-0000-7000-8000-000000000022',
        '0198f000-0000-7000-8000-000000000014',
        NULL,
        'Gotcha',
        'Target 301, any dart finishes, two seats.',
        '{"target": 301}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
