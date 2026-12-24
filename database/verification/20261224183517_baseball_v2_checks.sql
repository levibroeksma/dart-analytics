-- ============================================================
-- Verification: 20261224183517_baseball_v2_checks.sql
--
-- Purpose:
-- Asserts seed 20261224183516, Baseball Darts' timed mode:
--
--   1. BASEBALL_V2 declares exactly its two capture pairs
--   2. the GAME template pins BASEBALL_V2 under BASEBALL
--   3. its default_configuration holds exactly the two V2 keys
--   4. v_exercise_template_catalog offers it with defaults
--
-- Usage:
--   psql "$DATABASE_URL" -f database/verification/20261224183517_baseball_v2_checks.sql
--
-- Expected: every result row reads PASS. Run only after
-- `npm run db:seed` has applied the seed.
-- ============================================================
BEGIN;

CREATE TEMP TABLE verification_results (
    step TEXT NOT NULL,
    check_name TEXT NOT NULL,
    result TEXT NOT NULL,
    detail TEXT
) ON COMMIT DROP;

INSERT INTO verification_results
SELECT '1', 'BASEBALL_V2 declares exactly its two capture pairs',
    CASE WHEN array_agg(cm.implementation_key || '/' || im.implementation_key ORDER BY cm.implementation_key)
        = ARRAY['ANALYTICS/VISUAL_BOARD', 'RECREATIONAL/DETAILED_DARTS'] THEN 'PASS' ELSE 'FAIL' END,
    format('%s of 2 found', count(*))
FROM ruleset_version_capabilities c
    JOIN ruleset_versions rv ON rv.id = c.ruleset_version_id
    JOIN capture_modes cm ON cm.id = c.capture_mode_id
    JOIN input_modes im ON im.id = c.input_mode_id
WHERE rv.implementation_key = 'BASEBALL_V2';

INSERT INTO verification_results
SELECT '2', 'the GAME template pins BASEBALL_V2 under BASEBALL',
    CASE WHEN count(*) = 1 THEN 'PASS' ELSE 'FAIL' END,
    format('%s of 1 pinned', count(*))
FROM exercise_templates et
    JOIN exercise_types xt ON xt.id = et.exercise_type_id
    JOIN game_types gt ON gt.id = et.game_type_id
    JOIN ruleset_versions rv ON rv.id = et.game_ruleset_version_id
WHERE et.id = '01a2a956-0683-7e76-b644-760aae08feb9'
    AND xt.implementation_key = 'GAME'
    AND et.is_system_template
    AND gt.implementation_key = 'BASEBALL'
    AND rv.implementation_key = 'BASEBALL_V2';

INSERT INTO verification_results
SELECT '3', 'default_configuration holds exactly the two V2 keys',
    CASE WHEN count(*) = 1 THEN 'PASS' ELSE 'FAIL' END,
    format('%s of 1 well-formed', count(*))
FROM exercise_templates et
WHERE et.id = '01a2a956-0683-7e76-b644-760aae08feb9'
    AND (SELECT array_agg(k ORDER BY k) FROM jsonb_object_keys(et.default_configuration) k)
        = ARRAY['duration_type', 'duration_value'];

INSERT INTO verification_results
SELECT '4', 'v_exercise_template_catalog offers it with defaults',
    CASE WHEN count(*) = 1 THEN 'PASS' ELSE 'FAIL' END,
    format('%s of 1 offered', count(*))
FROM v_exercise_template_catalog
WHERE game_ruleset_version_key = 'BASEBALL_V2'
    AND has_default_configuration;

SELECT step, result, check_name, detail
FROM verification_results
ORDER BY step, check_name;

SELECT CASE
        WHEN count(*) FILTER (WHERE result = 'FAIL') = 0 THEN format('ALL %s CHECKS PASSED', count(*))
        ELSE format('%s OF %s CHECKS FAILED', count(*) FILTER (WHERE result = 'FAIL'), count(*))
    END AS summary
FROM verification_results;

ROLLBACK;
