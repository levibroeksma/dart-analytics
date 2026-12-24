-- ============================================================
-- Seed: 0105_score_training_v2_ruleset.sql
--
-- Purpose:
-- Seed reference data for Score Training V2: V1 plus a scoring variant
-- (Standard, Big Bull, Multiple Count-Up, Eagle's Eye, Streak, Up Down)
-- and an optional solo target score — see
-- app/src/modules/game/score-training.engine.module.ts. No new
-- game_types row: SCORE_TRAINING_V2 is a new ruleset_versions row under
-- the SCORE_TRAINING game type 0001 already created.
--
-- No new configuration_templates row: the setup controller reuses the
-- presets V1 uses and always supplies duration_value, variant and
-- target_score through its configOverrides.
--
-- UUID allocation:
-- - 0198f100-...-00004c ruleset_versions (SCORE_TRAINING_V2)
--
-- Capability: SCORE_TRAINING_V2 + RECREATIONAL + QUICK_SCORE and
-- SCORE_TRAINING_V2 + ANALYTICS + VISUAL_BOARD are declared in
-- seeds/0007_ruleset_version_capabilities.sql, not here;
-- verification/0007_capability_seed_checks.sql asserts the rows.
-- ============================================================
BEGIN;
INSERT INTO ruleset_versions (
        id,
        game_type_id,
        implementation_key,
        version_number,
        description,
        created_at
    )
VALUES (
        '0198f100-0000-7000-8000-00000000004c',
        '0198f000-0000-7000-8000-000000000004',
        'SCORE_TRAINING_V2',
        2,
        'Score Training V2: adds a scoring variant (Standard, Big Bull, Multiple Count-Up, Eagle''s Eye, Streak, Up Down) and an optional solo target score.',
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
