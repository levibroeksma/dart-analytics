-- ============================================================
-- Verification: 20261228002228_routine_step_key_without_draw_seed_checks.sql
--
-- Purpose:
-- Checks v_stats_routine_step_facts' step identity after migration
-- 20261228002228, over five one-step runs of one routine:
--
--   1. Two Double Down runs that differ only in drawSeed share one
--      step_key.
--   2. A third run with another duration keeps its own step_key:
--      only the seed is left out.
--   3. A step without a drawSeed hashes as under 0045, so stored
--      trends of unseeded steps do not restart.
--   4. step and configuration still carry the drawSeed.
--   5. A configuration that is a JSON array raises no error and
--      still yields a row.
--
-- Everything runs inside one transaction that ends in ROLLBACK.
-- Lookup rows are resolved by implementation_key.
-- ============================================================

BEGIN;

CREATE TEMP TABLE verification_results (
    step TEXT NOT NULL,
    check_name TEXT NOT NULL,
    result TEXT NOT NULL,
    detail TEXT
) ON COMMIT DROP;

CREATE TEMP TABLE runs (
    n INTEGER PRIMARY KEY,
    type_key TEXT NOT NULL,
    duration_seconds INTEGER NOT NULL,
    step_configuration JSONB NOT NULL
) ON COMMIT DROP;

INSERT INTO runs VALUES
    (1, 'DOUBLE_DOWN', 600, '{"drawSeed": 11}'),
    (2, 'DOUBLE_DOWN', 600, '{"drawSeed": 22}'),
    (3, 'DOUBLE_DOWN', 300, '{"drawSeed": 33}'),
    (4, 'SWITCHING', 600, '{"targetSequence": ["T20", "T19"]}'),
    (5, 'DOUBLE_DOWN', 600, '[1, 2]');

INSERT INTO players (id, auth_user_id, display_name, created_at, updated_at)
VALUES (
        '01990000-0000-7000-8000-000000170600',
        'verification-draw-seed-step-key',
        'Verification Owner',
        now(),
        now()
    );

INSERT INTO activities (id, player_id, status_id, started_at, completed_at, created_at)
SELECT ('01990000-0000-7000-8000-00000017061' || n)::uuid,
    '01990000-0000-7000-8000-000000170600',
    (SELECT id FROM game_statuses WHERE implementation_key = 'COMPLETED'),
    now() - interval '1 hour',
    now(),
    now()
FROM runs;

INSERT INTO activity_configurations (id, activity_id, configuration, created_at)
SELECT ('01990000-0000-7000-8000-00000017062' || n)::uuid,
    ('01990000-0000-7000-8000-00000017061' || n)::uuid,
    jsonb_build_object(
        'routineTemplateId', '01990000-0000-7000-8000-0000001706f1',
        'routineName', 'Seeded Steps',
        'steps', jsonb_build_array(jsonb_build_object(
            'sequenceNumber', 1,
            'exerciseTypeKey', type_key,
            'exerciseRulesetVersionKey', type_key || '_V1',
            'gameTypeKey', NULL,
            'gameRulesetVersionKey', NULL,
            'durationSeconds', duration_seconds,
            'configuration', step_configuration
        ))
    ),
    now()
FROM runs;

INSERT INTO exercise_sessions (
        id, activity_id, player_id, exercise_type_id, exercise_ruleset_version_id,
        capture_mode_id, input_mode_id,
        status_id, routine_step_sequence_number, started_at, completed_at, created_at
    )
SELECT ('01990000-0000-7000-8000-00000017063' || n)::uuid,
    ('01990000-0000-7000-8000-00000017061' || n)::uuid,
    '01990000-0000-7000-8000-000000170600',
    (SELECT id FROM exercise_types WHERE implementation_key = type_key),
    (SELECT id FROM exercise_ruleset_versions WHERE implementation_key = type_key || '_V1'),
    (SELECT id FROM capture_modes WHERE implementation_key = 'ANALYTICS'),
    (SELECT id FROM input_modes WHERE implementation_key = 'VISUAL_BOARD'),
    (SELECT id FROM game_statuses WHERE implementation_key = 'COMPLETED'),
    1,
    now() - interval '1 hour',
    now(),
    now()
FROM runs;

INSERT INTO exercise_configurations (id, exercise_session_id, configuration, created_at)
SELECT ('01990000-0000-7000-8000-00000017064' || n)::uuid,
    ('01990000-0000-7000-8000-00000017063' || n)::uuid,
    step_configuration,
    now()
FROM runs
WHERE jsonb_typeof(step_configuration) = 'object';

CREATE TEMP VIEW facts AS
SELECT r.n, f.step_key, f.step_fingerprint, f.step, f.configuration
FROM runs r
    JOIN v_stats_routine_step_facts f
        ON f.session_id = ('01990000-0000-7000-8000-00000017063' || r.n)::uuid;

INSERT INTO verification_results
SELECT '1', 'two runs that differ only in drawSeed share one step_key',
    CASE WHEN count(*) = 2 AND count(DISTINCT step_key) = 1 THEN 'PASS' ELSE 'FAIL' END,
    format('%s row(s), %s key(s)', count(*), count(DISTINCT step_key))
FROM facts
WHERE n IN (1, 2);

INSERT INTO verification_results
SELECT '2', 'another duration keeps its own step_key',
    CASE WHEN count(*) = 2 AND count(DISTINCT step_key) = 2 THEN 'PASS' ELSE 'FAIL' END,
    format('%s row(s), %s key(s)', count(*), count(DISTINCT step_key))
FROM facts
WHERE n IN (1, 3);

INSERT INTO verification_results
SELECT '3', 'a step without a drawSeed hashes as under 0045',
    CASE WHEN count(*) = 1
          AND bool_and(step_fingerprint = md5((step - 'sequenceNumber')::text))
          AND bool_and(step_key = '1-' || step_fingerprint)
         THEN 'PASS' ELSE 'FAIL' END,
    format('%s row(s); step_key=%s', count(*), max(step_key))
FROM facts
WHERE n = 4;

INSERT INTO verification_results
SELECT '4', 'step and configuration still carry the drawSeed',
    CASE WHEN count(*) = 1
          AND bool_and(step -> 'configuration' ->> 'drawSeed' = '11')
          AND bool_and(configuration ->> 'drawSeed' = '11')
         THEN 'PASS' ELSE 'FAIL' END,
    format('%s row(s)', count(*))
FROM facts
WHERE n = 1;

INSERT INTO verification_results
SELECT '5', 'an array configuration yields a row and no error',
    CASE WHEN count(*) = 1 AND bool_and(step_key IS NOT NULL) THEN 'PASS' ELSE 'FAIL' END,
    format('%s row(s)', count(*))
FROM facts
WHERE n = 5;

SELECT step, result, check_name, detail
FROM verification_results
ORDER BY step;

SELECT CASE
        WHEN count(*) FILTER (WHERE result = 'FAIL') = 0 THEN format('ALL %s CHECKS PASSED', count(*))
        ELSE format('%s OF %s CHECKS FAILED', count(*) FILTER (WHERE result = 'FAIL'), count(*))
    END AS summary
FROM verification_results;

ROLLBACK;
