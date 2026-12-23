-- ============================================================
-- Seed: 0088_lawn_darts_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Lawn Darts v1 (indoor, Ringers Only):
-- two seats, seat 1 throwing first every round. Each round both
-- seats throw two darts at the bull; an inner bull is a ringer
-- worth 3 points, anything else scores nothing. The seat with
-- more ringers gains the difference times 3; equal ringers gain
-- nothing; a gain past 21 is a bust. First to exactly 21 wins.
-- Without this seed there is no game type, ruleset version, or
-- preset to start a session from — POST /api/sessions has
-- nothing to look up for LAWN_DARTS_V1.
--
-- UUID allocation (continues the 0003 range, next after 0087's
-- Bowls Darts rows):
-- - 0198f000-...-00000000002e game_types              (LAWN_DARTS)
-- - 0198f100-...-000000000045 ruleset_versions        (LAWN_DARTS_V1)
-- - 0198f300-...-00000000003c configuration_templates (Lawn Darts)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — LawnDartsConfig is a
-- strict empty object: V1 has nothing to set.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capabilities: LAWN_DARTS_V1 + RECREATIONAL + DETAILED_DARTS and
-- LAWN_DARTS_V1 + ANALYTICS + VISUAL_BOARD (a ringer is read off
-- each dart's ring; a visit total cannot carry it), declared in
-- seeds/0007_ruleset_version_capabilities.sql.
-- verification/0088_lawn_darts_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-00000000002e',
        'LAWN_DARTS',
        'Lawn Darts',
        'Indoor lawn darts at the bull: inner bulls are ringers, only the round''s lead in ringers scores, and the first to exactly 21 wins.',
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
        '0198f100-0000-7000-8000-000000000045',
        '0198f000-0000-7000-8000-00000000002e',
        'LAWN_DARTS_V1',
        1,
        'Initial Lawn Darts ruleset (indoor, Ringers Only): two seats; seat 1 throws first every round. A round is a two-dart visit by each seat at the bull. A dart in the inner bull is a ringer worth 3 points; an outer bull, any other bed or a miss scores nothing. When both seats have thrown, the seat with more ringers gains the difference times 3 (cancellation scoring); equal ringers gain nothing. A gain that would take a seat past 21 is a bust and void. The first seat to stand on exactly 21 wins.',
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
        '0198f300-0000-7000-8000-00000000003c',
        '0198f000-0000-7000-8000-00000000002e',
        NULL,
        'Lawn Darts',
        'Exactly 21, two darts a seat each round.',
        '{}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
