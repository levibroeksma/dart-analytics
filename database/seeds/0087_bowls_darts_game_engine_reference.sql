-- ============================================================
-- Seed: 0087_bowls_darts_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Bowls Darts v1: two seats, seat 1
-- throwing the first jack. Each end one jack dart sets the jack
-- (its number; a bull or a miss is thrown again), then the other
-- seat and the jack thrower each throw three darts; a dart's
-- distance is its number's difference from the jack, a bull or a
-- miss is dead. The end's closest seat scores a point per dart
-- closer than the other's best, tied closest darts disregarded.
-- First to the target score (default 21) wins. Without this seed
-- there is no game type, ruleset version, or preset to start a
-- session from — POST /api/sessions has nothing to look up for
-- BOWLS_DARTS_V1.
--
-- UUID allocation (continues the 0003 range, next after 0086's
-- Aces rows):
-- - 0198f000-...-00000000002d game_types              (BOWLS_DARTS)
-- - 0198f100-...-000000000044 ruleset_versions        (BOWLS_DARTS_V1)
-- - 0198f300-...-00000000003b configuration_templates (Bowls Darts)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — BowlsDartsConfig is a
-- strict object holding only `target` (a whole number 1-99).
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capabilities: BOWLS_DARTS_V1 + RECREATIONAL + DETAILED_DARTS and
-- BOWLS_DARTS_V1 + ANALYTICS + VISUAL_BOARD (the jack and each
-- dart's distance are read off each dart's number; a visit total
-- cannot carry them), declared in
-- seeds/0007_ruleset_version_capabilities.sql.
-- verification/0087_bowls_darts_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-00000000002d',
        'BOWLS_DARTS',
        'Bowls Darts',
        'Lawn bowls on the board: a jack dart sets the jack number, then each seat throws three darts to land closest to it; first to the target score wins.',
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
        '0198f100-0000-7000-8000-000000000044',
        '0198f000-0000-7000-8000-00000000002d',
        'BOWLS_DARTS_V1',
        1,
        'Initial Bowls Darts ruleset: two seats; seat 1 throws the first jack and the jack passes every end. An end is one jack dart (its number 1-20 whatever the ring is the jack; a bull or a dart off the board is thrown again by the same seat), then a three-dart visit by the seat not throwing the jack, then the jack thrower''s three-dart visit. A scoring dart''s distance is the difference between its number and the jack, ring ignored; a bull or a miss is dead and never scores. Tied closest darts are disregarded in pairs; the seat then closest wins the end and scores a point for each remaining live dart closer than the other seat''s nearest remaining live dart (every one when the other has none); nothing left is a scoreless end. First to reach the target score (1-99, default 21) wins; overshooting is allowed.',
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
        '0198f300-0000-7000-8000-00000000003b',
        '0198f000-0000-7000-8000-00000000002d',
        NULL,
        'Bowls Darts',
        'First to 21, three darts a seat each end.',
        '{"target": 21}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
