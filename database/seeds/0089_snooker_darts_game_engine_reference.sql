-- ============================================================
-- Seed: 0089_snooker_darts_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Snooker Darts v1: two seats, seat 1
-- at the table first, one frame. Reds are segments 1-15 (1 point
-- each, potted once); colours are 16-20 and the bull (2-7). A
-- seat pots a red, calls a colour and pots it, and keeps the
-- table while it pots; a miss is a foul that pays the opponent
-- the higher of 4 or the ball's value. With the reds gone the
-- colours go yellow to black in order; potting the black ends
-- the frame and the higher total wins. Without this seed there
-- is no game type, ruleset version, or preset to start a session
-- from -- POST /api/sessions has nothing to look up for
-- SNOOKER_DARTS_V1.
--
-- UUID allocation (continues the 0003 range, next after 0088's
-- Lawn Darts rows):
-- - 0198f000-...-00000000002f game_types              (SNOOKER_DARTS)
-- - 0198f100-...-000000000046 ruleset_versions        (SNOOKER_DARTS_V1)
-- - 0198f300-...-00000000003d configuration_templates (Snooker Darts)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — SnookerDartsConfig is a
-- strict empty object: V1 has nothing to set.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capabilities: SNOOKER_DARTS_V1 + RECREATIONAL + DETAILED_DARTS and
-- SNOOKER_DARTS_V1 + ANALYTICS + VISUAL_BOARD (a pot is read off
-- each dart's number; a visit total cannot carry it), declared in
-- seeds/0007_ruleset_version_capabilities.sql.
-- verification/0089_snooker_darts_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-00000000002f',
        'SNOOKER_DARTS',
        'Snooker Darts',
        'A frame of snooker on the board: pot a red, call a colour, pot it, then clear the colours in order; a miss pays the opponent, and the higher total wins.',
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
        '0198f100-0000-7000-8000-000000000046',
        '0198f000-0000-7000-8000-00000000002f',
        'SNOOKER_DARTS_V1',
        1,
        'Initial Snooker Darts ruleset: two seats; seat 1 at the table first; one frame. Reds are segments 1-15, each potted once by a dart in any ring for 1 point. After a red the seat calls a colour (16 yellow 2, 17 green 3, 18 brown 4, 19 blue 5, 20 pink 6, bull black 7) and pots it in any ring for its value; the colour stays on. A seat keeps the table while it pots, one dart per attempt. Anything else is a foul: the opponent gains the higher of 4 or the value of the ball aimed at, and takes the table. With the reds gone (after the last red''s colour) the colours are potted in order, yellow to black, each removed once potted. Potting the black ends the frame; the higher total wins, equal totals are a tie. The called colour is stored as the dart''s intended target number with no intended zone (migration 0056).',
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
        '0198f300-0000-7000-8000-00000000003d',
        '0198f000-0000-7000-8000-00000000002f',
        NULL,
        'Snooker Darts',
        'One frame, 15 reds, colour called after each red.',
        '{}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
