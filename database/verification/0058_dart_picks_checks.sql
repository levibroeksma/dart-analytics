-- ============================================================
-- Verification: 0058_dart_picks_checks.sql
--
-- Runs assertions against a live database for
-- migrations/0058_dart_picks.sql:
--
--   1. dart_picks carries fk_dart_picks_dart, uq_dart_picks_dart_pick,
--      chk_dart_pick_number and chk_dart_pick_target.
--   2. v_game_replay exposes picked_numbers.
--
-- Nothing is written. The transaction ends in ROLLBACK for
-- symmetry with the other checks.
--
-- Usage:
--   psql "$DATABASE_URL" -f database/verification/0058_dart_picks_checks.sql
--
-- Expected: every result row reads PASS. Run only after
-- `npm run db:migrate` has applied 0058.
-- ============================================================
BEGIN;

CREATE TEMP TABLE verification_results (
    step TEXT NOT NULL,
    check_name TEXT NOT NULL,
    result TEXT NOT NULL,
    detail TEXT
) ON COMMIT DROP;

-- ------------------------------------------------------------
-- Step 1: the picks table's constraints.
-- ------------------------------------------------------------
INSERT INTO verification_results
SELECT '1',
    'dart_picks carries its four constraints',
    CASE
        WHEN count(c.conname) = 4 THEN 'PASS'
        ELSE 'FAIL'
    END,
    format('%s of 4 constraint(s) found', count(c.conname))
FROM (
        VALUES ('fk_dart_picks_dart'),
            ('uq_dart_picks_dart_pick'),
            ('chk_dart_pick_number'),
            ('chk_dart_pick_target')
    ) AS k(conname)
    LEFT JOIN pg_constraint c ON c.conname = k.conname
    AND c.conrelid = 'dart_picks'::regclass;

-- ------------------------------------------------------------
-- Step 2: the replay view's new column.
-- ------------------------------------------------------------
INSERT INTO verification_results
SELECT '2',
    'v_game_replay exposes picked_numbers',
    CASE
        WHEN count(*) = 1 THEN 'PASS'
        ELSE 'FAIL'
    END,
    CASE
        WHEN count(*) = 1 THEN NULL
        ELSE 'picked_numbers missing'
    END
FROM information_schema.columns
WHERE table_name = 'v_game_replay'
    AND column_name = 'picked_numbers';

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
