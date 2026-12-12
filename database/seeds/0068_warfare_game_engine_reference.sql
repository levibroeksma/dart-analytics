-- ============================================================
-- Seed: 0068_warfare_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Warfare v1: a 1v1 game. The board splits
-- into a top and a bottom army of ten numbers; a hit in any ring on
-- a live soldier eliminates it, friendly fire included. The army
-- that loses its last soldier loses at once.
-- Without this seed there is no game type, ruleset version, or
-- preset to start a session from — POST /api/sessions has nothing
-- to look up for WARFARE_V1.
--
-- UUID allocation (continues the 0003 range, next after 0067's
-- Football Darts rows):
-- - 0198f000-...-00000000001a game_types              (WARFARE)
-- - 0198f100-...-000000000031 ruleset_versions        (WARFARE_V1)
-- - 0198f300-...-000000000028 configuration_templates (Warfare)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — WarfareConfig is a
-- strict object of a locked soldier count and the player's army
-- (`TOP` or `BOTTOM`, chosen at setup and sent as an override), so
-- the preset carries `{"soldiers": 10, "player_army": "TOP"}`.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capability: WARFARE_V1 + RECREATIONAL + DETAILED_DARTS and
-- WARFARE_V1 + ANALYTICS + VISUAL_BOARD are declared in
-- seeds/0007_ruleset_version_capabilities.sql, the running ledger.
-- verification/0068_warfare_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-00000000001a',
        'WARFARE',
        'Warfare',
        'Two armies of ten numbers, top and bottom: take the enemy''s soldiers, spare your own.',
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
        '0198f100-0000-7000-8000-000000000031',
        '0198f000-0000-7000-8000-00000000001a',
        'WARFARE_V1',
        1,
        'Initial Warfare ruleset: two seats; the player''s army (top or bottom half, chosen at setup), the other seat the other half; three darts a visit; a dart in any ring of a live soldier eliminates it, the thrower''s own included; bulls and eliminated numbers do nothing; the army that loses its last soldier loses at once.',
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
        '0198f300-0000-7000-8000-000000000028',
        '0198f000-0000-7000-8000-00000000001a',
        NULL,
        'Warfare',
        'Ten soldiers an army, the player on the top army.',
        '{"soldiers": 10, "player_army": "TOP"}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
