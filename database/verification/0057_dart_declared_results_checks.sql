-- ============================================================
-- Verification: 0057_dart_declared_results_checks.sql
--
-- Runs assertions against a live database for
-- migrations/0057_dart_declared_results.sql and
-- seeds/0090_dart_declarations.sql:
--
--   1. dart_declarations holds the 11 seeded keys (MISS, and HIT_
--      and SUNK_ for each of the five ships).
--   2. darts carries fk_darts_declared_result.
--   3. v_game_replay exposes declared_result_key.
--
-- Nothing is written. The transaction ends in ROLLBACK for
-- symmetry with the other checks.
--
-- Usage:
--   psql "$DATABASE_URL" -f database/verification/0057_dart_declared_results_checks.sql
--
-- Expected: every result row reads PASS. Run only after
-- `npm run db:migrate` and `npm run db:seed` have applied 0057
-- and seeds/0090.
-- ============================================================
BEGIN;

CREATE TEMP TABLE verification_results (
    step TEXT NOT NULL,
    check_name TEXT NOT NULL,
    result TEXT NOT NULL,
    detail TEXT
) ON COMMIT DROP;

-- ------------------------------------------------------------
-- Step 1: the seeded declarations, by implementation_key.
-- ------------------------------------------------------------
INSERT INTO verification_results
SELECT '1',
    'dart_declarations holds the 11 seeded keys',
    CASE
        WHEN count(dd.id) = 11 THEN 'PASS'
        ELSE 'FAIL'
    END,
    format('%s of 11 key(s) resolved', count(dd.id))
FROM (
        VALUES ('MISS'),
            ('HIT_AIRCRAFT_CARRIER'),
            ('SUNK_AIRCRAFT_CARRIER'),
            ('HIT_FRIGATE'),
            ('SUNK_FRIGATE'),
            ('HIT_CRUISER'),
            ('SUNK_CRUISER'),
            ('HIT_DESTROYER'),
            ('SUNK_DESTROYER'),
            ('HIT_SUBMARINE'),
            ('SUNK_SUBMARINE')
    ) AS k(implementation_key)
    LEFT JOIN dart_declarations dd ON dd.implementation_key = k.implementation_key;

-- ------------------------------------------------------------
-- Step 2: the foreign key on darts.
-- ------------------------------------------------------------
INSERT INTO verification_results
SELECT '2',
    'darts carries fk_darts_declared_result',
    CASE
        WHEN count(*) = 1 THEN 'PASS'
        ELSE 'FAIL'
    END,
    CASE
        WHEN count(*) = 1 THEN NULL
        ELSE 'fk_darts_declared_result missing'
    END
FROM pg_constraint
WHERE conrelid = 'darts'::regclass
    AND conname = 'fk_darts_declared_result';

-- ------------------------------------------------------------
-- Step 3: the replay view's new column.
-- ------------------------------------------------------------
INSERT INTO verification_results
SELECT '3',
    'v_game_replay exposes declared_result_key',
    CASE
        WHEN count(*) = 1 THEN 'PASS'
        ELSE 'FAIL'
    END,
    CASE
        WHEN count(*) = 1 THEN NULL
        ELSE 'declared_result_key missing'
    END
FROM information_schema.columns
WHERE table_name = 'v_game_replay'
    AND column_name = 'declared_result_key';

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
