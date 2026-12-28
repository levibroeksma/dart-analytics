-- ============================================================
-- Seed: 20261228000859_random_targets_treble_floor.sql
--
-- Purpose:
-- Leave T1 to T6 out of Random Targets: the system template's
-- default configuration gains "lowestTreble": 7, and the exercise
-- type's description says so. Those trebles score 18 or less, which
-- one single also scores. Every routine step on the template picks it
-- up, since a step's configuration is merged over the template's.
-- Rules: docs/game-rules/training/exercises/random-targets.md;
-- decision record: random-targets-trebles-from-t7.
--
-- The RANDOM_TARGETS_V1 ruleset is unchanged: a stored run without
-- the key replays from the full board. A changed default
-- configuration restarts the step's trend in
-- v_stats_routine_step_facts, which is right, as the targets differ.
--
-- Idempotent: both UPDATEs are guarded by IS DISTINCT FROM.
-- ============================================================

BEGIN;

UPDATE exercise_templates
SET default_configuration = '{"lowestTreble":7}'::jsonb,
	updated_at = now()
WHERE id = '01a2af7b-78ff-7c04-8adf-7c3c531213d5'
	AND default_configuration IS DISTINCT FROM '{"lowestTreble":7}'::jsonb;

UPDATE exercise_types
SET description = 'Three random targets every visit, one per dart: any single, double or bull, and trebles from T7 up. Only the exact bed counts.',
	updated_at = now()
WHERE id = '01a2af7b-78fe-7e7b-ae02-d8a0a96e313b'
	AND description IS DISTINCT FROM 'Three random targets every visit, one per dart: any single, double or bull, and trebles from T7 up. Only the exact bed counts.';

COMMIT;
