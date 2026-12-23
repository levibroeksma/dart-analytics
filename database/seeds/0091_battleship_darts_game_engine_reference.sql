-- ============================================================
-- Seed: 0091_battleship_darts_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Battleship Darts v1: two seats, seat 1
-- throws first, visits of three darts. Each player keeps an
-- eight-ship fleet on paper; the defender declares each dart a
-- miss, a hit or a hit and sunk, naming the ship, and the
-- thrower records the call with the dart (darts.declared_result_id,
-- migration 0057). Sinking the eighth ship wins at once. Without
-- this seed there is no game type, ruleset version, or preset to
-- start a session from -- POST /api/sessions has nothing to look
-- up for BATTLESHIP_DARTS_V1.
--
-- UUID allocation (continues the 0003 range, next after 0089's
-- Snooker Darts rows):
-- - 0198f000-...-000000000030 game_types              (BATTLESHIP_DARTS)
-- - 0198f100-...-000000000047 ruleset_versions        (BATTLESHIP_DARTS_V1)
-- - 0198f300-...-00000000003e configuration_templates (Battleship Darts)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — BattleshipDartsConfig is a
-- strict empty object: V1 has nothing to set.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capabilities: BATTLESHIP_DARTS_V1 + ANALYTICS + VISUAL_BOARD only
-- (the paper fleet tells the large and small single bands apart,
-- which the key pad cannot record), declared in
-- seeds/0007_ruleset_version_capabilities.sql.
-- verification/0091_battleship_darts_capability_checks.sql asserts it.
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
        '0198f000-0000-7000-8000-000000000030',
        'BATTLESHIP_DARTS',
        'Battleship Darts',
        'Hunt the other player''s paper fleet on the board: three darts a visit, each declared a miss, a hit or a hit and sunk; sink all eight ships first to win.',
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
        '0198f100-0000-7000-8000-000000000047',
        '0198f000-0000-7000-8000-000000000030',
        'BATTLESHIP_DARTS_V1',
        1,
        'Initial Battleship Darts ruleset: two seats; seat 1 throws first; visits of three darts. Each player keeps an eight-ship fleet on paper over the segments of 1-20 (Aircraft Carrier 5 large singles, Frigate 4 segments of one number, Cruiser 3 trebles, two Destroyers 2 doubles, three Submarines 1 small single). The defender declares each dart a miss, a hit or a hit and sunk, naming the ship; a bull, a dart off the board or a segment already hit is a miss. The declaration is stored on the dart (darts.declared_result_id, migration 0057). A seat that sinks all eight ships wins at once; the other seat gets no reply visit.',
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
        '0198f300-0000-7000-8000-00000000003e',
        '0198f000-0000-7000-8000-000000000030',
        NULL,
        'Battleship Darts',
        'Full fleet of eight ships, three darts a visit.',
        '{}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
