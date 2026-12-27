-- ============================================================
-- Seed: 20261227110903_score_race_settings.sql
--
-- Purpose:
-- Seed reference data for eight new ruleset versions whose fixed values
-- became settings: Bull 500 V3, Neighbours V2, Ace V2, Fives V2,
-- Gotcha V2, Gold Hunt V2, Blackjack Darts V2 and Indy 500 V2. Each is a
-- new ruleset_versions row under the game type an earlier seed created.
--
-- No new configuration_templates rows: the setup controllers reuse the
-- existing presets and always supply the new settings through their
-- configOverrides.
--
-- Capability rows are the ones each game's V1 has, mirroring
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
VALUES
    (
        '01a2b730-9387-7767-a890-d7419f32d87a',
        '0198f000-0000-7000-8000-000000000013',
        'BULL_500_V3',
        3,
        'Bull 500 V3: V2''s rules with a chosen target (300, 500 or 1000) and a chosen live number (20, 19, or both).',
        now()
    ),
    (
        '01a2b730-9389-76f2-9294-33230bd15ca0',
        '0198f000-0000-7000-8000-000000000031',
        'NEIGHBOURS_V2',
        2,
        'Neighbours V2: V1''s rules with a choice for the bulls: picks with extra throws, or picks only.',
        now()
    ),
    (
        '01a2b730-938a-7568-96c6-da55c97b362b',
        '0198f000-0000-7000-8000-000000000012',
        'ACE_V2',
        2,
        'Ace V2: V1''s rules with a choice for equal totals: share the win, or play extra rounds until one player leads.',
        now()
    ),
    (
        '01a2b730-938b-76fa-9b41-0d2371f6587a',
        '0198f000-0000-7000-8000-000000000011',
        'FIVES_V2',
        2,
        'Fives V2: V1''s rules with a chosen target (51, 61 or 101), a finish on the exact target or at least the target, and a dart off the board that either cancels the visit or scores 0.',
        now()
    ),
    (
        '01a2b730-938c-78dd-9747-f80ac609db5e',
        '0198f000-0000-7000-8000-000000000014',
        'GOTCHA_V2',
        2,
        'Gotcha V2: V1''s rules with a chosen target (101, 301 or 501), a last dart anywhere or on a double, and a kill that resets the player to 0 or makes them skip a turn.',
        now()
    ),
    (
        '01a2b730-938d-75ca-a3b1-b0283dc73c8d',
        '0198f000-0000-7000-8000-00000000001b',
        'GOLD_HUNT_V2',
        2,
        'Gold Hunt V2: V1''s rules with a choice for equal gold: a draw, or extra rounds until one player leads.',
        now()
    ),
    (
        '01a2b730-938e-7a99-91ce-84bb8b8cd756',
        '0198f000-0000-7000-8000-000000000027',
        'BLACKJACK_DARTS_V2',
        2,
        'Blackjack Darts V2: V1''s hand played over 1 to 10 rounds; the best hand wins the round, the most rounds win the game.',
        now()
    ),
    (
        '01a2b730-938f-7e98-805f-b4bbb077621f',
        '0198f000-0000-7000-8000-000000000015',
        'INDY_500_V2',
        2,
        'Indy 500 V2: V1''s race with a chosen length (250 or 500), a pit stop every 50 or 100 miles, and a chosen pit target (the bull or a double).',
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
            ('BULL_500_V3', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('BULL_500_V3', 'ANALYTICS', 'VISUAL_BOARD'),
            ('NEIGHBOURS_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('NEIGHBOURS_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('ACE_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('ACE_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('FIVES_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('FIVES_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('GOTCHA_V2', 'RECREATIONAL', 'QUICK_SCORE'),
            ('GOTCHA_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('GOLD_HUNT_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('GOLD_HUNT_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('BLACKJACK_DARTS_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('BLACKJACK_DARTS_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('INDY_500_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('INDY_500_V2', 'ANALYTICS', 'VISUAL_BOARD')
    ) AS declared(ruleset_key, capture_key, input_key)
    JOIN ruleset_versions rv ON rv.implementation_key = declared.ruleset_key
    JOIN capture_modes cm ON cm.implementation_key = declared.capture_key
    JOIN input_modes im ON im.implementation_key = declared.input_key ON CONFLICT DO NOTHING;
COMMIT;
