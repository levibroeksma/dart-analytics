-- ============================================================
-- Seed: 0104_doubles_training_v2_ruleset.sql
--
-- Purpose:
-- Seed reference data for Doubles Training V2: Hard (stay on a
-- double until it is hit) and Challenge (a blank visit steps back,
-- a blank visit on the first target is game over) — see
-- app/src/modules/game/doubles-training.engine.module.ts. Easy
-- stays on DOUBLES_TRAINING_V1.
-- No new game_types row: DOUBLES_TRAINING_V2 is a new
-- ruleset_versions row under the DOUBLES_TRAINING game type 0003
-- already seeded.
--
-- No new configuration_templates row: the setup controller reuses
-- 0003's V1 preset as its templateRef and supplies mode via
-- configOverrides, as 0050 established.
--
-- UUID allocation:
-- - 0198f100-...-00004b ruleset_versions (DOUBLES_TRAINING_V2)
--
-- Capability: DOUBLES_TRAINING_V2 + RECREATIONAL + DETAILED_DARTS and
-- DOUBLES_TRAINING_V2 + ANALYTICS + VISUAL_BOARD are declared in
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
        '0198f100-0000-7000-8000-00000000004b',
        '0198f000-0000-7000-8000-000000000006',
        'DOUBLES_TRAINING_V2',
        2,
        'Doubles Training V2: Hard stays on a double until it is hit; Challenge steps back after a blank visit and ends the run on a blank first target.',
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
