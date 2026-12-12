-- ============================================================
-- Seed: 0071_bowling_darts_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Bowling Darts v1: 1v1 ten-pin bowling in
-- one alley number picked at setup. Treble 10 pins, double 9, inner
-- single 7, outer single 3, anything else a gutter; a rack is ten
-- pins and at most two darts, with strikes, spares and their bonus
-- darts; the tenth frame sets fresh racks after a strike or spare.
-- Highest total wins; tied seats throw tie-break frames.
-- Without this seed there is no game type, ruleset version, or
-- preset to start a session from — POST /api/sessions has nothing
-- to look up for BOWLING_DARTS_V1.
--
-- UUID allocation (continues the 0003 range, next after 0070's
-- Golf Darts rows):
-- - 0198f000-...-00000000001d game_types              (BOWLING_DARTS)
-- - 0198f100-...-000000000034 ruleset_versions        (BOWLING_DARTS_V1)
-- - 0198f300-...-00000000002b configuration_templates (Bowling Darts)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — BowlingDartsConfig is a
-- strict object of the alley number (1-20). The rules give no default
-- and setup makes the player pick one, which replaces the preset's
-- `{"alley_number": 20}`.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capability: BOWLING_DARTS_V1 + ANALYTICS + VISUAL_BOARD only (a pin
-- value needs the inner/outer single band, which only a coordinate
-- gives) is declared in
-- seeds/0007_ruleset_version_capabilities.sql, the running ledger.
-- verification/0071_bowling_darts_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-00000000001d',
        'BOWLING_DARTS',
        'Bowling Darts',
        'Ten-pin bowling in one alley number: strikes, spares and ten frames. Highest total wins.',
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
        '0198f100-0000-7000-8000-000000000034',
        '0198f000-0000-7000-8000-00000000001d',
        'BOWLING_DARTS_V1',
        1,
        'Initial Bowling Darts ruleset: two seats; one alley number (1-20) picked at setup; treble 10 pins, double 9, inner single 7, outer single 3, else a gutter; a rack is ten pins and at most two darts, the second capped at the pins standing and 0 in the first dart''s single band; strike 10 plus the next two darts, spare 10 plus the next one; ten frames, the tenth setting fresh racks after a strike or spare; highest total wins; tied seats throw tie-break frames scored by pins.',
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
        '0198f300-0000-7000-8000-00000000002b',
        '0198f000-0000-7000-8000-00000000001d',
        NULL,
        'Bowling Darts',
        'Ten frames in one alley number, picked at setup.',
        '{"alley_number": 20}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
