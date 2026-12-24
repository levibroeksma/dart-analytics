-- ============================================================
-- Seed: 0103_121_v3_ruleset.sql
--
-- Purpose:
-- Seed reference data for 121 V3: V2's stop modes plus a dart budget
-- per attempt (3, 6 or 9), a fail rule (Easy, Hard, Extreme) and the
-- Safehouse floor — see
-- app/src/modules/game/one-twenty-one.engine.module.ts. No new
-- game_types row: 121_V3 is a new ruleset_versions row under the
-- ONE_TWENTY_ONE game type an earlier seed already created.
--
-- No new configuration_templates row: the setup controller reuses the
-- three presets V2 uses and always supplies duration_type,
-- dart_budget, fail_rule and safehouse through its configOverrides.
--
-- UUID allocation:
-- - 0198f100-...-000049 ruleset_versions (121_V3)
--
-- Capability: 121_V3 + RECREATIONAL + QUICK_SCORE and
-- 121_V3 + ANALYTICS + VISUAL_BOARD are declared in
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
        '0198f100-0000-7000-8000-000000000049',
        '0198f000-0000-7000-8000-000000000008',
        '121_V3',
        3,
        '121 V3: adds a dart budget per attempt (3, 6 or 9), a fail rule (Easy repeats the target, Hard drops one, Extreme returns to 121) and the Safehouse floor set by a 3-dart checkout, alongside V2''s stop modes.',
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
