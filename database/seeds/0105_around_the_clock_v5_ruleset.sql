-- ============================================================
-- Seed: 0105_around_the_clock_v5_ruleset.sql
--
-- Purpose:
-- Seed reference data for Around the Clock V5: V2's settings and
-- V3's Nine Lives, plus doubles-only and trebles-only paths,
-- clockwise and counter-clockwise paths, a game-over fail rule, a
-- timed run for two seats, and the variants Three in a Bed, Chase
-- the Dragon and Car Rally — see
-- app/src/modules/game/around-the-clock.engine.module.ts. No new
-- game_types row: AROUND_THE_CLOCK_V5 is a new ruleset_versions row
-- under the AROUND_THE_CLOCK game type an earlier seed created.
--
-- version_number is 5: rules version V4 lifted the V3 seat cap in
-- place and has no row.
--
-- No new configuration_templates row: the setup controller reuses
-- the existing presets and always supplies every V5 field through
-- its configOverrides.
--
-- UUID allocation:
-- - 0198f100-...-00004c ruleset_versions (AROUND_THE_CLOCK_V5)
--
-- Capability: AROUND_THE_CLOCK_V5 + RECREATIONAL + DETAILED_DARTS
-- and AROUND_THE_CLOCK_V5 + ANALYTICS + VISUAL_BOARD are declared in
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
        '0198f000-0000-7000-8000-000000000009',
        'AROUND_THE_CLOCK_V5',
        5,
        'Around the Clock V5: adds doubles-only and trebles-only paths, board-order paths, a game-over fail rule, a timed 1v1 run, and the variants Three in a Bed, Chase the Dragon and Car Rally, alongside every V2 and V3 setting.',
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
