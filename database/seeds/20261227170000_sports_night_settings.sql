-- ============================================================
-- Seed: 20261227170000_sports_night_settings.sql
--
-- Purpose:
-- Seed reference data for nine new ruleset versions whose fixed values
-- became settings: English Cricket V2, Hare and Hounds V2, Golf Darts V2,
-- DOLF V2, Football Darts V2, Tennis Darts V2, Bowls Darts V2, Lawn Darts V2
-- and Snooker Darts V2. Each is a new ruleset_versions row under the game
-- type an earlier seed created.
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
        '01a2b86c-eaae-7847-b5b2-92cf58f9e792',
        '0198f000-0000-7000-8000-000000000017',
        'ENGLISH_CRICKET_V2',
        2,
        'English Cricket V2: V1''s rules with runs above 30 or 40, 5 or 10 wickets an innings, and a second innings that can stop when the chaser is ahead.',
        now()
    ),
    (
        '01a2b86c-eaae-74cb-9a99-7253627472b4',
        '0198f000-0000-7000-8000-000000000018',
        'HARE_AND_HOUNDS_V2',
        2,
        'Hare and Hounds V2: V1''s rules with the Hound starting on 5, 12 or 9, and moving on in any ring or only with a double.',
        now()
    ),
    (
        '01a2b86c-eaae-76e5-b910-2ad4865f8e50',
        '0198f000-0000-7000-8000-00000000001c',
        'GOLF_DARTS_V2',
        2,
        'Golf Darts V2: V1''s rules over 9, 18 or 20 holes, with the inner single worth 3 or 4 strokes.',
        now()
    ),
    (
        '01a2b86c-eaae-719d-85d7-9b70bf576f38',
        '0198f000-0000-7000-8000-00000000001e',
        'DOLF_V2',
        2,
        'DOLF V2: V1''s rules over holes 1 to 9, 11 to 19 or 1 to 20, with the bull bonus on or off.',
        now()
    ),
    (
        '01a2b86c-eaae-7c5d-8d4d-f8097c4d3eb5',
        '0198f000-0000-7000-8000-000000000019',
        'FOOTBALL_DARTS_V2',
        2,
        'Football Darts V2: V1''s rules to 1 to 20 goals, with a dart off the board that can lose the ball.',
        now()
    ),
    (
        '01a2b86c-eaae-7f60-a74f-6210da04fbb1',
        '0198f000-0000-7000-8000-00000000002b',
        'TENNIS_DARTS_V2',
        2,
        'Tennis Darts V2: V1''s rules with the Ace on or off.',
        now()
    ),
    (
        '01a2b86c-eaae-7b94-aa2a-1ae9bedfc87a',
        '0198f000-0000-7000-8000-00000000002d',
        'BOWLS_DARTS_V2',
        2,
        'Bowls Darts V2: V1''s rules with an end scored by the closest darts, by darts on the jack number, or 3 on the jack and 1 beside it.',
        now()
    ),
    (
        '01a2b86c-eaae-7c83-98ae-9d8ac9986618',
        '0198f000-0000-7000-8000-00000000002e',
        'LAWN_DARTS_V2',
        2,
        'Lawn Darts V2: V1''s rules to exactly 9, 15 or 21.',
        now()
    ),
    (
        '01a2b86c-eaae-7b49-b0de-42fc5a2092be',
        '0198f000-0000-7000-8000-00000000002f',
        'SNOOKER_DARTS_V2',
        2,
        'Snooker Darts V2: V1''s rules with 6 or 15 reds.',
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
            ('ENGLISH_CRICKET_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('ENGLISH_CRICKET_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('HARE_AND_HOUNDS_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('HARE_AND_HOUNDS_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('GOLF_DARTS_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('GOLF_DARTS_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('DOLF_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('DOLF_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('FOOTBALL_DARTS_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('FOOTBALL_DARTS_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('TENNIS_DARTS_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('TENNIS_DARTS_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('BOWLS_DARTS_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('BOWLS_DARTS_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('LAWN_DARTS_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('LAWN_DARTS_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('SNOOKER_DARTS_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('SNOOKER_DARTS_V2', 'ANALYTICS', 'VISUAL_BOARD')
    ) AS declared(ruleset_key, capture_key, input_key)
    JOIN ruleset_versions rv ON rv.implementation_key = declared.ruleset_key
    JOIN capture_modes cm ON cm.implementation_key = declared.capture_key
    JOIN input_modes im ON im.implementation_key = declared.input_key ON CONFLICT DO NOTHING;
COMMIT;
