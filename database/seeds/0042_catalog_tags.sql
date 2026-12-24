-- GENERATED — do not edit. Run `npm run tags:generate` (app/).
-- Source: docs/game-rules/TAGS.md and the `## Tags` tables of the playable
-- rules files. Drift is gated by `npm run tags:generate -- --check`.
-- Idempotent: lookups upsert by id; link tables are cleared and refilled.
BEGIN;

INSERT INTO tag_axes (id, implementation_key, name, created_at, updated_at) VALUES
  (1, 'SKILL', 'Skill', now(), now()),
  (2, 'SESSION_ROLE', 'Session role', now(), now()),
  (3, 'FORMAT', 'Format', now(), now()),
  (4, 'DIFFICULTY', 'Difficulty', now(), now()),
  (5, 'MECHANIC', 'Mechanic', now(), now()),
  (6, 'PRESSURE', 'Pressure', now(), now()),
  (7, 'FAMILY', 'Family', now(), now())
ON CONFLICT (id) DO UPDATE SET implementation_key = EXCLUDED.implementation_key, name = EXCLUDED.name, updated_at = now();

INSERT INTO tag_contexts (id, implementation_key, name, created_at, updated_at) VALUES
  (1, 'STANDALONE', 'Standalone', now(), now()),
  (2, 'ROUTINE_STEP', 'Routine step', now(), now())
ON CONFLICT (id) DO UPDATE SET implementation_key = EXCLUDED.implementation_key, name = EXCLUDED.name, updated_at = now();

INSERT INTO tags (id, tag_axis_id, implementation_key, name, sort_order, created_at, updated_at) VALUES
  (1, 1, 'SCORING', 'Scoring', 1, now(), now()),
  (2, 1, 'SWITCHING', 'Switching', 2, now(), now()),
  (3, 1, 'DOUBLES', 'Doubles', 3, now(), now()),
  (4, 1, 'CHECKOUT', 'Checkout', 4, now(), now()),
  (5, 1, 'BULL', 'Bull', 5, now(), now()),
  (6, 1, 'ACCURACY', 'Accuracy', 6, now(), now()),
  (7, 1, 'CONTROL', 'Control', 7, now(), now()),
  (8, 2, 'WARM_UP', 'Warm-up', 1, now(), now()),
  (9, 2, 'CORE', 'Core', 2, now(), now()),
  (10, 2, 'FINISHER', 'Finisher', 3, now(), now()),
  (11, 2, 'BENCHMARK', 'Benchmark', 4, now(), now()),
  (12, 2, 'RECREATIONAL', 'Recreational', 5, now(), now()),
  (13, 3, 'SOLO', 'Solo', 1, now(), now()),
  (14, 3, 'ONE_V_ONE', '1v1', 2, now(), now()),
  (15, 3, 'MULTIPLAYER', 'Multiplayer', 3, now(), now()),
  (16, 3, 'TEAMS', 'Teams', 4, now(), now()),
  (17, 4, 'BEGINNER', 'Beginner', 1, now(), now()),
  (18, 4, 'INTERMEDIATE', 'Intermediate', 2, now(), now()),
  (19, 4, 'ADVANCED', 'Advanced', 3, now(), now()),
  (20, 4, 'EXPERT', 'Expert', 4, now(), now()),
  (21, 5, 'COUNTDOWN', 'Countdown', 1, now(), now()),
  (22, 5, 'TERRITORIAL', 'Territorial', 2, now(), now()),
  (23, 5, 'SEQUENTIAL', 'Sequential', 3, now(), now()),
  (24, 5, 'ACCUMULATION', 'Accumulation', 4, now(), now()),
  (25, 5, 'ELIMINATION', 'Elimination', 5, now(), now()),
  (26, 5, 'CHASE', 'Chase', 6, now(), now()),
  (27, 5, 'SIMULATION', 'Simulation', 7, now(), now()),
  (28, 5, 'ADJACENCY', 'Adjacency', 8, now(), now()),
  (29, 5, 'LADDER', 'Ladder', 9, now(), now()),
  (30, 5, 'THRESHOLD', 'Threshold', 10, now(), now()),
  (31, 5, 'FIXED_COUNT', 'Fixed count', 11, now(), now()),
  (32, 6, 'NONE', 'None', 1, now(), now()),
  (33, 6, 'PENALTY', 'Penalty', 2, now(), now()),
  (34, 6, 'SETBACK', 'Setback', 3, now(), now()),
  (35, 6, 'RESET', 'Reset', 4, now(), now()),
  (36, 6, 'LIVES', 'Lives', 5, now(), now()),
  (37, 7, 'STANDARD', 'Standard', 1, now(), now()),
  (38, 7, 'PUB', 'Pub', 2, now(), now()),
  (39, 7, 'REGIONAL', 'Regional', 3, now(), now()),
  (40, 7, 'NOVELTY', 'Novelty', 4, now(), now())
ON CONFLICT (id) DO UPDATE SET tag_axis_id = EXCLUDED.tag_axis_id, implementation_key = EXCLUDED.implementation_key, name = EXCLUDED.name, sort_order = EXCLUDED.sort_order, updated_at = now();

DELETE FROM game_type_tags;
DELETE FROM exercise_type_tags;
DELETE FROM ruleset_version_tags;

-- game 501
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = '501'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = '501'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 3, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = '501'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 4, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = '501'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = '501'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 11, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = '501'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = '501'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = '501'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = '501'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = '501'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 21, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = '501'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = '501'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 37, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = '501'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = '501'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 3, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = '501'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 4, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = '501'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = '501'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 11, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = '501'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = '501'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = '501'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = '501'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = '501'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 21, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = '501'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game ACE
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'ACE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 38, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'ACE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game ACES
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'ACES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 3, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 40, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'ACES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 3, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ACES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game AROUND_THE_CLOCK
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'AROUND_THE_CLOCK'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'AROUND_THE_CLOCK'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 8, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'AROUND_THE_CLOCK'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'AROUND_THE_CLOCK'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'AROUND_THE_CLOCK'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'AROUND_THE_CLOCK'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 17, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'AROUND_THE_CLOCK'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 23, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'AROUND_THE_CLOCK'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'AROUND_THE_CLOCK'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 37, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'AROUND_THE_CLOCK'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'AROUND_THE_CLOCK'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 8, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'AROUND_THE_CLOCK'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'AROUND_THE_CLOCK'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'AROUND_THE_CLOCK'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 23, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'AROUND_THE_CLOCK'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 34, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game BASEBALL
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 8, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 17, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 23, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 31, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 40, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 8, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 17, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 23, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 31, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BASEBALL'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game BATTLESHIP_DARTS
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'BATTLESHIP_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BATTLESHIP_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BATTLESHIP_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BATTLESHIP_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BATTLESHIP_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BATTLESHIP_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BATTLESHIP_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BATTLESHIP_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 40, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'BATTLESHIP_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BATTLESHIP_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BATTLESHIP_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BATTLESHIP_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BATTLESHIP_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BATTLESHIP_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BATTLESHIP_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game BINGO_DARTS
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'BINGO_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BINGO_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BINGO_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BINGO_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BINGO_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BINGO_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 17, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BINGO_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 22, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BINGO_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BINGO_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BINGO_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 40, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'BINGO_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BINGO_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BINGO_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BINGO_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BINGO_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BINGO_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 17, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BINGO_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 22, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BINGO_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BINGO_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game BLACKJACK_DARTS
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'BLACKJACK_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 7, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BLACKJACK_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BLACKJACK_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BLACKJACK_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BLACKJACK_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BLACKJACK_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BLACKJACK_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BLACKJACK_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BLACKJACK_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 40, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'BLACKJACK_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 7, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BLACKJACK_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BLACKJACK_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BLACKJACK_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BLACKJACK_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BLACKJACK_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BLACKJACK_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BLACKJACK_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game BOBS27
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'BOBS27'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 3, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOBS27'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOBS27'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 11, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOBS27'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOBS27'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOBS27'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOBS27'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 23, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOBS27'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 31, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOBS27'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 33, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOBS27'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 37, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'BOBS27'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 3, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOBS27'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOBS27'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 11, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOBS27'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOBS27'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOBS27'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOBS27'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 23, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOBS27'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 31, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOBS27'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 33, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game BOWLING_DARTS
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLING_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLING_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLING_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLING_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLING_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLING_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLING_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLING_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLING_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 40, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLING_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLING_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLING_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLING_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLING_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLING_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLING_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLING_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game BOWLS_DARTS
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 17, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 40, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 17, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BOWLS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game BULL_500
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'BULL_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 1, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BULL_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 5, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BULL_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BULL_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BULL_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BULL_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BULL_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BULL_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BULL_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BULL_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 38, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'BULL_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 1, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BULL_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 5, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BULL_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BULL_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BULL_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BULL_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BULL_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BULL_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'BULL_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game CASTLE
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'CASTLE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CASTLE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CASTLE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CASTLE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CASTLE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CASTLE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 17, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CASTLE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CASTLE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CASTLE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 38, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'CASTLE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CASTLE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CASTLE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CASTLE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CASTLE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CASTLE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 17, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CASTLE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CASTLE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game CRICKET
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 5, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 22, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 37, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 5, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 22, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game DOLF
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'DOLF'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOLF'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOLF'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOLF'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOLF'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOLF'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 23, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOLF'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOLF'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 33, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOLF'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 40, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'DOLF'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOLF'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOLF'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOLF'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOLF'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOLF'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 23, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOLF'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOLF'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 33, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game DOUBLES_TRAINING
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'DOUBLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 3, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOUBLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOUBLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 11, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOUBLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOUBLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOUBLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOUBLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 23, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOUBLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 31, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOUBLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOUBLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 37, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'DOUBLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 3, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOUBLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOUBLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 11, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOUBLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOUBLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOUBLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOUBLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 23, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOUBLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 31, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'DOUBLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game ENGLISH_CRICKET
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'ENGLISH_CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ENGLISH_CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 5, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ENGLISH_CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ENGLISH_CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ENGLISH_CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ENGLISH_CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ENGLISH_CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ENGLISH_CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ENGLISH_CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 30, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ENGLISH_CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ENGLISH_CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 38, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'ENGLISH_CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ENGLISH_CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 5, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ENGLISH_CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ENGLISH_CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ENGLISH_CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ENGLISH_CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ENGLISH_CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ENGLISH_CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ENGLISH_CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 30, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ENGLISH_CRICKET'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game FIVES
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'FIVES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 7, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FIVES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FIVES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FIVES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FIVES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FIVES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FIVES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FIVES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 38, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'FIVES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 7, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FIVES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FIVES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FIVES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FIVES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FIVES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FIVES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game FOLLOW_THE_LEADER
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'FOLLOW_THE_LEADER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOLLOW_THE_LEADER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOLLOW_THE_LEADER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOLLOW_THE_LEADER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOLLOW_THE_LEADER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOLLOW_THE_LEADER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOLLOW_THE_LEADER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 25, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOLLOW_THE_LEADER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 33, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOLLOW_THE_LEADER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 38, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'FOLLOW_THE_LEADER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOLLOW_THE_LEADER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOLLOW_THE_LEADER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOLLOW_THE_LEADER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOLLOW_THE_LEADER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOLLOW_THE_LEADER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOLLOW_THE_LEADER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 25, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOLLOW_THE_LEADER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 33, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game FOOTBALL_DARTS
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'FOOTBALL_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 3, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOOTBALL_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 5, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOOTBALL_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOOTBALL_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOOTBALL_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOOTBALL_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOOTBALL_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOOTBALL_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOOTBALL_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOOTBALL_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOOTBALL_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 40, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'FOOTBALL_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 3, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOOTBALL_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 5, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOOTBALL_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOOTBALL_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOOTBALL_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOOTBALL_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOOTBALL_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOOTBALL_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOOTBALL_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'FOOTBALL_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game GOLD_HUNT
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLD_HUNT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 1, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLD_HUNT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 7, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLD_HUNT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLD_HUNT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLD_HUNT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLD_HUNT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLD_HUNT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLD_HUNT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLD_HUNT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLD_HUNT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 38, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLD_HUNT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 1, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLD_HUNT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 7, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLD_HUNT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLD_HUNT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLD_HUNT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLD_HUNT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLD_HUNT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLD_HUNT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLD_HUNT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game GOLF_DARTS
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLF_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 3, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLF_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLF_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLF_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLF_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLF_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLF_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLF_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 23, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLF_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLF_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 33, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLF_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 40, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLF_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 3, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLF_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLF_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLF_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLF_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLF_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLF_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLF_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 23, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLF_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOLF_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 33, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game GOTCHA
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'GOTCHA'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 1, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOTCHA'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 7, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOTCHA'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOTCHA'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOTCHA'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOTCHA'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOTCHA'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOTCHA'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOTCHA'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 38, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'GOTCHA'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 1, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOTCHA'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 7, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOTCHA'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOTCHA'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOTCHA'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOTCHA'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOTCHA'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'GOTCHA'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game HARE_AND_HOUNDS
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'HARE_AND_HOUNDS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 2, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HARE_AND_HOUNDS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HARE_AND_HOUNDS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HARE_AND_HOUNDS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HARE_AND_HOUNDS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HARE_AND_HOUNDS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HARE_AND_HOUNDS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 23, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HARE_AND_HOUNDS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 26, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HARE_AND_HOUNDS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 28, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HARE_AND_HOUNDS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HARE_AND_HOUNDS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 38, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'HARE_AND_HOUNDS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 2, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HARE_AND_HOUNDS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HARE_AND_HOUNDS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HARE_AND_HOUNDS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HARE_AND_HOUNDS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HARE_AND_HOUNDS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HARE_AND_HOUNDS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 23, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HARE_AND_HOUNDS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 26, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HARE_AND_HOUNDS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 28, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HARE_AND_HOUNDS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game HIGH_AND_LOW
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'HIGH_AND_LOW'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HIGH_AND_LOW'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HIGH_AND_LOW'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HIGH_AND_LOW'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HIGH_AND_LOW'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HIGH_AND_LOW'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 25, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HIGH_AND_LOW'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 33, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HIGH_AND_LOW'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 38, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'HIGH_AND_LOW'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HIGH_AND_LOW'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HIGH_AND_LOW'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HIGH_AND_LOW'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HIGH_AND_LOW'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HIGH_AND_LOW'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 25, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'HIGH_AND_LOW'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 33, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game INDY_500
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'INDY_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'INDY_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 5, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'INDY_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'INDY_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'INDY_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'INDY_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'INDY_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'INDY_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'INDY_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'INDY_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'INDY_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 40, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'INDY_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'INDY_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 5, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'INDY_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'INDY_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'INDY_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'INDY_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'INDY_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'INDY_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'INDY_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'INDY_500'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game KILLER
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'KILLER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 3, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KILLER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KILLER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KILLER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KILLER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KILLER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KILLER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 25, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KILLER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KILLER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 38, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'KILLER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 3, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KILLER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KILLER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KILLER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KILLER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KILLER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KILLER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 25, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KILLER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game KNOCKOUT
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'KNOCKOUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KNOCKOUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KNOCKOUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KNOCKOUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KNOCKOUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 25, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KNOCKOUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 33, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KNOCKOUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 38, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'KNOCKOUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KNOCKOUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KNOCKOUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KNOCKOUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KNOCKOUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 25, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'KNOCKOUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 33, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game LAWN_DARTS
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'LAWN_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 5, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'LAWN_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'LAWN_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'LAWN_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'LAWN_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'LAWN_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'LAWN_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'LAWN_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'LAWN_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 40, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'LAWN_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 5, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'LAWN_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'LAWN_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'LAWN_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'LAWN_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'LAWN_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'LAWN_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'LAWN_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game MICKEY_MOUSE
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'MICKEY_MOUSE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MICKEY_MOUSE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 3, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MICKEY_MOUSE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 5, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MICKEY_MOUSE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MICKEY_MOUSE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MICKEY_MOUSE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MICKEY_MOUSE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MICKEY_MOUSE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MICKEY_MOUSE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MICKEY_MOUSE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 22, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MICKEY_MOUSE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MICKEY_MOUSE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 38, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'MICKEY_MOUSE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MICKEY_MOUSE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 3, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MICKEY_MOUSE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 5, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MICKEY_MOUSE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MICKEY_MOUSE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MICKEY_MOUSE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MICKEY_MOUSE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MICKEY_MOUSE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MICKEY_MOUSE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MICKEY_MOUSE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 22, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MICKEY_MOUSE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game MULLIGAN
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'MULLIGAN'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MULLIGAN'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 5, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MULLIGAN'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MULLIGAN'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MULLIGAN'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MULLIGAN'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MULLIGAN'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MULLIGAN'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 22, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MULLIGAN'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 29, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MULLIGAN'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MULLIGAN'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 38, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'MULLIGAN'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MULLIGAN'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 5, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MULLIGAN'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MULLIGAN'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MULLIGAN'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MULLIGAN'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MULLIGAN'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MULLIGAN'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 22, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MULLIGAN'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 29, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'MULLIGAN'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game NEIGHBOURS
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'NEIGHBOURS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NEIGHBOURS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 8, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NEIGHBOURS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NEIGHBOURS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NEIGHBOURS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NEIGHBOURS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NEIGHBOURS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NEIGHBOURS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 17, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NEIGHBOURS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 28, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NEIGHBOURS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NEIGHBOURS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 38, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'NEIGHBOURS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NEIGHBOURS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 8, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NEIGHBOURS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NEIGHBOURS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NEIGHBOURS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NEIGHBOURS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NEIGHBOURS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NEIGHBOURS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 17, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NEIGHBOURS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 28, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NEIGHBOURS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game NOUGHTS_AND_CROSSES
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'NOUGHTS_AND_CROSSES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NOUGHTS_AND_CROSSES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NOUGHTS_AND_CROSSES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NOUGHTS_AND_CROSSES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NOUGHTS_AND_CROSSES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NOUGHTS_AND_CROSSES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 22, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NOUGHTS_AND_CROSSES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NOUGHTS_AND_CROSSES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NOUGHTS_AND_CROSSES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 40, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'NOUGHTS_AND_CROSSES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NOUGHTS_AND_CROSSES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NOUGHTS_AND_CROSSES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NOUGHTS_AND_CROSSES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NOUGHTS_AND_CROSSES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NOUGHTS_AND_CROSSES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 22, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NOUGHTS_AND_CROSSES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'NOUGHTS_AND_CROSSES'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game ONE_TWENTY_ONE
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'ONE_TWENTY_ONE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 3, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ONE_TWENTY_ONE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 4, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ONE_TWENTY_ONE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ONE_TWENTY_ONE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 10, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ONE_TWENTY_ONE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ONE_TWENTY_ONE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ONE_TWENTY_ONE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ONE_TWENTY_ONE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 21, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ONE_TWENTY_ONE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 29, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ONE_TWENTY_ONE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ONE_TWENTY_ONE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 37, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'ONE_TWENTY_ONE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 3, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ONE_TWENTY_ONE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 4, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ONE_TWENTY_ONE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ONE_TWENTY_ONE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 10, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ONE_TWENTY_ONE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ONE_TWENTY_ONE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ONE_TWENTY_ONE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 21, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ONE_TWENTY_ONE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 29, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'ONE_TWENTY_ONE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game OVERS
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'OVERS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'OVERS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'OVERS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'OVERS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'OVERS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'OVERS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 25, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'OVERS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 33, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'OVERS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 38, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'OVERS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'OVERS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'OVERS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'OVERS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'OVERS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'OVERS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 25, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'OVERS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 33, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game POKER_DARTS
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'POKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'POKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'POKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'POKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'POKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'POKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'POKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'POKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'POKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 40, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'POKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'POKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'POKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'POKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'POKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'POKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'POKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'POKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game PRISONER
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'PRISONER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'PRISONER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'PRISONER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'PRISONER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'PRISONER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'PRISONER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'PRISONER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 23, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'PRISONER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 25, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'PRISONER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 33, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'PRISONER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 38, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'PRISONER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'PRISONER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'PRISONER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'PRISONER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'PRISONER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'PRISONER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'PRISONER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 23, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'PRISONER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 25, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'PRISONER'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 33, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game SCORE_TRAINING
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'SCORE_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCORE_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCORE_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 11, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCORE_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCORE_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCORE_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 17, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCORE_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCORE_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCORE_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 37, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'SCORE_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCORE_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCORE_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCORE_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 17, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCORE_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCORE_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game SCRAM
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'SCRAM'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCRAM'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCRAM'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCRAM'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCRAM'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCRAM'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCRAM'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCRAM'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 22, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCRAM'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCRAM'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 38, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'SCRAM'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCRAM'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCRAM'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCRAM'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCRAM'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCRAM'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCRAM'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCRAM'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 22, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SCRAM'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game SHANGHAI
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 1, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 23, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 31, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 38, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 1, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 23, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 31, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHANGHAI'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game SHOOT_OUT
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOOT_OUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOOT_OUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOOT_OUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOOT_OUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOOT_OUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOOT_OUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOOT_OUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 17, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOOT_OUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 22, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOOT_OUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOOT_OUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOOT_OUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 38, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOOT_OUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOOT_OUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOOT_OUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOOT_OUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOOT_OUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOOT_OUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOOT_OUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 17, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOOT_OUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 22, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOOT_OUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOOT_OUT'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game SHOVE_HAPENNY
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOVE_HAPENNY'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOVE_HAPENNY'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOVE_HAPENNY'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOVE_HAPENNY'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOVE_HAPENNY'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOVE_HAPENNY'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOVE_HAPENNY'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 22, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOVE_HAPENNY'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOVE_HAPENNY'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOVE_HAPENNY'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 40, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOVE_HAPENNY'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOVE_HAPENNY'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOVE_HAPENNY'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOVE_HAPENNY'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOVE_HAPENNY'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOVE_HAPENNY'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOVE_HAPENNY'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 22, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOVE_HAPENNY'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SHOVE_HAPENNY'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game SINGLES_TRAINING
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 8, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 17, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 23, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 31, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 37, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 8, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 17, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 23, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 24, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 31, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SINGLES_TRAINING'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game SNOOKER_DARTS
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'SNOOKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 2, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SNOOKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SNOOKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SNOOKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SNOOKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SNOOKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SNOOKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 33, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SNOOKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 40, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'SNOOKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 2, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SNOOKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SNOOKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SNOOKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SNOOKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SNOOKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'SNOOKER_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 33, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game STEEPLECHASE
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'STEEPLECHASE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'STEEPLECHASE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'STEEPLECHASE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'STEEPLECHASE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'STEEPLECHASE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'STEEPLECHASE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 23, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'STEEPLECHASE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 25, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'STEEPLECHASE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'STEEPLECHASE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 33, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'STEEPLECHASE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 40, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'STEEPLECHASE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'STEEPLECHASE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'STEEPLECHASE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'STEEPLECHASE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'STEEPLECHASE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'STEEPLECHASE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 23, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'STEEPLECHASE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 25, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'STEEPLECHASE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'STEEPLECHASE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 33, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game TACTICS
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'TACTICS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TACTICS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 3, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TACTICS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 5, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TACTICS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TACTICS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TACTICS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TACTICS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TACTICS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TACTICS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 22, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TACTICS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TACTICS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 37, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'TACTICS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TACTICS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 3, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TACTICS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 5, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TACTICS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TACTICS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TACTICS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TACTICS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TACTICS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TACTICS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 22, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TACTICS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game TENNIS_DARTS
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'TENNIS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TENNIS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 3, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TENNIS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TENNIS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TENNIS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TENNIS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TENNIS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TENNIS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 32, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TENNIS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 40, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'TENNIS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 1, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TENNIS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 3, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TENNIS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TENNIS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TENNIS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TENNIS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TENNIS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 27, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TENNIS_DARTS'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 32, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game TUOD
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'TUOD'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 3, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TUOD'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 4, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TUOD'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TUOD'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 10, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TUOD'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TUOD'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TUOD'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TUOD'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 21, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TUOD'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 29, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TUOD'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 34, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TUOD'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 37, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'TUOD'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 3, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TUOD'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 4, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TUOD'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 9, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TUOD'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 10, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TUOD'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 13, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TUOD'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 19, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TUOD'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 21, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TUOD'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 29, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'TUOD'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 34, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
-- game WARFARE
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'WARFARE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'WARFARE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'WARFARE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'WARFARE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'WARFARE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'WARFARE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'WARFARE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 22, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'WARFARE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 33, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'WARFARE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'), 40, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;
INSERT INTO game_type_tags (game_type_id, tag_context_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM game_types WHERE implementation_key = 'WARFARE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 6, TRUE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'WARFARE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 12, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'WARFARE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 14, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'WARFARE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 15, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'WARFARE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 16, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'WARFARE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 18, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'WARFARE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 22, FALSE, now()),
  ((SELECT id FROM game_types WHERE implementation_key = 'WARFARE'), (SELECT id FROM tag_contexts WHERE implementation_key = 'ROUTINE_STEP'), 33, FALSE, now())
) AS v (game_type_id, tag_context_id, tag_id, is_primary, created_at)
WHERE v.game_type_id IS NOT NULL;

-- exercise BULLSEYE_CHECKOUT
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'BULLSEYE_CHECKOUT'), 4, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'BULLSEYE_CHECKOUT'), 5, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'BULLSEYE_CHECKOUT'), 7, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'BULLSEYE_CHECKOUT'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'BULLSEYE_CHECKOUT'), 10, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'BULLSEYE_CHECKOUT'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'BULLSEYE_CHECKOUT'), 19, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'BULLSEYE_CHECKOUT'), 21, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'BULLSEYE_CHECKOUT'), 32, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise BULL_RUN
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'BULL_RUN'), 5, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'BULL_RUN'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'BULL_RUN'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'BULL_RUN'), 14, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'BULL_RUN'), 19, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'BULL_RUN'), 24, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'BULL_RUN'), 35, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise BULL_UP
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'BULL_UP'), 5, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'BULL_UP'), 8, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'BULL_UP'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'BULL_UP'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'BULL_UP'), 17, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'BULL_UP'), 24, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'BULL_UP'), 32, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise CHECKOUT_PYRAMID
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_PYRAMID'), 3, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_PYRAMID'), 4, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_PYRAMID'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_PYRAMID'), 10, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_PYRAMID'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_PYRAMID'), 19, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_PYRAMID'), 21, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_PYRAMID'), 29, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_PYRAMID'), 32, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise CHECKOUT_SEQUENCE
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_SEQUENCE'), 3, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_SEQUENCE'), 4, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_SEQUENCE'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_SEQUENCE'), 10, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_SEQUENCE'), 11, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_SEQUENCE'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_SEQUENCE'), 14, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_SEQUENCE'), 19, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_SEQUENCE'), 21, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_SEQUENCE'), 23, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_SEQUENCE'), 24, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_SEQUENCE'), 32, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise CHECKOUT_TIERS
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_TIERS'), 3, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_TIERS'), 4, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_TIERS'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_TIERS'), 10, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_TIERS'), 11, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_TIERS'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_TIERS'), 14, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_TIERS'), 19, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_TIERS'), 21, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_TIERS'), 23, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_TIERS'), 24, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_TIERS'), 32, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise CLOSE_SEQUENCE
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CLOSE_SEQUENCE'), 1, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CLOSE_SEQUENCE'), 2, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CLOSE_SEQUENCE'), 3, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CLOSE_SEQUENCE'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CLOSE_SEQUENCE'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CLOSE_SEQUENCE'), 14, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CLOSE_SEQUENCE'), 19, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CLOSE_SEQUENCE'), 29, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CLOSE_SEQUENCE'), 32, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise CRICKET_NUMBERS
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CRICKET_NUMBERS'), 1, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CRICKET_NUMBERS'), 2, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CRICKET_NUMBERS'), 5, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CRICKET_NUMBERS'), 8, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CRICKET_NUMBERS'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CRICKET_NUMBERS'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CRICKET_NUMBERS'), 17, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CRICKET_NUMBERS'), 23, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'CRICKET_NUMBERS'), 32, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise DOUBLES_COUNTDOWN
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_COUNTDOWN'), 3, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_COUNTDOWN'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_COUNTDOWN'), 11, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_COUNTDOWN'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_COUNTDOWN'), 14, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_COUNTDOWN'), 19, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_COUNTDOWN'), 21, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_COUNTDOWN'), 23, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_COUNTDOWN'), 31, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_COUNTDOWN'), 32, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise DOUBLES_LOCK
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_LOCK'), 3, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_LOCK'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_LOCK'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_LOCK'), 14, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_LOCK'), 19, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_LOCK'), 29, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_LOCK'), 34, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise DOUBLES_SNAKES_LADDERS
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_SNAKES_LADDERS'), 3, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_SNAKES_LADDERS'), 5, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_SNAKES_LADDERS'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_SNAKES_LADDERS'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_SNAKES_LADDERS'), 14, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_SNAKES_LADDERS'), 20, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_SNAKES_LADDERS'), 29, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLES_SNAKES_LADDERS'), 34, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise DOUBLE_DOWN
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLE_DOWN'), 3, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLE_DOWN'), 4, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLE_DOWN'), 8, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLE_DOWN'), 10, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLE_DOWN'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLE_DOWN'), 18, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLE_DOWN'), 21, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLE_DOWN'), 32, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise DOUBLE_PATTERN
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLE_PATTERN'), 2, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLE_PATTERN'), 3, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLE_PATTERN'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLE_PATTERN'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLE_PATTERN'), 19, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLE_PATTERN'), 23, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLE_PATTERN'), 24, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'DOUBLE_PATTERN'), 32, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise EXACT_TOTAL
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'EXACT_TOTAL'), 7, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'EXACT_TOTAL'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'EXACT_TOTAL'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'EXACT_TOTAL'), 14, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'EXACT_TOTAL'), 18, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'EXACT_TOTAL'), 24, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'EXACT_TOTAL'), 35, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise HALVE_IT
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HALVE_IT'), 6, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HALVE_IT'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HALVE_IT'), 11, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HALVE_IT'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HALVE_IT'), 14, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HALVE_IT'), 15, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HALVE_IT'), 18, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HALVE_IT'), 23, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HALVE_IT'), 24, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HALVE_IT'), 33, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise HALVING_DOUBLES
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HALVING_DOUBLES'), 3, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HALVING_DOUBLES'), 4, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HALVING_DOUBLES'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HALVING_DOUBLES'), 10, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HALVING_DOUBLES'), 11, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HALVING_DOUBLES'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HALVING_DOUBLES'), 14, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HALVING_DOUBLES'), 19, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HALVING_DOUBLES'), 21, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HALVING_DOUBLES'), 23, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HALVING_DOUBLES'), 33, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise HIT_COUNT
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HIT_COUNT'), 1, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HIT_COUNT'), 6, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HIT_COUNT'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HIT_COUNT'), 11, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HIT_COUNT'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HIT_COUNT'), 14, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HIT_COUNT'), 19, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HIT_COUNT'), 23, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HIT_COUNT'), 31, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'HIT_COUNT'), 32, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise JDC_CHALLENGE
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'JDC_CHALLENGE'), 3, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'JDC_CHALLENGE'), 6, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'JDC_CHALLENGE'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'JDC_CHALLENGE'), 11, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'JDC_CHALLENGE'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'JDC_CHALLENGE'), 18, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'JDC_CHALLENGE'), 23, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'JDC_CHALLENGE'), 24, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'JDC_CHALLENGE'), 32, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise MARKS_TO_CLOSE
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'MARKS_TO_CLOSE'), 6, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'MARKS_TO_CLOSE'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'MARKS_TO_CLOSE'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'MARKS_TO_CLOSE'), 14, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'MARKS_TO_CLOSE'), 18, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'MARKS_TO_CLOSE'), 22, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'MARKS_TO_CLOSE'), 23, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'MARKS_TO_CLOSE'), 32, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise RANDOM_CHECKOUT
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'RANDOM_CHECKOUT'), 3, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'RANDOM_CHECKOUT'), 4, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'RANDOM_CHECKOUT'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'RANDOM_CHECKOUT'), 10, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'RANDOM_CHECKOUT'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'RANDOM_CHECKOUT'), 14, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'RANDOM_CHECKOUT'), 19, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'RANDOM_CHECKOUT'), 21, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'RANDOM_CHECKOUT'), 32, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise SCORE_THRESHOLD
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SCORE_THRESHOLD'), 1, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SCORE_THRESHOLD'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SCORE_THRESHOLD'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SCORE_THRESHOLD'), 18, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SCORE_THRESHOLD'), 30, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SCORE_THRESHOLD'), 32, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise SETUP_FINISH
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SETUP_FINISH'), 1, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SETUP_FINISH'), 3, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SETUP_FINISH'), 4, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SETUP_FINISH'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SETUP_FINISH'), 10, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SETUP_FINISH'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SETUP_FINISH'), 14, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SETUP_FINISH'), 19, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SETUP_FINISH'), 29, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SETUP_FINISH'), 30, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SETUP_FINISH'), 32, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise SWITCHBLADE
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SWITCHBLADE'), 1, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SWITCHBLADE'), 2, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SWITCHBLADE'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SWITCHBLADE'), 11, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SWITCHBLADE'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SWITCHBLADE'), 14, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SWITCHBLADE'), 18, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SWITCHBLADE'), 23, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SWITCHBLADE'), 24, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SWITCHBLADE'), 32, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise SWITCHING
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SWITCHING'), 2, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SWITCHING'), 6, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SWITCHING'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SWITCHING'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SWITCHING'), 23, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SWITCHING'), 24, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'SWITCHING'), 35, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise TARGET_SCORING
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'TARGET_SCORING'), 6, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'TARGET_SCORING'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'TARGET_SCORING'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'TARGET_SCORING'), 18, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'TARGET_SCORING'), 23, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'TARGET_SCORING'), 24, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'TARGET_SCORING'), 35, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise VISIT_PATH
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'VISIT_PATH'), 1, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'VISIT_PATH'), 4, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'VISIT_PATH'), 5, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'VISIT_PATH'), 9, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'VISIT_PATH'), 10, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'VISIT_PATH'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'VISIT_PATH'), 14, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'VISIT_PATH'), 20, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'VISIT_PATH'), 23, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'VISIT_PATH'), 32, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;
-- exercise WARM_UP
INSERT INTO exercise_type_tags (exercise_type_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM exercise_types WHERE implementation_key = 'WARM_UP'), 6, TRUE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'WARM_UP'), 8, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'WARM_UP'), 13, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'WARM_UP'), 17, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'WARM_UP'), 23, FALSE, now()),
  ((SELECT id FROM exercise_types WHERE implementation_key = 'WARM_UP'), 32, FALSE, now())
) AS v (exercise_type_id, tag_id, is_primary, created_at)
WHERE v.exercise_type_id IS NOT NULL;

-- card AROUND_THE_CLOCK_V3
INSERT INTO ruleset_version_tags (ruleset_version_id, tag_id, is_primary, created_at)
SELECT * FROM (VALUES
  ((SELECT id FROM ruleset_versions WHERE implementation_key = 'AROUND_THE_CLOCK_V3'), 6, TRUE, now()),
  ((SELECT id FROM ruleset_versions WHERE implementation_key = 'AROUND_THE_CLOCK_V3'), 8, FALSE, now()),
  ((SELECT id FROM ruleset_versions WHERE implementation_key = 'AROUND_THE_CLOCK_V3'), 12, FALSE, now()),
  ((SELECT id FROM ruleset_versions WHERE implementation_key = 'AROUND_THE_CLOCK_V3'), 13, FALSE, now()),
  ((SELECT id FROM ruleset_versions WHERE implementation_key = 'AROUND_THE_CLOCK_V3'), 14, FALSE, now()),
  ((SELECT id FROM ruleset_versions WHERE implementation_key = 'AROUND_THE_CLOCK_V3'), 17, FALSE, now()),
  ((SELECT id FROM ruleset_versions WHERE implementation_key = 'AROUND_THE_CLOCK_V3'), 23, FALSE, now()),
  ((SELECT id FROM ruleset_versions WHERE implementation_key = 'AROUND_THE_CLOCK_V3'), 25, FALSE, now()),
  ((SELECT id FROM ruleset_versions WHERE implementation_key = 'AROUND_THE_CLOCK_V3'), 36, FALSE, now()),
  ((SELECT id FROM ruleset_versions WHERE implementation_key = 'AROUND_THE_CLOCK_V3'), 38, FALSE, now())
) AS v (ruleset_version_id, tag_id, is_primary, created_at)
WHERE v.ruleset_version_id IS NOT NULL;

COMMIT;
