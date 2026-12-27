-- ============================================================
-- Seed: 20261227150000_claim_the_board_settings.sql
--
-- Purpose:
-- Seed reference data for ten new ruleset versions whose fixed values
-- became settings: Shoot Out V2, Bingo Darts V2, Castle V2, Scram V2, Shove
-- Ha'penny V2, Noughts and Crosses V2, Warfare V2, Prisoner V2, Mulligan V2
-- and Battleship Darts V2. Each is a new ruleset_versions row under the game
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
        '01a2b822-23c0-7c7c-b835-2409d9cd4bc5',
        '0198f000-0000-7000-8000-000000000022',
        'SHOOT_OUT_V2',
        2,
        'Shoot Out V2: V1''s rules, with the bull as an optional 21st target.',
        now()
    ),
    (
        '01a2b822-23c0-7ff7-b5ec-25cb664c1092',
        '0198f000-0000-7000-8000-000000000026',
        'BINGO_DARTS_V2',
        2,
        'Bingo Darts V2: V1''s rules with cards of 5 to 9 numbers, different or the same for every seat, closed in any order or as dealt.',
        now()
    ),
    (
        '01a2b822-23c0-7c4e-8d31-c9e31c701e89',
        '0198f000-0000-7000-8000-000000000016',
        'CASTLE_V2',
        2,
        'Castle V2: V1''s rules with 10, 15 or 20 bricks to win, and an optional bull to finish.',
        now()
    ),
    (
        '01a2b822-23c0-7ed7-a27e-6ea443f2fd49',
        '0198f000-0000-7000-8000-000000000025',
        'SCRAM_V2',
        2,
        'Scram V2: V1''s rules on all 21 targets or on 15 to 20 and the bull, 1 to 3 marks to close a target, in any order or from low to high.',
        now()
    ),
    (
        '01a2b822-23c0-7cfc-b303-1c2771481053',
        '0198f000-0000-7000-8000-000000000028',
        'SHOVE_HAPENNY_V2',
        2,
        'Shove Ha''penny V2: V1''s rules with 9 or 15 beds, and surplus marks that go to the opponent or are lost.',
        now()
    ),
    (
        '01a2b822-23c0-7539-bdec-b5b9ed48d245',
        '0198f000-0000-7000-8000-00000000002a',
        'NOUGHTS_AND_CROSSES_V2',
        2,
        'Noughts and Crosses V2: V1''s rules on the mixed grid, a grid of doubles or a grid of trebles.',
        now()
    ),
    (
        '01a2b822-23c0-7e42-b3ad-5d26775deed2',
        '0198f000-0000-7000-8000-00000000001a',
        'WARFARE_V2',
        2,
        'Warfare V2: V1''s rules with 1 or 3 lives per soldier, and hits that count in any ring or only in a double or treble.',
        now()
    ),
    (
        '01a2b822-23c0-72cb-a4a1-98a4df37db2c',
        '0198f000-0000-7000-8000-000000000010',
        'PRISONER_V2',
        2,
        'Prisoner V2: V1''s rules, moving on with the outer single or with the double of the number.',
        now()
    ),
    (
        '01a2b822-23c0-71be-9d9b-92d0bd75a80b',
        '0198f000-0000-7000-8000-000000000024',
        'MULLIGAN_V2',
        2,
        'Mulligan V2: V1''s rules with a mark on a treble or on a double or treble, 2 or 3 marks to close, and the numbers closed as listed or in any order.',
        now()
    ),
    (
        '01a2b822-23c0-7799-ae84-c4f05bc2ebb2',
        '0198f000-0000-7000-8000-000000000030',
        'BATTLESHIP_DARTS_V2',
        2,
        'Battleship Darts V2: V1''s rules with the full fleet of 8 ships or a small fleet of 6.',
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
            ('SHOOT_OUT_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('SHOOT_OUT_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('BINGO_DARTS_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('BINGO_DARTS_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('CASTLE_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('CASTLE_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('SCRAM_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('SCRAM_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('SHOVE_HAPENNY_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('SHOVE_HAPENNY_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('NOUGHTS_AND_CROSSES_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('WARFARE_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('WARFARE_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('PRISONER_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('MULLIGAN_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('MULLIGAN_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('BATTLESHIP_DARTS_V2', 'ANALYTICS', 'VISUAL_BOARD')
    ) AS declared(ruleset_key, capture_key, input_key)
    JOIN ruleset_versions rv ON rv.implementation_key = declared.ruleset_key
    JOIN capture_modes cm ON cm.implementation_key = declared.capture_key
    JOIN input_modes im ON im.implementation_key = declared.input_key ON CONFLICT DO NOTHING;
COMMIT;
