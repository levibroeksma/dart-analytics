-- ============================================================
-- Seed: 0070_golf_darts_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Golf Darts v1: a 1v1 game of nine holes,
-- hole n at number n. A seat throws one to three darts a hole and
-- only the last counts: double 1 stroke, treble 2, single 3, any
-- other number or the bull 4, off the board 5. The lowest total
-- wins; a tie replays hole 1 until one seat scores lower.
-- Without this seed there is no game type, ruleset version, or
-- preset to start a session from — POST /api/sessions has nothing
-- to look up for GOLF_DARTS_V1.
--
-- UUID allocation (continues the 0003 range, next after 0069's
-- Gold Hunt rows):
-- - 0198f000-...-00000000001c game_types              (GOLF_DARTS)
-- - 0198f100-...-000000000033 ruleset_versions        (GOLF_DARTS_V1)
-- - 0198f300-...-00000000002a configuration_templates (Golf Darts)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — GolfDartsConfig is a
-- strict object of the locked hole count, so the preset carries
-- `{"holes": 9}`.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capability: GOLF_DARTS_V1 + RECREATIONAL + DETAILED_DARTS and
-- GOLF_DARTS_V1 + ANALYTICS + VISUAL_BOARD are declared in
-- seeds/0007_ruleset_version_capabilities.sql, the running ledger.
-- verification/0070_golf_darts_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-00000000001c',
        'GOLF_DARTS',
        'Golf Darts',
        'Nine holes, hole n at number n: one to three darts, the last one counts. Fewest strokes wins.',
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
        '0198f100-0000-7000-8000-000000000033',
        '0198f000-0000-7000-8000-00000000001c',
        'GOLF_DARTS_V1',
        1,
        'Initial Golf Darts ruleset: two seats; nine holes, hole n at number n; one to three darts a hole, the seat may stop after any, the last dart counts; double 1 stroke, treble 2, single 3, any other number or the bull 4, off the board 5; lowest total wins; a tie replays hole 1 until one seat posts a lower count.',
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
        '0198f300-0000-7000-8000-00000000002a',
        '0198f000-0000-7000-8000-00000000001c',
        NULL,
        'Golf Darts',
        'Nine holes, ties replay hole 1.',
        '{"holes": 9}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
