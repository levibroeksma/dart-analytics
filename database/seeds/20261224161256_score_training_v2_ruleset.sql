-- ============================================================
-- Seed: 20261224161256_score_training_v2_ruleset.sql
--
-- Purpose:
-- Seed reference data for Score Training V2: V1 plus a scoring variant
-- (Standard, Big Bull, Multiple Count-Up, Eagle's Eye, Streak, Up Down)
-- and an optional solo target score — see
-- app/src/modules/game/score-training.engine.module.ts. No new
-- game_types row: SCORE_TRAINING_V2 is a new ruleset_versions row under
-- the SCORE_TRAINING game type 0001 already created.
--
-- No new configuration_templates row: the setup controller reuses the
-- presets V1 uses and always supplies duration_value, variant and
-- target_score through its configOverrides.
--
-- Capability rows: SCORE_TRAINING_V2 + RECREATIONAL + QUICK_SCORE and
-- SCORE_TRAINING_V2 + ANALYTICS + VISUAL_BOARD, mirroring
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
        '01a2a8d3-b29f-77ae-9e73-727f97ab8857',
        '0198f000-0000-7000-8000-000000000004',
        'SCORE_TRAINING_V2',
        2,
        'Score Training V2: adds a scoring variant (Standard, Big Bull, Multiple Count-Up, Eagle''s Eye, Streak, Up Down) and an optional solo target score.',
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
            ('SCORE_TRAINING_V2', 'RECREATIONAL', 'QUICK_SCORE'),
            ('SCORE_TRAINING_V2', 'ANALYTICS', 'VISUAL_BOARD')
    ) AS declared(ruleset_key, capture_key, input_key)
    JOIN ruleset_versions rv ON rv.implementation_key = declared.ruleset_key
    JOIN capture_modes cm ON cm.implementation_key = declared.capture_key
    JOIN input_modes im ON im.implementation_key = declared.input_key ON CONFLICT DO NOTHING;
COMMIT;
