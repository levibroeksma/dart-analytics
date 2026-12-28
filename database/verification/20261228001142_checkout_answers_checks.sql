-- ============================================================
-- Verification: 20261228001142_checkout_answers_checks.sql
--
-- Purpose:
-- Asserts migration 20261228000202 (checkout_answers):
--
--   1. a target outside 41-170, an empty or too long answer and an
--      answering time outside 0-600000 are rejected
--   2. a second answer of one player for the same moment is
--      rejected, another player's is not
--   3. v_checkout_answers serves the stored answers
--   4. deleting a player deletes their answers
--
-- The fixture needs no lookup row, so nothing is resolved by
-- implementation_key.
--
-- Usage:
--   psql "$DATABASE_URL" -f database/verification/20261228001142_checkout_answers_checks.sql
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

INSERT INTO players (id, auth_user_id, display_name, created_at, updated_at)
VALUES
    ('0199f000-0000-7000-8000-0000000000c1', 'verify-checkout-answers-1', 'Verify Player 1', now(), now()),
    ('0199f000-0000-7000-8000-0000000000c2', 'verify-checkout-answers-2', 'Verify Player 2', now(), now());

INSERT INTO checkout_answers (id, player_id, target_number, answer, response_ms, answered_at, created_at)
VALUES
    ('0199f500-0000-7000-8000-0000000000c1', '0199f000-0000-7000-8000-0000000000c1', 41, 'Not possible', 0, '2026-12-28T10:00:00Z', now()),
    ('0199f500-0000-7000-8000-0000000000c2', '0199f000-0000-7000-8000-0000000000c2', 170, 'T20 T20 BULL', 600000, '2026-12-28T10:00:00Z', now());

-- 1. each CHECK rejects the value just outside its bounds
DO $$
DECLARE
    bad RECORD;
BEGIN
    FOR bad IN
        SELECT * FROM (VALUES
            ('target 40', 40, 'T20', 0),
            ('target 171', 171, 'T20', 0),
            ('an empty answer', 41, '', 0),
            ('an answer of 21 characters', 41, repeat('a', 21), 0),
            ('a negative time', 41, 'T20', -1),
            ('a time of 600001', 41, 'T20', 600001)
        ) AS v(label, target, answer, ms)
    LOOP
        BEGIN
            INSERT INTO checkout_answers (id, player_id, target_number, answer, response_ms, answered_at, created_at)
            VALUES (gen_random_uuid(), '0199f000-0000-7000-8000-0000000000c1', bad.target, bad.answer, bad.ms, now(), now());
            INSERT INTO verification_results VALUES ('1', bad.label || ' is rejected', 'FAIL', 'insert succeeded');
        EXCEPTION WHEN check_violation THEN
            INSERT INTO verification_results VALUES ('1', bad.label || ' is rejected', 'PASS', NULL);
        END;
    END LOOP;
END $$;

-- 2. one answer per player per moment
DO $$
BEGIN
    BEGIN
        INSERT INTO checkout_answers (id, player_id, target_number, answer, response_ms, answered_at, created_at)
        VALUES (gen_random_uuid(), '0199f000-0000-7000-8000-0000000000c1', 42, 'D16', 900, '2026-12-28T10:00:00Z', now());
        INSERT INTO verification_results VALUES ('2', 'a resent answer is rejected', 'FAIL', 'insert succeeded');
    EXCEPTION WHEN unique_violation THEN
        INSERT INTO verification_results VALUES ('2', 'a resent answer is rejected', 'PASS', NULL);
    END;
END $$;

-- 3. the view serves both players' answers
INSERT INTO verification_results
SELECT '3', 'v_checkout_answers serves the stored answers',
    CASE WHEN array_agg(target_number ORDER BY target_number) = ARRAY[41, 170]::smallint[] THEN 'PASS' ELSE 'FAIL' END,
    format('targets = %s', array_agg(target_number ORDER BY target_number))
FROM v_checkout_answers
WHERE player_id IN ('0199f000-0000-7000-8000-0000000000c1', '0199f000-0000-7000-8000-0000000000c2');

-- 4. answers go with their player
DELETE FROM players WHERE id = '0199f000-0000-7000-8000-0000000000c1';
INSERT INTO verification_results
SELECT '4', 'deleting a player deletes their answers',
    CASE WHEN count(*) = 0 THEN 'PASS' ELSE 'FAIL' END,
    format('left = %s', count(*))
FROM checkout_answers
WHERE player_id = '0199f000-0000-7000-8000-0000000000c1';

SELECT step, result, check_name, detail FROM verification_results ORDER BY step::int, check_name;

SELECT CASE
        WHEN count(*) FILTER (WHERE result = 'FAIL') = 0 THEN format('ALL %s CHECKS PASSED', count(*))
        ELSE format('%s OF %s CHECKS FAILED', count(*) FILTER (WHERE result = 'FAIL'), count(*))
    END AS summary
FROM verification_results;

ROLLBACK;
