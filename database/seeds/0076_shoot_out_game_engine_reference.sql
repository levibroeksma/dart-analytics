-- ============================================================
-- Seed: 0076_shoot_out_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Shoot Out v1: close the board together.
-- Every number 1-20 starts open; a dart in any ring of an open number
-- is a hit and closes it for every seat. A visit scores its hits
-- times the numbers open when it started. The game ends when the
-- last number closes; the highest total wins. Two to four seats.
-- Without this seed there is no game type, ruleset version, or
-- preset to start a session from — POST /api/sessions has nothing
-- to look up for SHOOT_OUT_V1.
--
-- UUID allocation (continues the 0003 range, next after 0075's
-- High and Low rows):
-- - 0198f000-...-000000000022 game_types              (SHOOT_OUT)
-- - 0198f100-...-000000000039 ruleset_versions        (SHOOT_OUT_V1)
-- - 0198f300-...-000000000030 configuration_templates (Shoot Out)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — ShootOutConfig is an empty
-- strict object (every rule locked), so the preset carries `{}`.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capability: SHOOT_OUT_V1 + RECREATIONAL + DETAILED_DARTS and
-- SHOOT_OUT_V1 + ANALYTICS + VISUAL_BOARD are declared in
-- seeds/0007_ruleset_version_capabilities.sql, the running ledger.
-- verification/0076_shoot_out_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-000000000022',
        'SHOOT_OUT',
        'Shoot Out',
        'Close the board together: each hit closes an open number for everyone and scores the numbers still open. Highest total wins.',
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
        '0198f100-0000-7000-8000-000000000039',
        '0198f000-0000-7000-8000-000000000022',
        'SHOOT_OUT_V1',
        1,
        'Initial Shoot Out ruleset: two to four seats in setup order; three-dart visits on the board; a dart in any ring of an open number 1-20 is a hit and closes it for every seat; the bull, a miss or a closed number is no hit; a visit scores its hits times the numbers open when it started; the game ends when the last number closes; the highest total wins and equal highest totals are a tie.',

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
        '0198f300-0000-7000-8000-000000000030',
        '0198f000-0000-7000-8000-000000000022',
        NULL,
        'Shoot Out',
        'Twenty numbers open, the bull out, hits times open count.',
        '{}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
