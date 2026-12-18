-- ============================================================
-- Seed: 0079_scram_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Scram v1: two players, two phases on a
-- shared board of 1-20 and the bull. In phase 1 the first seat is
-- the Stopper and closes any target a dart lands in; the second
-- seat is the Scorer and scores a dart's board score on a target
-- still open. The dart that closes the last target ends the phase
-- at once; phase 2 swaps roles on a fresh board. The higher Scorer
-- total wins; equal totals are a tie.
-- Without this seed there is no game type, ruleset version, or
-- preset to start a session from — POST /api/sessions has nothing
-- to look up for SCRAM_V1.
--
-- UUID allocation (continues the 0003 range, next after 0078's
-- Mulligan rows):
-- - 0198f000-...-000000000025 game_types              (SCRAM)
-- - 0198f100-...-00000000003c ruleset_versions        (SCRAM_V1)
-- - 0198f300-...-000000000033 configuration_templates (Scram)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — ScramConfig is an empty
-- strict object: v1 has no settings.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capabilities: SCRAM_V1 + RECREATIONAL + DETAILED_DARTS and
-- SCRAM_V1 + ANALYTICS + VISUAL_BOARD (a close or a point is read
-- off each dart's target; a visit total cannot carry it), declared
-- in seeds/0007_ruleset_version_capabilities.sql.
-- verification/0079_scram_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-000000000025',
        'SCRAM',
        'Scram',
        'One player closes targets, the other scores on the ones still open; then the roles swap. Higher Scorer total wins.',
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
        '0198f100-0000-7000-8000-00000000003c',
        '0198f000-0000-7000-8000-000000000025',
        'SCRAM_V1',
        1,
        'Initial Scram ruleset: exactly two seats; targets 1-20 and the bull on one shared board; phase 1 has the first seat as Stopper and the second as Scorer, phase 2 swaps roles on a fresh board; a Stopper dart closes the target it lands in (any ring, either bull for the bull); a Scorer dart on an open target scores its board score, on a closed target or a miss nothing; the dart that closes the last target ends the phase at once; visits of three darts; the higher Scorer total wins, equal totals tie.',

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
        '0198f300-0000-7000-8000-000000000033',
        '0198f000-0000-7000-8000-000000000025',
        NULL,
        'Scram',
        'Stop and score on 1-20 and the bull, two phases.',
        '{}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
