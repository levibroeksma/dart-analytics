-- ============================================================
-- Seed: 0066_hare_and_hounds_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Hare and Hounds v1: a 1v1 chase round
-- the board in clockwise order. Seat 1 is the Hare on 20, seat 2
-- the Hound on 5, one step behind; each hit on the number a visit
-- started on moves a seat one step. The Hare wins on its 20th step
-- (back on 20); the Hound wins on reaching the Hare's number.
-- Without this seed there is no game type, ruleset version, or
-- preset to start a session from — POST /api/sessions has nothing
-- to look up for HARE_AND_HOUNDS_V1.
--
-- UUID allocation (continues the 0003 range, next after 0065's
-- English Cricket rows):
-- - 0198f000-...-000000000018 game_types              (HARE_AND_HOUNDS)
-- - 0198f100-...-00000000002f ruleset_versions        (HARE_AND_HOUNDS_V1)
-- - 0198f300-...-000000000026 configuration_templates (Hare and Hounds)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — HareAndHoundsConfig is a
-- strict object of two locked literals, so the preset carries
-- `{"hare_start": 20, "hound_start": 5}`.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capability: HARE_AND_HOUNDS_V1 + RECREATIONAL + DETAILED_DARTS and
-- HARE_AND_HOUNDS_V1 + ANALYTICS + VISUAL_BOARD are declared in
-- seeds/0007_ruleset_version_capabilities.sql, the running ledger.
-- verification/0066_hare_and_hounds_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-000000000018',
        'HARE_AND_HOUNDS',
        'Hare and Hounds',
        'A chase round the board in clockwise order: the Hare laps back to 20, the Hound tries to catch it.',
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
        '0198f100-0000-7000-8000-00000000002f',
        '0198f000-0000-7000-8000-000000000018',
        'HARE_AND_HOUNDS_V1',
        1,
        'Initial Hare and Hounds ruleset: two seats; seat 1 is the Hare on 20 and throws first, seat 2 the Hound on 5; three darts a visit; every hit in any ring of the number a visit started on moves the seat one step clockwise; the Hare wins on its 20th step, the Hound on reaching or passing the Hare''s number, checked after every dart.',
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
        '0198f300-0000-7000-8000-000000000026',
        '0198f000-0000-7000-8000-000000000018',
        NULL,
        'Hare and Hounds',
        'Hare on 20, Hound on 5, seat 1 is the Hare.',
        '{"hare_start": 20, "hound_start": 5}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
