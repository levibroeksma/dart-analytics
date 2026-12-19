-- ============================================================
-- Seed: 0083_poker_darts_game_engine_reference.sql
--
-- Purpose:
-- Seed reference data for Poker Darts v1 (Stud): two to four seats
-- in setup order, five rounds by default (1-20). Each round every
-- seat throws one visit of three darts; a dart in 1-20 is that
-- number once, twice (double) or three times (treble) as cards, a
-- bull or miss is dead. The best poker hand takes the round's point;
-- equal best hands draw. Most points wins; tied leaders play
-- sudden-death rounds. Without this seed there is no game type,
-- ruleset version, or preset to start a session from — POST
-- /api/sessions has nothing to look up for POKER_DARTS_V1.
--
-- UUID allocation (continues the 0003 range, next after 0082's
-- Shove Ha'penny rows):
-- - 0198f000-...-000000000029 game_types              (POKER_DARTS)
-- - 0198f100-...-000000000040 ruleset_versions        (POKER_DARTS_V1)
-- - 0198f300-...-000000000037 configuration_templates (Poker Darts)
--
-- Configuration JSONB follows the ruleset configuration schema
-- (app/src/lib/game/rulesets/types.ts) — PokerDartsConfig is a
-- strict object holding only `rounds`.
--
-- No game_type_features mapping: v1 has no duration or opponent
-- toggle, as 0041 Baseball.
--
-- Capabilities: POKER_DARTS_V1 + RECREATIONAL + DETAILED_DARTS and
-- POKER_DARTS_V1 + ANALYTICS + VISUAL_BOARD (number and ring decide
-- every card; a visit total cannot carry them), declared in
-- seeds/0007_ruleset_version_capabilities.sql.
-- verification/0083_poker_darts_capability_checks.sql asserts them.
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
        '0198f000-0000-7000-8000-000000000029',
        'POKER_DARTS',
        'Poker Darts',
        'Three darts a round make a poker hand from the numbers hit; the best hand takes the point, most points wins.',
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
        '0198f100-0000-7000-8000-000000000040',
        '0198f000-0000-7000-8000-000000000029',
        'POKER_DARTS_V1',
        1,
        'Initial Poker Darts ruleset (Stud): two to four seats in setup order, a configured number of rounds (1-20); each round every seat throws one visit of three darts; a dart in 1-20 gives that number once (single), twice (double) or three times (treble), a bull or off-board dart is dead; the cards form a hand ranked five or more of a kind, straight flush, four of a kind, full house, flush, straight, three of a kind, two pair, pair, high card, straights and flushes judged on the three darts; ties within a category go by group numbers; the single best hand scores 1 point, a shared best hand draws the round; most points after the last round wins; seats tied on points play sudden-death rounds until a single best hand.',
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
        '0198f300-0000-7000-8000-000000000037',
        '0198f000-0000-7000-8000-000000000029',
        NULL,
        'Poker Darts',
        'Stud, five rounds, three darts a round.',
        '{"rounds": 5}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
