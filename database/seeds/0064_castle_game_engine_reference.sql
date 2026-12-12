-- ============================================================
-- Seed: 0064_castle_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Castle v1: two seats each own a board
-- number; a dart in your own number adds bricks to your castle,
-- a dart in the other seat's number removes bricks from theirs
-- (single 1, double 2, treble 3; 0 to 15 bricks), and the first
-- castle to 15 bricks wins. Without this seed there is no game
-- type, ruleset version, or preset to start a session from —
-- POST /api/sessions has nothing to look up for CASTLE_V1.
--
-- UUID allocation (continues the 0003 range, next after 0063's
-- Indy 500 rows):
-- - 0198f000-...-000000000016 game_types              (CASTLE)
-- - 0198f100-...-00000000002d ruleset_versions        (CASTLE_V1)
-- - 0198f300-...-000000000024 configuration_templates (Castle)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — CastleConfig locks the
-- brick target at 15 and defaults `seat_numbers` to [] so the
-- preset parses; the setup screen sends the two seats' numbers as
-- an override, as 0054 Killer.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capability: CASTLE_V1 + RECREATIONAL + DETAILED_DARTS and
-- CASTLE_V1 + ANALYTICS + VISUAL_BOARD are declared in
-- seeds/0007_ruleset_version_capabilities.sql, the running ledger.
-- verification/0064_castle_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-000000000016',
        'CASTLE',
        'Castle',
        'Build your castle to 15 bricks on your own number. Knock bricks off theirs on their number.',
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
        '0198f100-0000-7000-8000-00000000002d',
        '0198f000-0000-7000-8000-000000000016',
        'CASTLE_V1',
        1,
        'Initial Castle ruleset: two seats each own a number 1–20; a dart in your own number builds your castle and a dart in the other number knocks theirs down by the ring (single 1, double 2, treble 3), capped at 15 and floored at 0; bulls and other numbers do nothing; the dart that makes 15 bricks wins.',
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
        '0198f300-0000-7000-8000-000000000024',
        '0198f000-0000-7000-8000-000000000016',
        NULL,
        'Castle',
        'First to 15 bricks; seat numbers chosen at setup.',
        '{"bricks": 15}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
