-- ============================================================
-- Seed: 0092_neighbours_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Neighbours v1: one to four seats in setup
-- order, seat 1 throws first. Each seat marks its own card of 23
-- targets (1-20, Red Bull, Green Bull, Triple 20) in any order; a
-- Double on an open number also marks a neighbour the player picks,
-- a Treble marks both open neighbours, and a bull adds throws and
-- lets the player pick open numbers. Picks are stored per dart
-- (dart_picks, migration 0058). The first seat to mark all 23 wins;
-- alone, the result is darts thrown. Without this seed there is no
-- game type, ruleset version, or preset to start a session from --
-- POST /api/sessions has nothing to look up for NEIGHBOURS_V1.
--
-- UUID allocation (continues the 0003 range, next after 0091's
-- Battleship Darts rows):
-- - 0198f000-...-000000000031 game_types              (NEIGHBOURS)
-- - 0198f100-...-000000000048 ruleset_versions        (NEIGHBOURS_V1)
-- - 0198f300-...-00000000003f configuration_templates (Neighbours)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — NeighboursConfig is a
-- strict empty object: V1 has nothing to set.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capabilities: NEIGHBOURS_V1 + RECREATIONAL + DETAILED_DARTS and
-- ANALYTICS + VISUAL_BOARD (the game needs only each dart's number
-- and ring), declared in seeds/0007_ruleset_version_capabilities.sql.
-- verification/0092_neighbours_capability_checks.sql asserts it.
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
        '0198f000-0000-7000-8000-000000000031',
        'NEIGHBOURS',
        'Neighbours',
        'Mark 1-20, Red Bull, Green Bull and Triple 20 in any order; doubles and trebles also mark neighbours, bulls add throws and picks. First full card wins; alone, fewest darts.',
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
        '0198f100-0000-7000-8000-000000000048',
        '0198f000-0000-7000-8000-000000000031',
        'NEIGHBOURS_V1',
        1,
        'Initial Neighbours ruleset: one to four seats in setup order; seat 1 throws first; visits of three throws plus two per Red Bull and one per Green Bull. Each seat marks its own 23 targets (1-20, Red Bull, Green Bull, Triple 20). A Single marks its open number; a Double also marks one open neighbour the player picks; a Treble marks both open neighbours; a hit on a marked number gives nothing. Any Triple 20 marks the Triple 20 target. The Red Bull picks two open numbers, the Green Bull one, even when the bull is already marked. Picks are stored per dart (dart_picks, migration 0058). The first seat to mark all 23 wins at once; alone, the result is darts thrown.',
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
        '0198f300-0000-7000-8000-00000000003f',
        '0198f000-0000-7000-8000-000000000031',
        NULL,
        'Neighbours',
        'All 23 targets, strict repeats, bulls add throws and picks.',
        '{}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
