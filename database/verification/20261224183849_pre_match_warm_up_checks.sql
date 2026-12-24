-- ============================================================
-- Verification: 20261224183849_pre_match_warm_up_checks.sql
--
-- Purpose:
-- Prove against a live database that the Pre-Match Warm-Up
-- system routine resolves to its three steps in order, 20
-- minutes in total, and that step 1 warms up on the 20 alone.
-- The exercise types behind steps 2 and 3 are checked in
-- 0047_exercise_type_seed_checks.sql.
--
-- Reads seeded rows only and ends in ROLLBACK.
--
-- Usage:
--   psql "$DATABASE_URL" -f database/verification/20261224183849_pre_match_warm_up_checks.sql
--
-- Expected: every result row reads PASS. Run after
-- `npm run db:seed`.
-- ============================================================
BEGIN;

CREATE TEMP TABLE verification_results (
    step TEXT NOT NULL,
    check_name TEXT NOT NULL,
    result TEXT NOT NULL,
    detail TEXT
) ON COMMIT DROP;

INSERT INTO verification_results
SELECT '1',
    'the routine runs warm-up, Cricket Numbers and Double Down for 10, 5 and 5 minutes',
    CASE
        WHEN string_agg(s.line, ', ' ORDER BY s.sequence_number) = 'WARM_UP 10 MINUTES, CRICKET_NUMBERS 5 MINUTES, DOUBLE_DOWN 5 MINUTES' THEN 'PASS'
        ELSE 'FAIL'
    END,
    coalesce(string_agg(s.line, ', ' ORDER BY s.sequence_number), 'no steps')
FROM (
        SELECT rs.sequence_number,
            format('%s %s %s', et.implementation_key, rs.duration_value, dt.implementation_key) AS line
        FROM routine_templates rt
            JOIN routine_steps rs ON rs.routine_template_id = rt.id
            JOIN duration_types dt ON dt.id = rs.duration_type_id
            JOIN exercise_templates t ON t.id = rs.exercise_template_id
            JOIN exercise_types et ON et.id = t.exercise_type_id
        WHERE rt.name = 'Pre-Match Warm-Up'
            AND rt.is_system_template
            AND rt.player_id IS NULL
    ) s;

INSERT INTO verification_results
SELECT '2',
    'the Twenties Warm-Up template has one section, on the 20',
    CASE WHEN count(*) = 1 THEN 'PASS' ELSE 'FAIL' END,
    format('%s matching template(s)', count(*))
FROM exercise_templates t
    JOIN exercise_ruleset_versions erv ON erv.id = t.exercise_ruleset_version_id
WHERE t.name = 'Twenties Warm-Up'
    AND t.is_system_template
    AND erv.implementation_key = 'WARM_UP_V1'
    AND jsonb_array_length(t.default_configuration -> 'phases') = 1
    AND t.default_configuration -> 'phases' -> 0 -> 'targets' = '[20]'::jsonb;

SELECT step, result, check_name, detail
FROM verification_results
ORDER BY step, check_name;

SELECT CASE
        WHEN count(*) FILTER (WHERE result = 'FAIL') = 0 THEN format('ALL %s CHECKS PASSED', count(*))
        ELSE format('%s OF %s CHECKS FAILED', count(*) FILTER (WHERE result = 'FAIL'), count(*))
    END AS summary
FROM verification_results;

ROLLBACK;
