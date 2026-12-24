-- ============================================================
-- Seed: 0007_ruleset_version_capabilities.sql
--
-- Declares which capture/input mode combination each ruleset
-- version supports. Mirrors app/src/lib/game/rulesets/
-- capabilities.ts; a parity test proves the two agree.
--
-- Closed to new rulesets: a new ruleset declares its rows in its
-- own seed, so two open pull requests never edit this list.
--
-- Migration 0020 adds the composite foreign key from
-- exercise_sessions to this table, so every combination any
-- existing session already uses MUST be present here before
-- that migration runs.
--
-- Correction over the original task-2 brief: SINGLES_V1,
-- BOBS27_V1 and DOUBLES_TRAINING_V1 are RECREATIONAL +
-- DETAILED_DARTS, not ANALYTICS + DETAILED_DARTS (BOBS27_V1
-- separately also declares ANALYTICS + VISUAL_BOARD) — their
-- validators (singles-training/bobs27/doubles-training
-- .validator.ts) declare RECREATIONAL, and
-- capabilities.ts's RULESET_CAPABILITIES agrees. See
-- database/verification/0007_capability_seed_checks.sql for
-- the parity assertion.
-- ============================================================
BEGIN;

INSERT INTO ruleset_version_capabilities (
        ruleset_version_id,
        capture_mode_id,
        input_mode_id,
        created_at
    )
SELECT rv.id,
    cm.id,
    im.id,
    now()
FROM (
        VALUES
            ('501_V1', 'RECREATIONAL', 'QUICK_SCORE'),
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
    JOIN ruleset_versions rv ON rv.implementation_key = declared.ruleset_key
    JOIN capture_modes cm ON cm.implementation_key = declared.capture_key
    JOIN input_modes im ON im.implementation_key = declared.input_key
ON CONFLICT DO NOTHING;

COMMIT;
