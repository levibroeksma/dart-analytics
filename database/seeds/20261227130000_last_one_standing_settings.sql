-- ============================================================
-- Seed: 20261227130000_last_one_standing_settings.sql
--
-- Purpose:
-- Seed reference data for five new ruleset versions whose fixed values
-- became settings: Overs V2, High and Low V2, Knockout V2, Follow the
-- Leader V2 and Steeplechase V2. Each is a new ruleset_versions row under
-- the game type an earlier seed created.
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
        '01a2b7f8-5d15-7567-b7dd-3a29ab5c0e2d',
        '0198f000-0000-7000-8000-00000000001f',
        'OVERS_V2',
        2,
        'Overs V2: V1''s rules with 2, 3 or 5 lives, and a visit that must go over or under the player''s last one.',
        now()
    ),
    (
        '01a2b7f8-5d15-780c-914e-d5c32e8db2b9',
        '0198f000-0000-7000-8000-000000000021',
        'HIGH_AND_LOW_V2',
        2,
        'High and Low V2: V1''s rules with 3, 5 or 7 lives, and an equal score that loses a life or beats the target.',
        now()
    ),
    (
        '01a2b7f8-5d15-73dc-b531-4dafe10c2bc9',
        '0198f000-0000-7000-8000-000000000020',
        'KNOCKOUT_V2',
        2,
        'Knockout V2: V1''s rules with 1 to 5 strikes, an equal score that survives or takes a strike, and a target from the last survivor or from the last visit.',
        now()
    ),
    (
        '01a2b7f8-5d15-7699-880a-66f93bfb68fc',
        '0198f000-0000-7000-8000-00000000000e',
        'FOLLOW_THE_LEADER_V2',
        2,
        'Follow the Leader V2: V1''s rules with 3 or 5 lives, a match on the exact bed or any ring of the number, and the off hand for the first dart or for every setting dart.',
        now()
    ),
    (
        '01a2b7f8-5d15-76ef-b9da-e6344522d08d',
        '0198f000-0000-7000-8000-000000000023',
        'STEEPLECHASE_V2',
        2,
        'Steeplechase V2: V1''s rules with 2, 4 or 7 fences, a clear on the inner single or any single, 2 to 4 visits per number, and a finish on the inner bull or either bull.',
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
            ('OVERS_V2', 'RECREATIONAL', 'QUICK_SCORE'),
            ('OVERS_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('HIGH_AND_LOW_V2', 'RECREATIONAL', 'QUICK_SCORE'),
            ('HIGH_AND_LOW_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('KNOCKOUT_V2', 'RECREATIONAL', 'QUICK_SCORE'),
            ('KNOCKOUT_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('FOLLOW_THE_LEADER_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('FOLLOW_THE_LEADER_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('STEEPLECHASE_V2', 'ANALYTICS', 'VISUAL_BOARD')
    ) AS declared(ruleset_key, capture_key, input_key)
    JOIN ruleset_versions rv ON rv.implementation_key = declared.ruleset_key
    JOIN capture_modes cm ON cm.implementation_key = declared.capture_key
    JOIN input_modes im ON im.implementation_key = declared.input_key ON CONFLICT DO NOTHING;
COMMIT;
