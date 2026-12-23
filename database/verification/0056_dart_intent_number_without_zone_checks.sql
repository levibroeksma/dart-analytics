-- ============================================================
-- Verification: 0056_dart_intent_number_without_zone_checks.sql
--
-- Runs assertions against a live database for
-- migrations/0056_dart_intent_number_without_zone.sql (D193):
--
--   1. chk_dart_target_consistency is gone from darts.
--   2. chk_intended_target still bounds intended_target_number.
--
-- Reads the catalog only; nothing is written. The transaction
-- ends in ROLLBACK for symmetry with the other checks.
--
-- Usage:
--   psql "$DATABASE_URL" -f database/verification/0056_dart_intent_number_without_zone_checks.sql
--
-- Expected: every result row reads PASS. Run only after
-- `npm run db:migrate` has applied migration 0056.
-- ============================================================
BEGIN;

CREATE TEMP TABLE verification_results (
    step TEXT NOT NULL,
    check_name TEXT NOT NULL,
    result TEXT NOT NULL,
    detail TEXT
) ON COMMIT DROP;

-- ------------------------------------------------------------
-- Step 1: the dropped check is absent.
-- ------------------------------------------------------------
INSERT INTO verification_results
SELECT '1',
    'chk_dart_target_consistency is dropped from darts',
    CASE
        WHEN count(*) = 0 THEN 'PASS'
        ELSE 'FAIL'
    END,
    CASE
        WHEN count(*) = 0 THEN NULL
        ELSE 'constraint still present'
    END
FROM pg_constraint
WHERE conrelid = 'darts'::regclass
    AND conname = 'chk_dart_target_consistency';

-- ------------------------------------------------------------
-- Step 2: the number's range check survives.
-- ------------------------------------------------------------
INSERT INTO verification_results
SELECT '2',
    'chk_intended_target still bounds intended_target_number',
    CASE
        WHEN count(*) = 1 THEN 'PASS'
        ELSE 'FAIL'
    END,
    CASE
        WHEN count(*) = 1 THEN NULL
        ELSE 'chk_intended_target missing'
    END
FROM pg_constraint
WHERE conrelid = 'darts'::regclass
    AND conname = 'chk_intended_target';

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
