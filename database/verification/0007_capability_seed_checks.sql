-- ============================================================
-- Verification: 0007_capability_seed_checks.sql
--
-- Runs task-2-brief.md's Steps 1, 3 and 4 as assertions against
-- a live database, since no PostgreSQL server exists in the
-- container that authored seeds/0007_ruleset_version_capabilities.sql
-- (D193 — SQL that cannot be applied locally ships with a
-- verification script the owner runs against the real Neon
-- database before merge):
--
--   1. seeds/0007 inserted a non-zero, exact row count
--   2. every declared (ruleset, capture, input) triple resolved
--      through the implementation_key joins — no typo silently
--      dropped a row
--   3. no exercise_sessions row is left undeclared — the exact
--      precondition migration 0020's composite FK requires
--   4. the table holds exactly the triples declared in
--      app/src/lib/game/rulesets/capabilities.ts, no more and
--      no fewer (parity — `capability-seed-parity.test.ts` proves
--      code and seed agree and pins the `expected_triples` count;
--      this proves seed and live data agree)
--
-- This script does not build its own fixture: unlike
-- 0018_visual_board_checks.sql it asserts against the
-- already-applied seed/session data rather than exercising a
-- constraint that needs synthetic rows. It still wraps in
-- BEGIN/ROLLBACK per the house style so it can never leave
-- anything behind, and so it composes safely with scripts that
-- do insert fixtures when run together via `npm run db:verify`.
--
-- Usage:
--   psql "$DATABASE_URL" -f database/verification/0007_capability_seed_checks.sql
--
-- Expected: every result row reads PASS. Run only after
-- `npm run db:seed` has applied seeds/0007.
-- ============================================================
BEGIN;

CREATE TEMP TABLE verification_results (
    step TEXT NOT NULL,
    check_name TEXT NOT NULL,
    result TEXT NOT NULL,
    detail TEXT
) ON COMMIT DROP;

-- The one count a new ruleset edits: how many triples 0007 declares.
CREATE TEMP TABLE expected_triples (n INTEGER NOT NULL) ON COMMIT DROP;
INSERT INTO expected_triples VALUES (123);

-- ------------------------------------------------------------
-- Step 1: the seed inserted a non-zero, exact row count.
--
-- A count of 0 means every JOIN in the seed missed and the
-- table is silently empty — the single easiest way for this
-- seed to fail quietly.
-- ------------------------------------------------------------
INSERT INTO verification_results
SELECT '1',
    'seed inserted exactly the declared rows',
    CASE
        WHEN count(*) = (SELECT n FROM expected_triples) THEN 'PASS'
        ELSE 'FAIL'
    END,
    format('expected %s, found %s', (SELECT n FROM expected_triples), count(*))
FROM ruleset_version_capabilities;

-- ------------------------------------------------------------
-- Step 2: every declared triple resolved through the
-- implementation_key joins.
--
-- Driven by a VALUES list (not the table), left-joined out to
-- ruleset_version_capabilities, so a row an implementation_key
-- typo dropped shows up as an explicit FAIL rather than simply
-- being absent from the results.
-- ------------------------------------------------------------
INSERT INTO verification_results
SELECT '2',
    format(
        '%s / %s / %s resolves to a seeded row',
        declared.ruleset_key,
        declared.capture_key,
        declared.input_key
    ),
    CASE
        WHEN c.ruleset_version_id IS NOT NULL THEN 'PASS'
        ELSE 'FAIL'
    END,
    CASE
        WHEN c.ruleset_version_id IS NOT NULL THEN NULL
        WHEN rv.id IS NULL THEN 'no ruleset_versions row for ' || declared.ruleset_key
        WHEN cm.id IS NULL THEN 'no capture_modes row for ' || declared.capture_key
        WHEN im.id IS NULL THEN 'no input_modes row for ' || declared.input_key
        ELSE 'lookups resolved but no matching ruleset_version_capabilities row'
    END
FROM (
        VALUES ('501_V1', 'RECREATIONAL', 'QUICK_SCORE'),
            ('501_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('501_V2', 'RECREATIONAL', 'QUICK_SCORE'),
            ('501_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('501_V3', 'RECREATIONAL', 'QUICK_SCORE'),
            ('501_V3', 'ANALYTICS', 'VISUAL_BOARD'),
            ('SCORE_TRAINING_V1', 'RECREATIONAL', 'QUICK_SCORE'),
            ('SCORE_TRAINING_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('TUOD_V1', 'RECREATIONAL', 'QUICK_SCORE'),
            ('TUOD_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('SINGLES_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('SINGLES_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('SINGLES_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('SINGLES_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('SINGLES_V3', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('SINGLES_V3', 'ANALYTICS', 'VISUAL_BOARD'),
            ('SINGLES_V4', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('SINGLES_V4', 'ANALYTICS', 'VISUAL_BOARD'),
            ('BOBS27_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('BOBS27_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('BOBS27_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('BOBS27_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('DOUBLES_TRAINING_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('DOUBLES_TRAINING_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('DOUBLES_TRAINING_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('DOUBLES_TRAINING_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('SHANGHAI_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('SHANGHAI_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('SHANGHAI_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('SHANGHAI_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('SHANGHAI_V3', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('SHANGHAI_V3', 'ANALYTICS', 'VISUAL_BOARD'),
            ('121_V1', 'RECREATIONAL', 'QUICK_SCORE'),
            ('121_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('121_V2', 'RECREATIONAL', 'QUICK_SCORE'),
            ('121_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('121_V3', 'RECREATIONAL', 'QUICK_SCORE'),
            ('121_V3', 'ANALYTICS', 'VISUAL_BOARD'),
            ('AROUND_THE_CLOCK_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('AROUND_THE_CLOCK_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('AROUND_THE_CLOCK_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('AROUND_THE_CLOCK_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('AROUND_THE_CLOCK_V3', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('AROUND_THE_CLOCK_V3', 'ANALYTICS', 'VISUAL_BOARD'),
            ('CRICKET_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('CRICKET_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('CRICKET_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('CRICKET_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('TACTICS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('TACTICS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('TACTICS_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('TACTICS_V2', 'ANALYTICS', 'VISUAL_BOARD'),
            ('BASEBALL_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('BASEBALL_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('KILLER_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('KILLER_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('FOLLOW_THE_LEADER_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('FOLLOW_THE_LEADER_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('MICKEY_MOUSE_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('MICKEY_MOUSE_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('PRISONER_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('FIVES_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('FIVES_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('ACE_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('ACE_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('BULL_500_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('BULL_500_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('GOTCHA_V1', 'RECREATIONAL', 'QUICK_SCORE'),
            ('GOTCHA_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('INDY_500_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('INDY_500_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('CASTLE_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('CASTLE_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('ENGLISH_CRICKET_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('ENGLISH_CRICKET_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('HARE_AND_HOUNDS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('HARE_AND_HOUNDS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('FOOTBALL_DARTS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('FOOTBALL_DARTS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('WARFARE_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('WARFARE_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('GOLD_HUNT_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('GOLD_HUNT_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('GOLF_DARTS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('GOLF_DARTS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('BOWLING_DARTS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('DOLF_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('DOLF_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('OVERS_V1', 'RECREATIONAL', 'QUICK_SCORE'),
            ('OVERS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('KNOCKOUT_V1', 'RECREATIONAL', 'QUICK_SCORE'),
            ('KNOCKOUT_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('HIGH_AND_LOW_V1', 'RECREATIONAL', 'QUICK_SCORE'),
            ('HIGH_AND_LOW_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('SHOOT_OUT_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('SHOOT_OUT_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('STEEPLECHASE_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('MULLIGAN_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('MULLIGAN_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('SCRAM_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('SCRAM_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('BINGO_DARTS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('BINGO_DARTS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('BLACKJACK_DARTS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('BLACKJACK_DARTS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('SHOVE_HAPENNY_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('SHOVE_HAPENNY_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('POKER_DARTS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('POKER_DARTS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('NOUGHTS_AND_CROSSES_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('TENNIS_DARTS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('TENNIS_DARTS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('ACES_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('ACES_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('BOWLS_DARTS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('BOWLS_DARTS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('LAWN_DARTS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('LAWN_DARTS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('SNOOKER_DARTS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('SNOOKER_DARTS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('BATTLESHIP_DARTS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('NEIGHBOURS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('NEIGHBOURS_V1', 'ANALYTICS', 'VISUAL_BOARD')
    ) AS declared(ruleset_key, capture_key, input_key)
    LEFT JOIN ruleset_versions rv ON rv.implementation_key = declared.ruleset_key
    LEFT JOIN capture_modes cm ON cm.implementation_key = declared.capture_key
    LEFT JOIN input_modes im ON im.implementation_key = declared.input_key
    LEFT JOIN ruleset_version_capabilities c ON c.ruleset_version_id = rv.id
    AND c.capture_mode_id = cm.id
    AND c.input_mode_id = im.id;

-- Guards against a future edit shortening the VALUES list above without
-- updating the counts this script asserts — the check-count would then
-- silently read as fewer triples checked, not FAIL.
INSERT INTO verification_results
SELECT '2',
    'all declared triples were actually checked',
    CASE
        WHEN count(*) = (SELECT n FROM expected_triples) THEN 'PASS'
        ELSE 'FAIL'
    END,
    format('%s of %s triple checks ran', count(*), (SELECT n FROM expected_triples))
FROM verification_results
WHERE step = '2';

-- ------------------------------------------------------------
-- Step 3: no live exercise_sessions row is left undeclared.
--
-- Population: rows with the whole triple set, the rows migration
-- 0020's MATCH SIMPLE FK constrains. Migration 0029 made the triple
-- nullable for non-GAME sessions; a NULL never matches a capability
-- row, so counting those would fail on a healthy database (#384).
--
-- This is the exact query from task-2-brief.md Step 4 and the
-- precondition migration 0020's composite FK depends on. The
-- inner SELECT reports the total sessions considered alongside
-- the undeclared count, so a PASS on an empty exercise_sessions
-- table is visibly a PASS-by-vacuity rather than a real check.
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
-- Step 4: parity with app/src/lib/game/rulesets/capabilities.ts
--
-- capabilities.ts's RULESET_CAPABILITIES (source of truth) is
-- transcribed literally in the VALUES list below — SQL cannot
-- import the TS module, so this is a manual mirror; a Vitest
-- parity test proves the seed file and capabilities.ts agree,
-- this proves the live table and capabilities.ts agree. Step 2
-- already proved every declared triple is present; this proves
-- the table holds nothing else (bidirectional parity).
-- ------------------------------------------------------------
INSERT INTO verification_results
SELECT '4',
    'table holds no capability row outside capabilities.ts',
    CASE
        WHEN count(*) = 0 THEN 'PASS'
        ELSE 'FAIL'
    END,
    format('%s unexpected row(s)', count(*))
FROM ruleset_version_capabilities c
    JOIN ruleset_versions rv ON rv.id = c.ruleset_version_id
    JOIN capture_modes cm ON cm.id = c.capture_mode_id
    JOIN input_modes im ON im.id = c.input_mode_id
WHERE NOT EXISTS (
        SELECT 1
        FROM (
                VALUES ('501_V1', 'RECREATIONAL', 'QUICK_SCORE'),
                    ('501_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('501_V2', 'RECREATIONAL', 'QUICK_SCORE'),
                    ('501_V2', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('501_V3', 'RECREATIONAL', 'QUICK_SCORE'),
                    ('501_V3', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('SCORE_TRAINING_V1', 'RECREATIONAL', 'QUICK_SCORE'),
                    ('SCORE_TRAINING_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('TUOD_V1', 'RECREATIONAL', 'QUICK_SCORE'),
                    ('TUOD_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('SINGLES_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('SINGLES_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('SINGLES_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('SINGLES_V2', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('SINGLES_V3', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('SINGLES_V3', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('SINGLES_V4', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('SINGLES_V4', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('BOBS27_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('BOBS27_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('BOBS27_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('BOBS27_V2', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('DOUBLES_TRAINING_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('DOUBLES_TRAINING_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('DOUBLES_TRAINING_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('DOUBLES_TRAINING_V2', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('SHANGHAI_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('SHANGHAI_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('SHANGHAI_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('SHANGHAI_V2', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('SHANGHAI_V3', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('SHANGHAI_V3', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('121_V1', 'RECREATIONAL', 'QUICK_SCORE'),
                    ('121_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('121_V2', 'RECREATIONAL', 'QUICK_SCORE'),
                    ('121_V2', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('121_V3', 'RECREATIONAL', 'QUICK_SCORE'),
                    ('121_V3', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('AROUND_THE_CLOCK_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('AROUND_THE_CLOCK_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('AROUND_THE_CLOCK_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('AROUND_THE_CLOCK_V2', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('AROUND_THE_CLOCK_V3', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('AROUND_THE_CLOCK_V3', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('CRICKET_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('CRICKET_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('CRICKET_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('CRICKET_V2', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('TACTICS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('TACTICS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('TACTICS_V2', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('TACTICS_V2', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('BASEBALL_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('BASEBALL_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('KILLER_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('KILLER_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('FOLLOW_THE_LEADER_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('FOLLOW_THE_LEADER_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('MICKEY_MOUSE_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('MICKEY_MOUSE_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('PRISONER_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('FIVES_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('FIVES_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('ACE_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('ACE_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('BULL_500_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('BULL_500_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('GOTCHA_V1', 'RECREATIONAL', 'QUICK_SCORE'),
                    ('GOTCHA_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('INDY_500_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('INDY_500_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('CASTLE_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('CASTLE_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('ENGLISH_CRICKET_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('ENGLISH_CRICKET_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('HARE_AND_HOUNDS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('HARE_AND_HOUNDS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('FOOTBALL_DARTS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('FOOTBALL_DARTS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('WARFARE_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('WARFARE_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('GOLD_HUNT_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('GOLD_HUNT_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('GOLF_DARTS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
                    ('GOLF_DARTS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
                    ('BOWLING_DARTS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('DOLF_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('DOLF_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('OVERS_V1', 'RECREATIONAL', 'QUICK_SCORE'),
            ('OVERS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('KNOCKOUT_V1', 'RECREATIONAL', 'QUICK_SCORE'),
            ('KNOCKOUT_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('HIGH_AND_LOW_V1', 'RECREATIONAL', 'QUICK_SCORE'),
            ('HIGH_AND_LOW_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('SHOOT_OUT_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('SHOOT_OUT_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('STEEPLECHASE_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('MULLIGAN_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('MULLIGAN_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('SCRAM_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('SCRAM_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('BINGO_DARTS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('BINGO_DARTS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('BLACKJACK_DARTS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('BLACKJACK_DARTS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('SHOVE_HAPENNY_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('SHOVE_HAPENNY_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('POKER_DARTS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('POKER_DARTS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('NOUGHTS_AND_CROSSES_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('TENNIS_DARTS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('TENNIS_DARTS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('ACES_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('ACES_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('BOWLS_DARTS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('BOWLS_DARTS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('LAWN_DARTS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('LAWN_DARTS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('SNOOKER_DARTS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('SNOOKER_DARTS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('BATTLESHIP_DARTS_V1', 'ANALYTICS', 'VISUAL_BOARD'),
            ('NEIGHBOURS_V1', 'RECREATIONAL', 'DETAILED_DARTS'),
            ('NEIGHBOURS_V1', 'ANALYTICS', 'VISUAL_BOARD')
            ) AS declared(ruleset_key, capture_key, input_key)
        WHERE declared.ruleset_key = rv.implementation_key
            AND declared.capture_key = cm.implementation_key
            AND declared.input_key = im.implementation_key
    );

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
