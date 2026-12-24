-- ============================================================
-- Seed: 20261224161255_around_the_clock_v5_ruleset.sql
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
-- Capability rows: AROUND_THE_CLOCK_V5 + RECREATIONAL + DETAILED_DARTS and
-- AROUND_THE_CLOCK_V5 + ANALYTICS + VISUAL_BOARD, mirroring
-- app/src/lib/game/rulesets/capabilities.ts.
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
        '01a2a8d3-af63-7a42-9da6-0f9c6ebc6ee8',
        '0198f000-0000-7000-8000-000000000009',
        'AROUND_THE_CLOCK_V5',
        5,
        'Around the Clock V5: adds doubles-only and trebles-only paths, board-order paths, a game-over fail rule, a timed 1v1 run, and the variants Three in a Bed, Chase the Dragon and Car Rally, alongside every V2 and V3 setting.',
        now()
    ) ON CONFLICT (id) DO NOTHING;

INSERT INTO ruleset_version_capabilities (
        ruleset_version_id,
        capture_mode_id,
        input_mode_id,
        created_at
    )
SELECT rv.id,
    cm.id,
    im.id,
    now()
FROM (
        VALUES
            ('AROUND_THE_CLOCK_V5', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('AROUND_THE_CLOCK_V5', 'ANALYTICS', 'VISUAL_BOARD')
    ) AS declared(ruleset_key, capture_key, input_key)
    JOIN ruleset_versions rv ON rv.implementation_key = declared.ruleset_key
    JOIN capture_modes cm ON cm.implementation_key = declared.capture_key
    JOIN input_modes im ON im.implementation_key = declared.input_key ON CONFLICT DO NOTHING;
COMMIT;
