-- ============================================================
-- Verification: 20261224194728_alex_roy_finishing_routine_checks.sql
--
-- Purpose: proves against a live database what the seed of the same name can
-- only claim locally: the routine is a system template of three
-- steps and 55 minutes, in order, each on a template that pins the
-- ruleset it needs, and all three templates reach the routine
-- builder through v_exercise_template_catalog.
--
-- Reads seeded rows only and ends in ROLLBACK.
--
-- Usage:
--   psql "$DATABASE_URL" -f database/verification/20261224194728_alex_roy_finishing_routine_checks.sql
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
    sequence_number INTEGER NOT NULL,
    template_name TEXT NOT NULL,
    ruleset_key TEXT NOT NULL,
    minutes INTEGER NOT NULL
) ON COMMIT DROP;

INSERT INTO expected VALUES
    (1, 'Doubles Training — Hard', 'DOUBLES_TRAINING_V3', 10),
    (2, 'Catch 40: 80–100', 'CHECKOUT_SEQUENCE_V1', 15),
    (3, 'Frustration: D1–D20', 'SETUP_FINISH_V1', 30);

INSERT INTO verification_results
SELECT '1',
    format('step %s is %s on %s for %s minutes', e.sequence_number, e.template_name, e.ruleset_key, e.minutes),
    CASE WHEN count(s.id) = 1 THEN 'PASS' ELSE 'FAIL' END,
    format('%s matching step(s)', count(s.id))
FROM expected e
    LEFT JOIN routine_templates r ON r.name = 'Alex Roy''s Finishing Routine'
        AND r.is_system_template
    LEFT JOIN exercise_templates t ON t.name = e.template_name
        AND t.is_system_template
        AND e.ruleset_key IN (
            SELECT rv.implementation_key
            FROM ruleset_versions rv
            WHERE rv.id = t.game_ruleset_version_id
            UNION ALL
            SELECT erv.implementation_key
            FROM exercise_ruleset_versions erv
            WHERE erv.id = t.exercise_ruleset_version_id
        )
    LEFT JOIN duration_types d ON d.implementation_key = 'MINUTES'
    LEFT JOIN routine_steps s ON s.routine_template_id = r.id
        AND s.exercise_template_id = t.id
        AND s.sequence_number = e.sequence_number
        AND s.duration_type_id = d.id
        AND s.duration_value = e.minutes
GROUP BY e.sequence_number, e.template_name, e.ruleset_key, e.minutes;

INSERT INTO verification_results
SELECT '2',
    'the routine has three steps and 55 minutes',
    CASE WHEN count(*) = 3 AND sum(s.duration_value) = 55 THEN 'PASS' ELSE 'FAIL' END,
    format('%s step(s), %s minutes', count(*), sum(s.duration_value))
FROM routine_steps s
    JOIN routine_templates r ON r.id = s.routine_template_id
WHERE r.name = 'Alex Roy''s Finishing Routine';

INSERT INTO verification_results
SELECT '3',
    'v_exercise_template_catalog offers all three templates',
    CASE WHEN count(*) = 3 THEN 'PASS' ELSE 'FAIL' END,
    format('%s catalog row(s)', count(*))
FROM v_exercise_template_catalog c
    JOIN expected e ON e.template_name = c.name
WHERE c.has_default_configuration;

SELECT step, result, check_name, detail
FROM verification_results
ORDER BY length(step), step, check_name;

SELECT CASE
        WHEN count(*) FILTER (WHERE result = 'FAIL') = 0 THEN format('ALL %s CHECKS PASSED', count(*))
        ELSE format('%s OF %s CHECKS FAILED', count(*) FILTER (WHERE result = 'FAIL'), count(*))
    END AS summary
FROM verification_results;

ROLLBACK;
