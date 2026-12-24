-- ============================================================
-- Seed: 20261224194728_alex_roy_finishing_routine.sql
--
-- Purpose:
-- Insert the system routine Alex Roy's Finishing Routine: 3 steps,
-- 55 minutes, and the three exercise templates it needs. Rules:
-- docs/game-rules/training/routines/alex-roy-finishing-routine.md.
--
-- - Doubles Training, Hard: a GAME template pinned to
--   DOUBLES_TRAINING_V3. Its duration_value is a default the step's
--   minutes overwrite at start (ROUTINE_GAME_STEPS).
-- - Catch 40: 80-100 and Frustration: D1-D20 pin the existing
--   CHECKOUT_SEQUENCE_V1 and SETUP_FINISH_V1 rulesets: the range and
--   the missing bullseye are configuration, so no ruleset version row
--   is added.
-- ============================================================
BEGIN;
INSERT INTO exercise_templates (
        id,
        exercise_type_id,
        exercise_ruleset_version_id,
        game_type_id,
        game_ruleset_version_id,
        name,
        description,
        default_configuration,
        is_system_template,
        created_at,
        updated_at
    )
VALUES (
        '01a2a998-1ef0-78f2-a663-d85ca0312745',
        (SELECT id FROM exercise_types WHERE implementation_key = 'GAME'),
        NULL,
        (SELECT id FROM game_types WHERE implementation_key = 'DOUBLES_TRAINING'),
        (SELECT id FROM ruleset_versions WHERE implementation_key = 'DOUBLES_TRAINING_V3'),
        'Doubles Training — Hard',
        'D1 to D20, then the bullseye. Stay on a double until you hit it. A finished run starts again at D1 until time runs out.',
        '{"mode":"HARD","order_mode":"LOW_TO_HIGH","target_order":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,25],"duration_type":"MINUTES","duration_value":10}'::jsonb,
        TRUE,
        now(),
        now()
    ),
    (
        '01a2a998-1ef0-750b-bb83-289ffdf3d7a7',
        (SELECT id FROM exercise_types WHERE implementation_key = 'CHECKOUT_SEQUENCE'),
        (SELECT id FROM exercise_ruleset_versions WHERE implementation_key = 'CHECKOUT_SEQUENCE_V1'),
        NULL,
        NULL,
        'Catch 40: 80–100',
        'Check out 80, then 81, up to 100, with six darts each. The bullseye does not count as a finish.',
        '{"firstOutshot":80,"lastOutshot":100,"dartLimit":6,"bullFinish":false}'::jsonb,
        TRUE,
        now(),
        now()
    ),
    (
        '01a2a998-1ef0-7074-a147-fe1d96912b19',
        (SELECT id FROM exercise_types WHERE implementation_key = 'SETUP_FINISH'),
        (SELECT id FROM exercise_ruleset_versions WHERE implementation_key = 'SETUP_FINISH_V1'),
        NULL,
        NULL,
        'Frustration: D1–D20',
        'Score 80 or more with two darts, then hit the double with the third. D1 up to D20, without the bullseye.',
        '{"bullFinish":false}'::jsonb,
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;

INSERT INTO routine_templates (
        id,
        player_id,
        name,
        description,
        is_system_template,
        created_at,
        updated_at
    )
VALUES (
        '01a2a998-1ef0-7c3a-885e-fbf5b5c719aa',
        NULL,
        'Alex Roy''s Finishing Routine',
        'A lap of the doubles, outshots 80 to 100, then score 80 and finish — 55 minutes.',
        TRUE,
        now(),
        now()
    ) ON CONFLICT (id) DO NOTHING;

INSERT INTO routine_steps (
        id,
        routine_template_id,
        exercise_template_id,
        sequence_number,
        duration_type_id,
        duration_value,
        configuration,
        created_at
    )
VALUES (
        '01a2a998-1ef0-7acb-ad71-274927e0a72a',
        '01a2a998-1ef0-7c3a-885e-fbf5b5c719aa',
        '01a2a998-1ef0-78f2-a663-d85ca0312745',
        1,
        2,
        10,
        NULL,
        now()
    ),
    (
        '01a2a998-1fdb-70ce-90e1-97e80ce2bbff',
        '01a2a998-1ef0-7c3a-885e-fbf5b5c719aa',
        '01a2a998-1ef0-750b-bb83-289ffdf3d7a7',
        2,
        2,
        15,
        NULL,
        now()
    ),
    (
        '01a2a998-1fdc-71bd-ba2b-c9b096fe91f7',
        '01a2a998-1ef0-7c3a-885e-fbf5b5c719aa',
        '01a2a998-1ef0-7074-a147-fe1d96912b19',
        3,
        2,
        30,
        NULL,
        now()
    ) ON CONFLICT (id) DO NOTHING;
COMMIT;
