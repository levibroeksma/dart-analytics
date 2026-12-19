-- ============================================================
-- Seed: 0085_tennis_darts_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Tennis Darts v1: two seats, the seat
-- picked to throw first serves the first game. Each point the
-- server throws a visit at the current half (Left or Right, nine
-- numbers each, switching every point), then the receiver tries to
-- beat it; a server's first-dart double is an Ace. Games to four
-- points with deuce, sets to four games with a tiebreak at 3-3, a
-- match of 1, 3 or 5 sets. Without this seed there is no game type,
-- ruleset version, or preset to start a session from — POST
-- /api/sessions has nothing to look up for TENNIS_DARTS_V1.
--
-- UUID allocation (continues the 0003 range, next after 0084's
-- Noughts and Crosses rows):
-- - 0198f000-...-00000000002b game_types              (TENNIS_DARTS)
-- - 0198f100-...-000000000042 ruleset_versions        (TENNIS_DARTS_V1)
-- - 0198f300-...-000000000039 configuration_templates (Tennis Darts)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — TennisDartsConfig is a
-- strict object holding only `sets` (1, 3 or 5).
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capabilities: TENNIS_DARTS_V1 + RECREATIONAL + DETAILED_DARTS and
-- TENNIS_DARTS_V1 + ANALYTICS + VISUAL_BOARD (an Ace and the half
-- are judged on each dart's number and ring; a visit total cannot
-- carry them), declared in seeds/0007_ruleset_version_capabilities.sql.
-- verification/0085_tennis_darts_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-00000000002b',
        'TENNIS_DARTS',
        'Tennis Darts',
        'Tennis scoring on the board: the server posts a visit total on one half, the receiver has to beat it; games, sets and tiebreaks.',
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
        '0198f100-0000-7000-8000-000000000042',
        '0198f000-0000-7000-8000-00000000002b',
        'TENNIS_DARTS_V1',
        1,
        'Initial Tennis Darts ruleset: two seats; the seat picked to throw first serves the first game. A point is the server''s visit of up to three darts, then the receiver''s three darts, at the current half (Left 5, 12, 9, 14, 11, 8, 16, 7, 19; Right 1, 18, 4, 13, 6, 10, 15, 2, 17; 20, 3 and the bull in neither); only darts in the half score, at board value; the server''s first dart in any double of 1-20 is an Ace and wins the point at once; the receiver wins the point with a higher total, a tie goes to the server. The half switches every point, starting Left each game. Games to four points, win by two (deuce, advantage); serve passes after each game; sets to four games, a tiebreak at 3-3 (first to 7 by two, single alternating serves, first served by the seat due to serve, the other seat serving the next set); a match of 1, 3 or 5 sets, won by the majority.',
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
        '0198f300-0000-7000-8000-000000000039',
        '0198f000-0000-7000-8000-00000000002b',
        NULL,
        'Tennis Darts',
        'One set, first to four games, Ace on.',
        '{"sets": 1}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
