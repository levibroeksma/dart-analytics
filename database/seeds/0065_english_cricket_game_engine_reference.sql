-- ============================================================
-- Seed: 0065_english_cricket_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for English Cricket v1: two innings; seat 1
-- bats first while seat 2 bowls, then they swap. A batting visit
-- scores its total over 40 as runs; a bowling visit takes 1
-- wicket per outer bull and 2 per inner bull; ten wickets end an
-- innings at once; the higher run total wins, equal runs draw.
-- Without this seed there is no game type, ruleset version, or
-- preset to start a session from — POST /api/sessions has nothing
-- to look up for ENGLISH_CRICKET_V1.
--
-- UUID allocation (continues the 0003 range, next after 0064's
-- Castle rows):
-- - 0198f000-...-000000000017 game_types              (ENGLISH_CRICKET)
-- - 0198f100-...-00000000002e ruleset_versions        (ENGLISH_CRICKET_V1)
-- - 0198f300-...-000000000025 configuration_templates (English Cricket)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — EnglishCricketConfig is a
-- strict object of two locked literals, so the preset carries
-- `{"wickets": 10, "run_threshold": 40}`.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capability: ENGLISH_CRICKET_V1 + RECREATIONAL + DETAILED_DARTS and
-- ENGLISH_CRICKET_V1 + ANALYTICS + VISUAL_BOARD are declared in
-- seeds/0007_ruleset_version_capabilities.sql, the running ledger.
-- verification/0065_english_cricket_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-000000000017',
        'ENGLISH_CRICKET',
        'English Cricket',
        'Bat for the runs over 40 in a visit, bowl at the bull for wickets; ten wickets end an innings.',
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
        '0198f100-0000-7000-8000-00000000002e',
        '0198f000-0000-7000-8000-000000000017',
        'ENGLISH_CRICKET_V1',
        1,
        'Initial English Cricket ruleset: two seats, two innings; seat 1 bats first; a batting visit scores its total over 40 as runs; a bowling visit takes 1 wicket per outer bull and 2 per inner bull; the tenth wicket ends an innings at once and wickets beyond it are ignored; the higher run total wins, equal runs draw.',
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
        '0198f300-0000-7000-8000-000000000025',
        '0198f000-0000-7000-8000-000000000017',
        NULL,
        'English Cricket',
        'Ten wickets an innings, runs over a 40 visit total, seat 1 bats first.',
        '{"wickets": 10, "run_threshold": 40}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
