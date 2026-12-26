-- ============================================================
-- Verification: 20261226125942_preset_practice_routines_checks.sql
--
-- Purpose: proves against a live database what the seed preset_practice_routines
-- can only claim locally: nine system routines with exactly the
-- expected steps, in order, each on the expected template, ruleset and
-- minutes; each routine opens with a 10-minute warm-up and totals 30
-- to 60 minutes; and v_routine_execution serves all nine.
--
-- Reads seeded rows only and ends in ROLLBACK.
--
-- Usage:
--   psql "$DATABASE_URL" -f database/verification/20261226125942_preset_practice_routines_checks.sql
--
-- Expected: every result row reads PASS.
-- ============================================================
BEGIN;

CREATE TEMP TABLE verification_results (
    step TEXT NOT NULL,
    check_name TEXT NOT NULL,
    result TEXT NOT NULL,
    detail TEXT
) ON COMMIT DROP;

CREATE TEMP TABLE expected (
    routine_name TEXT NOT NULL,
    sequence_number INTEGER NOT NULL,
    template_name TEXT NOT NULL,
    ruleset_key TEXT NOT NULL,
    minutes INTEGER NOT NULL
) ON COMMIT DROP;

INSERT INTO expected VALUES
    ('Scoring Basics', 1, 'Twenties Warm-Up', 'WARM_UP_V1', 10),
    ('Scoring Basics', 2, 'Big Trebles', 'HIT_COUNT_V1', 10),
    ('Scoring Basics', 3, 'Score Training (timed)', 'SCORE_TRAINING_V1', 10),
    ('Heavy Scoring', 1, 'Warm-Up', 'WARM_UP_V1', 10),
    ('Heavy Scoring', 2, 'Target Scoring', 'TARGET_SCORING_V1', 10),
    ('Heavy Scoring', 3, 'SwitchBlade', 'SWITCHBLADE_V1', 10),
    ('Heavy Scoring', 4, '65 or More', 'SCORE_THRESHOLD_V1', 10),
    ('Heavy Scoring', 5, 'Score Training (timed)', 'SCORE_TRAINING_V1', 10),
    ('Doubles Basics', 1, 'Warm-Up', 'WARM_UP_V1', 10),
    ('Doubles Basics', 2, 'Double Pattern', 'DOUBLE_PATTERN_V1', 10),
    ('Doubles Basics', 3, 'Doubles Training — Hard', 'DOUBLES_TRAINING_V3', 10),
    ('Doubles Under Pressure', 1, 'Warm-Up Advanced', 'WARM_UP_V1', 10),
    ('Doubles Under Pressure', 2, 'Halving Doubles', 'HALVING_DOUBLES_V1', 5),
    ('Doubles Under Pressure', 3, 'Doubles Lock', 'DOUBLES_LOCK_V1', 15),
    ('Doubles Under Pressure', 4, 'Bob''s 27 (timed)', 'BOBS27_V3', 10),
    ('Checkout Basics', 1, 'Warm-Up', 'WARM_UP_V1', 10),
    ('Checkout Basics', 2, 'Halving Doubles', 'HALVING_DOUBLES_V1', 5),
    ('Checkout Basics', 3, 'Double Down', 'DOUBLE_DOWN_V1', 10),
    ('Checkout Basics', 4, 'Finishing', 'TUOD_V1', 10),
    ('Checkout Climb', 1, 'Warm-Up Advanced', 'WARM_UP_V1', 10),
    ('Checkout Climb', 2, 'Catch 40: 80–100', 'CHECKOUT_SEQUENCE_V1', 15),
    ('Checkout Climb', 3, 'Hubbe', 'CHECKOUT_TIERS_V1', 15),
    ('Checkout Climb', 4, '121 (timed)', '121_V2', 10),
    ('Checkout Climb', 5, 'Random Checkout', 'RANDOM_CHECKOUT_V1', 10),
    ('One of Each', 1, 'Warm-Up', 'WARM_UP_V1', 10),
    ('One of Each', 2, 'Big Trebles', 'HIT_COUNT_V1', 10),
    ('One of Each', 3, 'Doubles Training — Hard', 'DOUBLES_TRAINING_V3', 10),
    ('One of Each', 4, 'Random Checkout', 'RANDOM_CHECKOUT_V1', 10),
    ('Match Practice', 1, 'Twenties Warm-Up', 'WARM_UP_V1', 10),
    ('Match Practice', 2, 'Cricket Numbers', 'CRICKET_NUMBERS_V1', 5),
    ('Match Practice', 3, 'Score Training (timed)', 'SCORE_TRAINING_V1', 10),
    ('Match Practice', 4, 'Double Down', 'DOUBLE_DOWN_V1', 10),
    ('Match Practice', 5, 'Speed 501', '501_V3', 15),
    ('Full Session', 1, 'Warm-Up', 'WARM_UP_V1', 10),
    ('Full Session', 2, 'Chain', 'SWITCHING_CHAIN_V1', 10),
    ('Full Session', 3, '65 or More', 'SCORE_THRESHOLD_V1', 10),
    ('Full Session', 4, 'Bob''s 27 (timed)', 'BOBS27_V3', 10),
    ('Full Session', 5, 'Finishing', 'TUOD_V1', 10),
    ('Full Session', 6, 'Speed 501', '501_V3', 10);

CREATE TEMP TABLE actual ON COMMIT DROP AS
SELECT r.name::text AS routine_name,
    s.sequence_number::integer AS sequence_number,
    t.name::text AS template_name,
    COALESCE(rv.implementation_key, erv.implementation_key)::text AS ruleset_key,
    s.duration_value::integer AS minutes,
    et.implementation_key AS exercise_type_key
FROM routine_steps s
    JOIN routine_templates r ON r.id = s.routine_template_id
        AND r.is_system_template
    JOIN exercise_templates t ON t.id = s.exercise_template_id
        AND t.is_system_template
    JOIN exercise_types et ON et.id = t.exercise_type_id
    JOIN duration_types d ON d.id = s.duration_type_id
        AND d.implementation_key = 'MINUTES'
    LEFT JOIN ruleset_versions rv ON rv.id = t.game_ruleset_version_id
    LEFT JOIN exercise_ruleset_versions erv ON erv.id = t.exercise_ruleset_version_id
WHERE r.name IN (SELECT routine_name FROM expected);

INSERT INTO verification_results
SELECT '1',
    format('%s has exactly its expected steps', n.routine_name),
    CASE WHEN count(d.*) = 0 THEN 'PASS' ELSE 'FAIL' END,
    format('%s differing step(s)', count(d.*))
FROM (SELECT DISTINCT routine_name FROM expected) n
    LEFT JOIN (
        (SELECT * FROM expected
         EXCEPT ALL
         SELECT routine_name, sequence_number, template_name, ruleset_key, minutes FROM actual)
        UNION ALL
        (SELECT routine_name, sequence_number, template_name, ruleset_key, minutes FROM actual
         EXCEPT ALL
         SELECT * FROM expected)
    ) d ON d.routine_name = n.routine_name
GROUP BY n.routine_name;

INSERT INTO verification_results
SELECT '2',
    format('%s opens with a 10-minute warm-up and lasts 30 to 60 minutes', routine_name),
    CASE
        WHEN count(*) FILTER (WHERE sequence_number = 1 AND exercise_type_key = 'WARM_UP' AND minutes = 10) = 1
            AND sum(minutes) BETWEEN 30 AND 60 THEN 'PASS'
        ELSE 'FAIL'
    END,
    format('%s minutes', sum(minutes))
FROM actual
GROUP BY routine_name;

INSERT INTO verification_results
SELECT '3',
    'v_routine_execution serves all nine routines and their steps',
    CASE WHEN count(DISTINCT v.routine_id) = 9 AND count(*) = (SELECT count(*) FROM expected) THEN 'PASS' ELSE 'FAIL' END,
    format('%s routine(s), %s step(s)', count(DISTINCT v.routine_id), count(*))
FROM v_routine_execution v
WHERE v.is_system_template
    AND v.routine_name IN (SELECT routine_name FROM expected);

SELECT step, result, check_name, detail
FROM verification_results
ORDER BY length(step), step, check_name;

SELECT CASE
        WHEN count(*) FILTER (WHERE result = 'FAIL') = 0 THEN format('ALL %s CHECKS PASSED', count(*))
        ELSE format('%s OF %s CHECKS FAILED', count(*) FILTER (WHERE result = 'FAIL'), count(*))
    END AS summary
FROM verification_results;

ROLLBACK;
