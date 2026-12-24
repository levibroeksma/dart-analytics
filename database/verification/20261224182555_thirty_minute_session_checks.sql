-- ============================================================
-- Verification: 20261224182555_thirty_minute_session_checks.sql
--
-- Purpose:
-- Asserts seeds 20261224182553 (BOBS27_V3) and 20261224182554
-- (the Thirty-Minute Session routine):
--
--   1. BOBS27_V3 exists under BOBS27 with both mode pairs
--   2. the two new GAME templates pin BOBS27_V3 and 501_V3
--   3. the routine's four steps run the expected rulesets and
--      minutes in order, and sum to 30
--   4. v_routine_execution serves the routine
--
-- Usage:
--   psql "$DATABASE_URL" -f database/verification/20261224182555_thirty_minute_session_checks.sql
--
-- Expected: every result row reads PASS. Run after `npm run db:seed`.
-- ============================================================
BEGIN;

CREATE TEMP TABLE verification_results (
    step TEXT NOT NULL,
    check_name TEXT NOT NULL,
    result TEXT NOT NULL,
    detail TEXT
) ON COMMIT DROP;

INSERT INTO verification_results
SELECT '1', 'BOBS27_V3 declares two mode pairs under BOBS27',
    CASE WHEN count(*) = 2 THEN 'PASS' ELSE 'FAIL' END,
    format('%s of 2 found', count(*))
FROM ruleset_version_capabilities c
    JOIN ruleset_versions rv ON rv.id = c.ruleset_version_id
    JOIN game_types gt ON gt.id = rv.game_type_id
WHERE rv.implementation_key = 'BOBS27_V3'
    AND gt.implementation_key = 'BOBS27';

INSERT INTO verification_results
SELECT '2', 'the two GAME templates pin their timed rulesets',
    CASE WHEN count(*) = 2 THEN 'PASS' ELSE 'FAIL' END,
    format('%s of 2 pinned', count(*))
FROM exercise_templates et
    JOIN exercise_types xt ON xt.id = et.exercise_type_id
    JOIN ruleset_versions rv ON rv.id = et.game_ruleset_version_id
WHERE xt.implementation_key = 'GAME'
    AND et.is_system_template
    AND (et.id, rv.implementation_key) IN (
        ('01a2a94d-7154-7521-8f22-ad3f5a296bc7', 'BOBS27_V3'),
        ('01a2a94d-7154-79c5-8770-8e556e6e0747', '501_V3'));

INSERT INTO verification_results
SELECT '3', 'the four steps run in order and sum to 30 minutes',
    CASE WHEN string_agg(rv.implementation_key || ':' || rs.duration_value, ' ' ORDER BY rs.sequence_number)
            = 'AROUND_THE_CLOCK_V2:5 SCORE_TRAINING_V1:10 BOBS27_V3:10 501_V3:5'
        AND bool_and(dt.implementation_key = 'MINUTES')
        THEN 'PASS' ELSE 'FAIL' END,
    string_agg(rv.implementation_key || ':' || rs.duration_value, ' ' ORDER BY rs.sequence_number)
FROM routine_steps rs
    JOIN routine_templates rt ON rt.id = rs.routine_template_id
    JOIN exercise_templates et ON et.id = rs.exercise_template_id
    JOIN ruleset_versions rv ON rv.id = et.game_ruleset_version_id
    JOIN duration_types dt ON dt.id = rs.duration_type_id
WHERE rt.name = 'Thirty-Minute Session'
    AND rt.is_system_template;

INSERT INTO verification_results
SELECT '4', 'v_routine_execution serves the routine''s four steps',
    CASE WHEN count(*) = 4 THEN 'PASS' ELSE 'FAIL' END,
    format('%s of 4 rows', count(*))
FROM v_routine_execution
WHERE routine_id = '01a2a94c-9c60-72d5-9471-a09a36d7ce2c';

SELECT step, result, check_name, detail
FROM verification_results
ORDER BY step, check_name;

SELECT CASE
        WHEN count(*) FILTER (WHERE result = 'FAIL') = 0 THEN format('ALL %s CHECKS PASSED', count(*))
        ELSE format('%s OF %s CHECKS FAILED', count(*) FILTER (WHERE result = 'FAIL'), count(*))
    END AS summary
FROM verification_results;

ROLLBACK;
