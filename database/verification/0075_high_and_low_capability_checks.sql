-- ============================================================
-- Verification: 0075_high_and_low_capability_checks.sql
--
-- Mirrors 0010_around_the_clock_capability_checks.sql's shape, re-scoped for the
-- additive HIGH_AND_LOW_V1 rows appended to 0007_ruleset_
-- version_capabilities.sql's own VALUES list. No PostgreSQL
-- server exists in the container that authored this file (D193),
-- so it asserts against a real Neon database before merge:
--
--   1. HIGH_AND_LOW_V1 + RECREATIONAL + QUICK_SCORE
--      resolved through the implementation_key joins
--   2. HIGH_AND_LOW_V1 + ANALYTICS + VISUAL_BOARD resolved likewise
--   3. no exercise_sessions row is left undeclared
--
-- Full-table exact-count parity (every declared triple present,
-- no unexpected row) lives in 0007_capability_seed_checks.sql
-- alone — see that file's header for why. This script owns only
-- HIGH_AND_LOW_V1's own addition.
--
-- Usage:
--   psql "$DATABASE_URL" -f database/verification/0075_high_and_low_capability_checks.sql
--
-- Expected: every result row reads PASS. Run only after
-- `npm run db:seed` has applied seeds/0007 and seeds/0075.
-- ============================================================
BEGIN;

CREATE TEMP TABLE verification_results (
    step TEXT NOT NULL,
    check_name TEXT NOT NULL,
    result TEXT NOT NULL,
    detail TEXT
) ON COMMIT DROP;

-- ------------------------------------------------------------
-- Step 1: HIGH_AND_LOW_V1 + RECREATIONAL + QUICK_SCORE resolved.
-- ------------------------------------------------------------
INSERT INTO verification_results
SELECT '1',
    'HIGH_AND_LOW_V1 / RECREATIONAL / QUICK_SCORE resolves to a seeded row',
    CASE
        WHEN c.ruleset_version_id IS NOT NULL THEN 'PASS'
        ELSE 'FAIL'
    END,
    CASE
        WHEN c.ruleset_version_id IS NOT NULL THEN NULL
        WHEN rv.id IS NULL THEN 'no ruleset_versions row for HIGH_AND_LOW_V1'
        ELSE 'lookups resolved but no matching ruleset_version_capabilities row'
    END
FROM (VALUES ('HIGH_AND_LOW_V1')) AS k(implementation_key)
    LEFT JOIN ruleset_versions rv ON rv.implementation_key = k.implementation_key
    LEFT JOIN capture_modes cm ON cm.implementation_key = 'RECREATIONAL'
    LEFT JOIN input_modes im ON im.implementation_key = 'QUICK_SCORE'
    LEFT JOIN ruleset_version_capabilities c ON c.ruleset_version_id = rv.id
    AND c.capture_mode_id = cm.id
    AND c.input_mode_id = im.id;

-- ------------------------------------------------------------
-- Step 2: HIGH_AND_LOW_V1 + ANALYTICS + VISUAL_BOARD resolved.
-- ------------------------------------------------------------
INSERT INTO verification_results
SELECT '2',
    'HIGH_AND_LOW_V1 / ANALYTICS / VISUAL_BOARD resolves to a seeded row',
    CASE
        WHEN c.ruleset_version_id IS NOT NULL THEN 'PASS'
        ELSE 'FAIL'
    END,
    CASE
        WHEN c.ruleset_version_id IS NOT NULL THEN NULL
        WHEN rv.id IS NULL THEN 'no ruleset_versions row for HIGH_AND_LOW_V1'
        ELSE 'lookups resolved but no matching ruleset_version_capabilities row'
    END
FROM (VALUES ('HIGH_AND_LOW_V1')) AS k(implementation_key)
    LEFT JOIN ruleset_versions rv ON rv.implementation_key = k.implementation_key
    LEFT JOIN capture_modes cm ON cm.implementation_key = 'ANALYTICS'
    LEFT JOIN input_modes im ON im.implementation_key = 'VISUAL_BOARD'
    LEFT JOIN ruleset_version_capabilities c ON c.ruleset_version_id = rv.id
    AND c.capture_mode_id = cm.id
    AND c.input_mode_id = im.id;

-- ------------------------------------------------------------
-- Step 3: no live exercise_sessions row is left undeclared.
-- ------------------------------------------------------------
INSERT INTO verification_results
SELECT '3',
    'no exercise_sessions row is undeclared',
    CASE
        WHEN undeclared = 0 THEN 'PASS'
        ELSE 'FAIL'
    END,
    format('%s of %s session(s) undeclared', undeclared, total)
FROM (
        SELECT count(*) AS total,
            count(*) FILTER (
                WHERE NOT EXISTS (
                        SELECT 1
                        FROM ruleset_version_capabilities c
                        WHERE c.ruleset_version_id = es.ruleset_version_id
                            AND c.capture_mode_id = es.capture_mode_id
                            AND c.input_mode_id = es.input_mode_id
                    )
            ) AS undeclared
        FROM exercise_sessions es
        WHERE es.ruleset_version_id IS NOT NULL
            AND es.capture_mode_id IS NOT NULL
            AND es.input_mode_id IS NOT NULL
    ) counts;

-- ------------------------------------------------------------
-- Results
-- ------------------------------------------------------------
SELECT step,
    result,
    check_name,
    detail
FROM verification_results
ORDER BY step,
    check_name;

SELECT CASE
        WHEN count(*) FILTER (
            WHERE result = 'FAIL'
        ) = 0 THEN format('ALL %s CHECKS PASSED', count(*))
        ELSE format(
            '%s OF %s CHECKS FAILED',
            count(*) FILTER (
                WHERE result = 'FAIL'
            ),
            count(*)
        )
    END AS summary
FROM verification_results;

ROLLBACK;
