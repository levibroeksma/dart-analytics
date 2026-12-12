-- ============================================================
-- Seed: 0069_gold_hunt_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Gold Hunt v1: a 1v1 game. Each seat's
-- running score adds every dart's board score; exactly 181 earns 3
-- gold and resets to 0, an overshoot wraps to the total minus 181.
-- Most gold after the last round wins; equal gold is a draw.
-- Without this seed there is no game type, ruleset version, or
-- preset to start a session from — POST /api/sessions has nothing
-- to look up for GOLD_HUNT_V1.
--
-- UUID allocation (continues the 0003 range, next after 0068's
-- Warfare rows):
-- - 0198f000-...-00000000001b game_types              (GOLD_HUNT)
-- - 0198f100-...-000000000032 ruleset_versions        (GOLD_HUNT_V1)
-- - 0198f300-...-000000000029 configuration_templates (Gold Hunt)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — GoldHuntConfig is a
-- strict object of the round count (5–20, chosen at setup and sent
-- as an override) and the locked target and gold per hit, so the
-- preset carries `{"rounds": 10, "target": 181, "gold_per_hit": 3}`.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capability: GOLD_HUNT_V1 + RECREATIONAL + DETAILED_DARTS and
-- GOLD_HUNT_V1 + ANALYTICS + VISUAL_BOARD are declared in
-- seeds/0007_ruleset_version_capabilities.sql, the running ledger.
-- verification/0069_gold_hunt_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-00000000001b',
        'GOLD_HUNT',
        'Gold Hunt',
        'Chase exactly 181 for three gold; overshoot and the score wraps round. Most gold after the last round wins.',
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
        '0198f100-0000-7000-8000-000000000032',
        '0198f000-0000-7000-8000-00000000001b',
        'GOLD_HUNT_V1',
        1,
        'Initial Gold Hunt ruleset: two seats; three darts a visit; each dart adds its board score to the seat''s running score; exactly 181 earns 3 gold and resets to 0; past 181 the score wraps to the total minus 181; a set number of rounds (5–20); most gold wins, equal gold draws.',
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
        '0198f300-0000-7000-8000-000000000029',
        '0198f000-0000-7000-8000-00000000001b',
        NULL,
        'Gold Hunt',
        'Ten rounds, exactly 181 for 3 gold.',
        '{"rounds": 10, "target": 181, "gold_per_hit": 3}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
